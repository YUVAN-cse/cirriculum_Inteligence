const SimulationSession = require('./simulationSession.model');
const { loadCurriculumSnapshot, computeCurriculumFingerprint, notFound, badRequest } = require('./simulation.snapshot');
const { applyOperations, VALID_OPERATION_TYPES, OPERATION_ORDER_PRIORITY } = require('./simulation.operations');
const { analyzeSnapshot } = require('./simulation.analysis');
const { buildChanges, buildDiff } = require('./simulation.diff');

const courseService = require('../course/course.service');
const prerequisiteService = require('../prerequisite/prerequisite.service');
const industryService = require('../industry/industry.service');

function validateOperationsShape(operations) {
  if (!Array.isArray(operations)) {
    throw badRequest('operations must be an array');
  }
  operations.forEach((op, idx) => {
    if (!op || typeof op !== 'object' || !op.type) {
      throw badRequest(`Operation at index ${idx} is malformed`);
    }
    if (!VALID_OPERATION_TYPES.includes(op.type)) {
      throw badRequest(`Operation at index ${idx} has an invalid type: ${op.type}`);
    }
  });
}

async function createSimulation(curriculumId, operations, roleSlug) {
  validateOperationsShape(operations);

  const beforeSnapshot = await loadCurriculumSnapshot(curriculumId); // throws 404
  const fingerprint = computeCurriculumFingerprint(beforeSnapshot);

  const { snapshot: afterSnapshot, errors, appliedOps } = applyOperations(beforeSnapshot, operations);
  if (errors.length > 0) {
    throw badRequest('One or more simulation operations are invalid.', errors);
  }

  if (roleSlug) {
    await industryService.getRoleBySlug(roleSlug); // throws 404 early with a clear message
  }

  const [before, after] = await Promise.all([
    analyzeSnapshot(beforeSnapshot, roleSlug),
    analyzeSnapshot(afterSnapshot, roleSlug)
  ]);

  const changes = buildChanges(before, after);
  const diff = buildDiff(appliedOps);

  const session = await SimulationSession.create({
    curriculumId,
    roleSlug: roleSlug || null,
    operations,
    status: 'PREVIEWED',
    curriculumFingerprint: fingerprint
  });

  return { simulationId: session._id.toString(), before, after, changes, diff };
}

async function applySimulation(simulationId) {
  const session = await SimulationSession.findById(simulationId);
  if (!session) throw notFound('Simulation not found');
  if (session.status === 'APPLIED') throw badRequest('This simulation has already been applied.');
  if (session.status === 'DISCARDED') throw badRequest('This simulation has been discarded and cannot be applied.');

  const currentSnapshot = await loadCurriculumSnapshot(session.curriculumId.toString());
  const currentFingerprint = computeCurriculumFingerprint(currentSnapshot);

  if (currentFingerprint !== session.curriculumFingerprint) {
    const err = new Error('Curriculum has changed since this simulation was created. Please run the simulation again.');
    err.statusCode = 409;
    throw err;
  }

  // Re-validate against the fresh snapshot as defense in depth before
  // touching the real database.
  const { errors } = applyOperations(currentSnapshot, session.operations);
  if (errors.length > 0) {
    throw badRequest('One or more simulation operations are no longer valid.', errors);
  }

  await applyOperationsToRealCurriculum(session.operations, currentSnapshot);

  session.status = 'APPLIED';
  await session.save();

  return { message: 'Simulation changes applied successfully.', simulationId: session._id.toString() };
}

async function discardSimulation(simulationId) {
  const session = await SimulationSession.findById(simulationId);
  if (!session) throw notFound('Simulation not found');
  if (session.status === 'APPLIED') throw badRequest('Cannot discard a simulation that has already been applied.');

  session.status = 'DISCARDED';
  await session.save();

  return { message: 'Simulation discarded.', simulationId: session._id.toString() };
}

// --------------------------------------------------------------------------
// Real application — every mutation goes through the same Builder service
// functions M2/M6 already own (courseService, prerequisiteService); this
// module never touches a Mongoose model directly. See the top-level
// explanation for why this uses sequential apply + compensating rollback
// rather than a native Mongo multi-document transaction, and why
// REMOVE_COURSE always runs last.
// --------------------------------------------------------------------------
async function applyOperationsToRealCurriculum(operations, currentSnapshot) {
  const ordered = [...operations].sort(
    (a, b) => (OPERATION_ORDER_PRIORITY[a.type] || 99) - (OPERATION_ORDER_PRIORITY[b.type] || 99)
  );

  const compensations = []; // LIFO stack of () => Promise

  try {
    for (const op of ordered) {
      await applyOneOperationToRealCurriculum(op, compensations, currentSnapshot);
    }
  } catch (err) {
    for (let i = compensations.length - 1; i >= 0; i -= 1) {
      try {
        await compensations[i]();
      } catch (compErr) {
        console.error('[Simulation] Compensation step failed during rollback:', compErr.message);
      }
    }
    const wrapped = new Error(`Failed to apply simulation changes: ${err.message}`);
    wrapped.statusCode = 500;
    throw wrapped;
  }
}

async function applyOneOperationToRealCurriculum(op, compensations, currentSnapshot) {
  const { type, payload } = op;

  switch (type) {
    case 'ADD_COURSE': {
      const created = await courseService.createCourse(payload.semesterId, {
        code: payload.code,
        title: payload.title,
        credits: payload.credits,
        description: ''
      });
      compensations.push(() => courseService.deleteCourse(created._id));
      for (const skillId of payload.skillIds || []) {
        await courseService.attachSkill(created._id, { skillId });
      }
      return;
    }

    case 'MOVE_COURSE': {
      const snapshotCourse = currentSnapshot.courses.find((c) => c._id === payload.courseId);
      const originalSemesterId = snapshotCourse ? snapshotCourse.semesterId : null;
      await courseService.moveCourseToSemester(payload.courseId, payload.targetSemesterId);
      if (originalSemesterId) {
        compensations.push(() => courseService.moveCourseToSemester(payload.courseId, originalSemesterId));
      }
      return;
    }

    case 'ADD_PREREQUISITE': {
      const created = await prerequisiteService.createPrerequisite(payload.courseId, {
        requiredCourseId: payload.requiredCourseId,
        type: payload.type || 'hard'
      });
      compensations.push(() => prerequisiteService.deletePrerequisite(created._id));
      return;
    }

    case 'ADD_SKILL': {
      await courseService.attachSkill(payload.courseId, { skillId: payload.skillId });
      compensations.push(() => courseService.detachSkill(payload.courseId, payload.skillId));
      return;
    }

    case 'MODIFY_CREDITS': {
      const snapshotCourse = currentSnapshot.courses.find((c) => c._id === payload.courseId);
      const originalCredits = snapshotCourse ? snapshotCourse.credits : null;
      await courseService.updateCourse(payload.courseId, { credits: payload.credits });
      if (originalCredits !== null) {
        compensations.push(() => courseService.updateCourse(payload.courseId, { credits: originalCredits }));
      }
      return;
    }

    case 'REMOVE_PREREQUISITE': {
      const snapshotPrereq = currentSnapshot.prerequisites.find((p) => p._id === payload.prerequisiteId);
      await prerequisiteService.deletePrerequisite(payload.prerequisiteId);
      if (snapshotPrereq) {
        compensations.push(() =>
          prerequisiteService.createPrerequisite(snapshotPrereq.courseId, {
            requiredCourseId: snapshotPrereq.requiredCourseId,
            type: snapshotPrereq.type
          })
        );
      }
      return;
    }

    case 'REMOVE_SKILL': {
      await courseService.detachSkill(payload.courseId, payload.skillId);
      compensations.push(() => courseService.attachSkill(payload.courseId, { skillId: payload.skillId }));
      return;
    }

    case 'REMOVE_COURSE': {
      // Not compensable (cascading delete). Always ordered last — see
      // OPERATION_ORDER_PRIORITY — so it only runs after every compensable
      // operation has already succeeded.
      await courseService.deleteCourse(payload.courseId);
      return;
    }

    default:
      throw new Error(`Invalid operation type: ${type}`);
  }
}

module.exports = { createSimulation, applySimulation, discardSimulation };
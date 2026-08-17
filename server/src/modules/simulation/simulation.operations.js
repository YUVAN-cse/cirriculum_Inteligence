// Priority controls the order operations are APPLIED in (both for preview
// and real-apply): non-destructive/compensable operations first, the one
// non-compensable operation (REMOVE_COURSE) always last. See the README-
// level explanation of why real DB transactions weren't used.
const OPERATION_ORDER_PRIORITY = {
  ADD_COURSE: 1,
  MOVE_COURSE: 2,
  ADD_PREREQUISITE: 3,
  ADD_SKILL: 4,
  MODIFY_CREDITS: 5,
  REMOVE_PREREQUISITE: 6,
  REMOVE_SKILL: 7,
  REMOVE_COURSE: 8
};

const VALID_OPERATION_TYPES = Object.keys(OPERATION_ORDER_PRIORITY);
const VALID_PREREQ_TYPES = ['hard', 'recommended'];

function cloneSnapshot(snapshot) {
  return JSON.parse(JSON.stringify(snapshot));
}

function findCourse(snapshot, courseId) {
  return snapshot.courses.find((c) => c._id === courseId) || null;
}

function findSemester(snapshot, semesterId) {
  return snapshot.semesters.find((s) => s._id === semesterId) || null;
}

function findSkill(snapshot, skillId) {
  return snapshot.allSkills.find((s) => s._id === skillId) || null;
}

function findPrerequisite(snapshot, prerequisiteId) {
  return snapshot.prerequisites.find((p) => p._id === prerequisiteId) || null;
}

/**
 * Applies a controlled, whitelisted set of operations to a cloned snapshot.
 * Returns the new snapshot, a list of applied-operation records (used to
 * build the human-readable diff), and any validation errors encountered.
 * An empty operations array is valid and simply returns an unchanged clone
 * — useful as a "no-op" baseline check.
 */
function applyOperations(baseSnapshot, operations) {
  const snapshot = cloneSnapshot(baseSnapshot);

  if (!Array.isArray(operations) || operations.length === 0) {
    return { snapshot, appliedOps: [], errors: [] };
  }

  const ordered = operations
    .map((op, originalIndex) => ({ op, originalIndex }))
    .sort((a, b) => {
      const rankA = OPERATION_ORDER_PRIORITY[a.op && a.op.type] || 99;
      const rankB = OPERATION_ORDER_PRIORITY[b.op && b.op.type] || 99;
      if (rankA !== rankB) return rankA - rankB;
      return a.originalIndex - b.originalIndex;
    });

  const appliedOps = [];
  const errors = [];
  let syntheticIdCounter = 1;
  const nextId = (prefix) => `sim-${prefix}-${syntheticIdCounter++}`;

  ordered.forEach(({ op, originalIndex }) => {
    try {
      applyOneOperation(snapshot, op, nextId, appliedOps);
    } catch (err) {
      errors.push({ index: originalIndex, type: op ? op.type : null, message: err.message });
    }
  });

  return { snapshot, appliedOps, errors };
}

function applyOneOperation(snapshot, op, nextId, appliedOps) {
  if (!op || typeof op !== 'object') throw new Error('Operation must be an object');
  const { type, payload } = op;
  if (!VALID_OPERATION_TYPES.includes(type)) throw new Error(`Invalid operation type: ${type}`);
  if (!payload || typeof payload !== 'object') throw new Error(`Operation ${type} is missing a payload`);

  switch (type) {
    case 'ADD_COURSE':
      return applyAddCourse(snapshot, payload, nextId, appliedOps);
    case 'REMOVE_COURSE':
      return applyRemoveCourse(snapshot, payload, appliedOps);
    case 'MOVE_COURSE':
      return applyMoveCourse(snapshot, payload, appliedOps);
    case 'ADD_PREREQUISITE':
      return applyAddPrerequisite(snapshot, payload, nextId, appliedOps);
    case 'REMOVE_PREREQUISITE':
      return applyRemovePrerequisite(snapshot, payload, appliedOps);
    case 'ADD_SKILL':
      return applyAddSkill(snapshot, payload, appliedOps);
    case 'REMOVE_SKILL':
      return applyRemoveSkill(snapshot, payload, appliedOps);
    case 'MODIFY_CREDITS':
      return applyModifyCredits(snapshot, payload, appliedOps);
    default:
      throw new Error(`Invalid operation type: ${type}`);
  }
}

function applyAddCourse(snapshot, payload, nextId, appliedOps) {
  const { semesterId, code, title, credits, skillIds } = payload;
  const semester = findSemester(snapshot, semesterId);
  if (!semester) throw new Error(`Semester ${semesterId} does not exist`);
  if (!code || !code.trim()) throw new Error('Course code is required');
  if (!title || !title.trim()) throw new Error('Course title is required');

  const resolvedCredits = credits === undefined ? 3 : Number(credits);
  if (!Number.isFinite(resolvedCredits) || resolvedCredits <= 0 || resolvedCredits > 20) {
    throw new Error('Invalid credits value');
  }

  const resolvedSkills = [];
  (skillIds || []).forEach((skillId) => {
    const skill = findSkill(snapshot, skillId);
    if (!skill) throw new Error(`Skill ${skillId} does not exist`);
    resolvedSkills.push(skill);
  });

  const now = new Date().toISOString();
  const newCourse = {
    _id: nextId('course'),
    curriculumVersionId: snapshot.curriculumVersionId,
    semesterId,
    code: code.trim(),
    title: title.trim(),
    credits: resolvedCredits,
    description: '',
    skillIds: resolvedSkills,
    createdAt: now,
    updatedAt: now
  };
  snapshot.courses.push(newCourse);

  appliedOps.push({
    type: 'ADD_COURSE',
    course: { id: newCourse._id, code: newCourse.code, title: newCourse.title, semesterId }
  });
}

function applyRemoveCourse(snapshot, payload, appliedOps) {
  const { courseId } = payload;
  const course = findCourse(snapshot, courseId);
  if (!course) throw new Error(`Course ${courseId} does not exist`);

  // Deliberately NOT cascading: modules/topics/learning outcomes/
  // assessments/prerequisites referencing this course are left in place so
  // the Linter can surface the resulting orphan/dangling findings. Showing
  // consequences is the entire point of the simulator.
  snapshot.courses = snapshot.courses.filter((c) => c._id !== courseId);

  appliedOps.push({
    type: 'REMOVE_COURSE',
    course: { id: course._id, code: course.code, title: course.title }
  });
}

function applyMoveCourse(snapshot, payload, appliedOps) {
  const { courseId, targetSemesterId } = payload;
  const course = findCourse(snapshot, courseId);
  if (!course) throw new Error(`Course ${courseId} does not exist`);
  const targetSemester = findSemester(snapshot, targetSemesterId);
  if (!targetSemester) throw new Error(`Semester ${targetSemesterId} does not exist`);
  if (course.semesterId === targetSemesterId) throw new Error('Course is already in the target semester');

  const fromSemesterId = course.semesterId;
  course.semesterId = targetSemesterId;

  appliedOps.push({
    type: 'MOVE_COURSE',
    course: { id: course._id, code: course.code, title: course.title },
    fromSemesterId,
    toSemesterId: targetSemesterId
  });
}

function applyAddPrerequisite(snapshot, payload, nextId, appliedOps) {
  const { courseId, requiredCourseId, type } = payload;
  const course = findCourse(snapshot, courseId);
  if (!course) throw new Error(`Course ${courseId} does not exist`);
  const requiredCourse = findCourse(snapshot, requiredCourseId);
  if (!requiredCourse) throw new Error(`Course ${requiredCourseId} does not exist`);
  if (courseId === requiredCourseId) throw new Error('A course cannot be its own prerequisite');

  const resolvedType = type || 'hard';
  if (!VALID_PREREQ_TYPES.includes(resolvedType)) throw new Error(`Invalid prerequisite type: ${type}`);

  const duplicate = snapshot.prerequisites.some(
    (p) => p.courseId === courseId && p.requiredCourseId === requiredCourseId
  );
  if (duplicate) throw new Error('This prerequisite already exists');

  const now = new Date().toISOString();
  const newPrereq = {
    _id: nextId('prereq'),
    curriculumVersionId: snapshot.curriculumVersionId,
    courseId,
    requiredCourseId,
    type: resolvedType,
    createdAt: now,
    updatedAt: now
  };
  snapshot.prerequisites.push(newPrereq);

  appliedOps.push({
    type: 'ADD_PREREQUISITE',
    courseCode: course.code,
    requiredCourseCode: requiredCourse.code,
    prerequisiteType: resolvedType
  });
}

function applyRemovePrerequisite(snapshot, payload, appliedOps) {
  const { prerequisiteId } = payload;
  const prereq = findPrerequisite(snapshot, prerequisiteId);
  if (!prereq) throw new Error(`Prerequisite ${prerequisiteId} does not exist`);

  const course = findCourse(snapshot, prereq.courseId);
  const requiredCourse = findCourse(snapshot, prereq.requiredCourseId);

  snapshot.prerequisites = snapshot.prerequisites.filter((p) => p._id !== prerequisiteId);

  appliedOps.push({
    type: 'REMOVE_PREREQUISITE',
    courseCode: course ? course.code : prereq.courseId,
    requiredCourseCode: requiredCourse ? requiredCourse.code : prereq.requiredCourseId,
    prerequisiteType: prereq.type
  });
}

function applyAddSkill(snapshot, payload, appliedOps) {
  const { courseId, skillId } = payload;
  const course = findCourse(snapshot, courseId);
  if (!course) throw new Error(`Course ${courseId} does not exist`);
  const skill = findSkill(snapshot, skillId);
  if (!skill) throw new Error(`Skill ${skillId} does not exist`);

  const alreadyAttached = course.skillIds.some((s) => s._id === skillId);
  if (alreadyAttached) throw new Error('This skill is already mapped to this course');

  course.skillIds.push(skill);

  appliedOps.push({ type: 'ADD_SKILL', courseCode: course.code, skillName: skill.name });
}

function applyRemoveSkill(snapshot, payload, appliedOps) {
  const { courseId, skillId } = payload;
  const course = findCourse(snapshot, courseId);
  if (!course) throw new Error(`Course ${courseId} does not exist`);
  const existing = course.skillIds.find((s) => s._id === skillId);
  if (!existing) throw new Error('This skill is not mapped to this course');

  course.skillIds = course.skillIds.filter((s) => s._id !== skillId);

  appliedOps.push({ type: 'REMOVE_SKILL', courseCode: course.code, skillName: existing.name });
}

function applyModifyCredits(snapshot, payload, appliedOps) {
  const { courseId, credits } = payload;
  const course = findCourse(snapshot, courseId);
  if (!course) throw new Error(`Course ${courseId} does not exist`);

  const resolvedCredits = Number(credits);
  if (!Number.isFinite(resolvedCredits) || resolvedCredits <= 0 || resolvedCredits > 20) {
    throw new Error('Invalid credits value');
  }

  const before = course.credits;
  course.credits = resolvedCredits;

  appliedOps.push({ type: 'MODIFY_CREDITS', courseCode: course.code, before, after: resolvedCredits });
}

module.exports = { applyOperations, VALID_OPERATION_TYPES, OPERATION_ORDER_PRIORITY };
const Curriculum = require('./curriculum.model');
const CurriculumVersion = require('../curriculumVersion/curriculumVersion.model');
const Semester = require('../semester/semester.model');
const Course = require('../course/course.model');
const curriculumVersionService = require('../curriculumVersion/curriculumVersion.service');

/**
 * Cross-module rule (simplified per project decision):
 * Reads across modules may query another module's model directly for a
 * simple lookup/aggregation. Writes to a module's own data must go through
 * that module's own service. This service only ever WRITES to Curriculum
 * and CurriculumVersion (which it owns together as the versioning root) —
 * it only READS Semester/Course, to compute dashboard stats.
 */

async function createCurriculum(payload) {
  const curriculum = await Curriculum.create({
    name: payload.name,
    description: payload.description || '',
    programType: payload.programType || '',
    durationYears: payload.durationYears || 4
  });

  const initialVersion = await curriculumVersionService.createInitialVersion(curriculum._id, {
    label: 'v1',
    status: 'published'
  });

  curriculum.activeVersionId = initialVersion._id;
  await curriculum.save();

  return attachStats(curriculum, initialVersion);
}

async function listCurricula() {
  const curricula = await Curriculum.find().sort({ createdAt: -1 });

  return Promise.all(
    curricula.map(async (curriculum) => {
      const activeVersion = curriculum.activeVersionId
        ? await CurriculumVersion.findById(curriculum.activeVersionId)
        : null;
      return attachStats(curriculum, activeVersion);
    })
  );
}

async function getCurriculumById(id) {
  const curriculum = await Curriculum.findById(id);
  if (!curriculum) {
    const err = new Error('Curriculum not found');
    err.statusCode = 404;
    throw err;
  }
  const activeVersion = curriculum.activeVersionId
    ? await CurriculumVersion.findById(curriculum.activeVersionId)
    : null;
  return attachStats(curriculum, activeVersion);
}

async function attachStats(curriculum, activeVersion) {
  let semesterCount = 0;
  let courseCount = 0;

  if (activeVersion) {
    semesterCount = await Semester.countDocuments({ curriculumVersionId: activeVersion._id });
    courseCount = await Course.countDocuments({ curriculumVersionId: activeVersion._id });
  }

  return {
    ...curriculum.toObject(),
    activeVersion: activeVersion ? activeVersion.toObject() : null,
    stats: { semesterCount, courseCount }
  };
}

module.exports = { createCurriculum, listCurricula, getCurriculumById };
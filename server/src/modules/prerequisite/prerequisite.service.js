const Prerequisite = require('./prerequisite.model');
const Course = require('../course/course.model');
const { PREREQUISITE_TYPE } = require('../../shared/constants/enums');

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

async function createPrerequisite(courseId, payload) {
  if (!payload.requiredCourseId) throw badRequest('requiredCourseId is required');
  if (payload.requiredCourseId === courseId) throw badRequest('A course cannot be its own prerequisite');
  if (payload.type && !PREREQUISITE_TYPE.includes(payload.type)) {
    throw badRequest(`type must be one of: ${PREREQUISITE_TYPE.join(', ')}`);
  }

  const course = await Course.findById(courseId);
  if (!course) throw notFound('Course not found');

  const requiredCourse = await Course.findById(payload.requiredCourseId);
  if (!requiredCourse) throw notFound('Required course not found');

  if (requiredCourse.curriculumVersionId.toString() !== course.curriculumVersionId.toString()) {
    throw badRequest('Prerequisite must belong to the same curriculum version');
  }

  const existing = await Prerequisite.findOne({ courseId, requiredCourseId: payload.requiredCourseId });
  if (existing) throw badRequest('This prerequisite already exists');

  return Prerequisite.create({
    curriculumVersionId: course.curriculumVersionId,
    courseId,
    requiredCourseId: payload.requiredCourseId,
    type: payload.type || 'hard'
  });
}

async function deletePrerequisite(id) {
  const prerequisite = await Prerequisite.findByIdAndDelete(id);
  if (!prerequisite) throw notFound('Prerequisite not found');
  return { deleted: true };
}

// Used by modules (e.g. the Linter) that need every prerequisite edge in a
// curriculum version.
async function listPrerequisitesForVersion(curriculumVersionId) {
  return Prerequisite.find({ curriculumVersionId });
}

module.exports = { createPrerequisite, deletePrerequisite, listPrerequisitesForVersion };
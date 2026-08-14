const Assessment = require('./assessment.model');
const Course = require('../course/course.model');
const LearningOutcome = require('../learningOutcome/learningOutcome.model');
const { ASSESSMENT_TYPE } = require('../../shared/constants/enums');

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

async function createAssessment(courseId, payload) {
  if (!payload.title || !payload.title.trim()) {
    const err = new Error('Assessment title is required');
    err.statusCode = 400;
    throw err;
  }
  if (payload.type && !ASSESSMENT_TYPE.includes(payload.type)) {
    const err = new Error(`Assessment type must be one of: ${ASSESSMENT_TYPE.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }
  const course = await Course.findById(courseId);
  if (!course) throw notFound('Course not found');

  return Assessment.create({
    courseId,
    title: payload.title.trim(),
    type: payload.type || 'Exam',
    weightPercent: payload.weightPercent ?? 0,
    learningOutcomeIds: payload.learningOutcomeIds || []
  });
}

async function updateAssessment(id, payload) {
  const updates = {};
  ['title', 'type', 'weightPercent', 'learningOutcomeIds'].forEach((field) => {
    if (payload[field] !== undefined) updates[field] = payload[field];
  });

  const assessment = await Assessment.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  if (!assessment) throw notFound('Assessment not found');
  return assessment;
}

async function deleteAssessment(id) {
  const assessment = await Assessment.findByIdAndDelete(id);
  if (!assessment) throw notFound('Assessment not found');
  await LearningOutcome.updateMany({ assessmentIds: id }, { $pull: { assessmentIds: id } });
  return { deleted: true };
}

// Used by modules (e.g. the Linter) that need every assessment belonging to
// a given set of courses.
async function listAssessmentsForCourses(courseIds) {
  return Assessment.find({ courseId: { $in: courseIds } }).sort({ createdAt: 1 });
}

module.exports = { createAssessment, updateAssessment, deleteAssessment, listAssessmentsForCourses };
const LearningOutcome = require('./learningOutcome.model');
const Course = require('../course/course.model');
const Assessment = require('../assessment/assessment.model');

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

async function createLearningOutcome(courseId, payload) {
  if (!payload.description || !payload.description.trim()) {
    const err = new Error('Learning outcome description is required');
    err.statusCode = 400;
    throw err;
  }
  const course = await Course.findById(courseId);
  if (!course) throw notFound('Course not found');

  return LearningOutcome.create({
    courseId,
    description: payload.description.trim(),
    bloomLevel: payload.bloomLevel || ''
  });
}

async function updateLearningOutcome(id, payload) {
  const updates = {};
  if (payload.description !== undefined) updates.description = payload.description.trim();
  if (payload.bloomLevel !== undefined) updates.bloomLevel = payload.bloomLevel;

  const lo = await LearningOutcome.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  if (!lo) throw notFound('Learning outcome not found');
  return lo;
}

async function deleteLearningOutcome(id) {
  const lo = await LearningOutcome.findByIdAndDelete(id);
  if (!lo) throw notFound('Learning outcome not found');
  await Assessment.updateMany({ learningOutcomeIds: id }, { $pull: { learningOutcomeIds: id } });
  return { deleted: true };
}

// Used by modules (e.g. the Linter) that need every learning outcome
// belonging to a given set of courses.
async function listLearningOutcomesForCourses(courseIds) {
  return LearningOutcome.find({ courseId: { $in: courseIds } }).sort({ createdAt: 1 });
}

module.exports = {
  createLearningOutcome,
  updateLearningOutcome,
  deleteLearningOutcome,
  listLearningOutcomesForCourses
};
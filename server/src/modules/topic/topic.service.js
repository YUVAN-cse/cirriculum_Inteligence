const Topic = require('./topic.model');
const CourseModule = require('../module/module.model');

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

async function createTopic(moduleId, payload) {
  if (!payload.title || !payload.title.trim()) {
    const err = new Error('Topic title is required');
    err.statusCode = 400;
    throw err;
  }
  const mod = await CourseModule.findById(moduleId);
  if (!mod) throw notFound('Module not found');

  const count = await Topic.countDocuments({ moduleId });
  return Topic.create({
    moduleId,
    courseId: mod.courseId,
    title: payload.title.trim(),
    order: payload.order || count + 1,
    skillIds: payload.skillIds || []
  });
}

async function updateTopic(id, payload) {
  const updates = {};
  if (payload.title !== undefined) updates.title = payload.title.trim();
  if (payload.order !== undefined) updates.order = payload.order;
  if (payload.skillIds !== undefined) updates.skillIds = payload.skillIds;

  const topic = await Topic.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).populate('skillIds');
  if (!topic) throw notFound('Topic not found');
  return topic;
}

async function deleteTopic(id) {
  const topic = await Topic.findByIdAndDelete(id);
  if (!topic) throw notFound('Topic not found');
  return { deleted: true };
}

// Used by modules (e.g. the Linter) that need every topic belonging to a
// given set of modules, with skills populated.
async function listTopicsForModules(moduleIds) {
  return Topic.find({ moduleId: { $in: moduleIds } }).sort({ order: 1 }).populate('skillIds');
}

module.exports = { createTopic, updateTopic, deleteTopic, listTopicsForModules };
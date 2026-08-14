const CourseModule = require('./module.model');
const Course = require('../course/course.model');
const Topic = require('../topic/topic.model');

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

async function createModule(courseId, payload) {
  if (!payload.title || !payload.title.trim()) {
    const err = new Error('Module title is required');
    err.statusCode = 400;
    throw err;
  }
  const course = await Course.findById(courseId);
  if (!course) throw notFound('Course not found');

  const count = await CourseModule.countDocuments({ courseId });
  return CourseModule.create({ courseId, title: payload.title.trim(), order: payload.order || count + 1 });
}

async function updateModule(id, payload) {
  const updates = {};
  if (payload.title !== undefined) updates.title = payload.title.trim();
  if (payload.order !== undefined) updates.order = payload.order;

  const mod = await CourseModule.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  if (!mod) throw notFound('Module not found');
  return mod;
}

async function deleteModule(id) {
  const mod = await CourseModule.findById(id);
  if (!mod) throw notFound('Module not found');
  await Topic.deleteMany({ moduleId: id });
  await CourseModule.findByIdAndDelete(id);
  return { deleted: true };
}

module.exports = { createModule, updateModule, deleteModule };
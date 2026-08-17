const Course = require('./course.model');
const Semester = require('../semester/semester.model');
const CourseModule = require('../module/module.model');
const Topic = require('../topic/topic.model');
const LearningOutcome = require('../learningOutcome/learningOutcome.model');
const Assessment = require('../assessment/assessment.model');
const Prerequisite = require('../prerequisite/prerequisite.model');
const skillService = require('../skill/skill.service');
const moduleService = require('../module/module.service');

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

async function createCourse(semesterId, payload) {
  if (!payload.code || !payload.code.trim() || !payload.title || !payload.title.trim()) {
    const err = new Error('Course code and title are required');
    err.statusCode = 400;
    throw err;
  }
  const semester = await Semester.findById(semesterId);
  if (!semester) throw notFound('Semester not found');

  return Course.create({
    curriculumVersionId: semester.curriculumVersionId,
    semesterId,
    code: payload.code.trim(),
    title: payload.title.trim(),
    credits: payload.credits ?? 3,
    description: payload.description || ''
  });
}

async function updateCourse(id, payload) {
  const updates = {};
  ['code', 'title', 'credits', 'description'].forEach((field) => {
    if (payload[field] !== undefined) updates[field] = payload[field];
  });
  const course = await Course.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  if (!course) throw notFound('Course not found');
  return course;
}

async function getCourseById(id) {
  const course = await Course.findById(id).populate('skillIds');
  if (!course) throw notFound('Course not found');

  const modules = await CourseModule.find({ courseId: id }).sort({ order: 1 });
  const modulesWithTopics = await Promise.all(
    modules.map(async (mod) => {
      const topics = await Topic.find({ moduleId: mod._id }).sort({ order: 1 }).populate('skillIds');
      return { ...mod.toObject(), topics };
    })
  );

  const learningOutcomes = await LearningOutcome.find({ courseId: id }).sort({ createdAt: 1 });
  const assessments = await Assessment.find({ courseId: id }).sort({ createdAt: 1 });
  const prerequisites = await Prerequisite.find({ courseId: id })
    .populate('requiredCourseId', 'code title credits')
    .sort({ createdAt: 1 });

  return {
    ...course.toObject(),
    skills: course.skillIds,
    modules: modulesWithTopics,
    learningOutcomes,
    assessments,
    prerequisites
  };
}

async function deleteCourse(id) {
  const course = await Course.findById(id);
  if (!course) throw notFound('Course not found');

  const modules = await CourseModule.find({ courseId: id });
  for (const mod of modules) {
    await moduleService.deleteModule(mod._id);
  }
  await LearningOutcome.deleteMany({ courseId: id });
  await Assessment.deleteMany({ courseId: id });
  await Prerequisite.deleteMany({ $or: [{ courseId: id }, { requiredCourseId: id }] });
  await Course.findByIdAndDelete(id);

  return { deleted: true };
}

async function attachSkill(courseId, payload) {
  const course = await Course.findById(courseId);
  if (!course) throw notFound('Course not found');

  let skillId = payload.skillId;
  if (!skillId) {
    if (!payload.name || !payload.name.trim()) {
      const err = new Error('Provide either skillId or a skill name');
      err.statusCode = 400;
      throw err;
    }
    const skill = await skillService.findOrCreateSkill(payload.name, payload.category);
    skillId = skill._id;
  }

  const alreadyAttached = course.skillIds.some((id) => id.toString() === skillId.toString());
  if (!alreadyAttached) {
    course.skillIds.push(skillId);
    await course.save();
  }

  return Course.findById(courseId).populate('skillIds');
}

async function detachSkill(courseId, skillId) {
  const course = await Course.findByIdAndUpdate(
    courseId,
    { $pull: { skillIds: skillId } },
    { new: true }
  ).populate('skillIds');
  if (!course) throw notFound('Course not found');
  return course;
}

async function listCoursesForVersion(curriculumVersionId) {
  return Course.find({ curriculumVersionId }).sort({ code: 1 }).populate('skillIds');
}

// NEW — required by the What-If Simulator (M8) to apply a MOVE_COURSE
// operation for real. No existing M2 Builder flow needed this before, since
// the Builder only creates a course inside a fixed semester.
async function moveCourseToSemester(courseId, targetSemesterId) {
  const course = await Course.findById(courseId);
  if (!course) throw notFound('Course not found');

  const targetSemester = await Semester.findById(targetSemesterId);
  if (!targetSemester) throw notFound('Target semester not found');

  if (course.semesterId.toString() === targetSemesterId.toString()) {
    const err = new Error('Course is already in the target semester');
    err.statusCode = 400;
    throw err;
  }

  course.semesterId = targetSemesterId;
  await course.save();
  return course;
}

module.exports = {
  createCourse,
  updateCourse,
  getCourseById,
  deleteCourse,
  attachSkill,
  detachSkill,
  listCoursesForVersion,
  moveCourseToSemester
};
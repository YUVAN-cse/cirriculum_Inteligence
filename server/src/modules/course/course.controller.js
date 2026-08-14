const asyncHandler = require('../../shared/middleware/asyncHandler');
const courseService = require('./course.service');
const learningOutcomeService = require('../learningOutcome/learningOutcome.service');
const assessmentService = require('../assessment/assessment.service');
const prerequisiteService = require('../prerequisite/prerequisite.service');
const moduleService = require('../module/module.service');

const createCourse = asyncHandler(async (req, res) => {
  const course = await courseService.createCourse(req.params.id, req.body);
  res.status(201).json({ success: true, data: course });
});

const getCourse = asyncHandler(async (req, res) => {
  const course = await courseService.getCourseById(req.params.id);
  res.json({ success: true, data: course });
});

const updateCourse = asyncHandler(async (req, res) => {
  const course = await courseService.updateCourse(req.params.id, req.body);
  res.json({ success: true, data: course });
});

const deleteCourse = asyncHandler(async (req, res) => {
  await courseService.deleteCourse(req.params.id);
  res.json({ success: true, data: { deleted: true } });
});

const attachSkill = asyncHandler(async (req, res) => {
  const course = await courseService.attachSkill(req.params.id, req.body);
  res.status(201).json({ success: true, data: course });
});

const detachSkill = asyncHandler(async (req, res) => {
  const course = await courseService.detachSkill(req.params.id, req.params.skillId);
  res.json({ success: true, data: course });
});

const createLearningOutcome = asyncHandler(async (req, res) => {
  const lo = await learningOutcomeService.createLearningOutcome(req.params.id, req.body);
  res.status(201).json({ success: true, data: lo });
});

const createAssessment = asyncHandler(async (req, res) => {
  const assessment = await assessmentService.createAssessment(req.params.id, req.body);
  res.status(201).json({ success: true, data: assessment });
});

const createPrerequisite = asyncHandler(async (req, res) => {
  const prerequisite = await prerequisiteService.createPrerequisite(req.params.id, req.body);
  res.status(201).json({ success: true, data: prerequisite });
});

const createModule = asyncHandler(async (req, res) => {
  const mod = await moduleService.createModule(req.params.id, req.body);
  res.status(201).json({ success: true, data: mod });
});

module.exports = {
  createCourse,
  getCourse,
  updateCourse,
  deleteCourse,
  attachSkill,
  detachSkill,
  createLearningOutcome,
  createAssessment,
  createPrerequisite,
  createModule
};
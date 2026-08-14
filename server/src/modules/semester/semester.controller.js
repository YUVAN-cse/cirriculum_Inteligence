const asyncHandler = require('../../shared/middleware/asyncHandler');
const semesterService = require('./semester.service');

const listSemesters = asyncHandler(async (req, res) => {
  const curriculumId = req.params.curriculumId || req.params.id;
  const semesters = await semesterService.listSemestersForCurriculum(curriculumId);
  res.json({ success: true, data: semesters });
});

const createSemester = asyncHandler(async (req, res) => {
  const curriculumId = req.params.curriculumId || req.params.id;
  const semester = await semesterService.createSemester(curriculumId, req.body);
  res.status(201).json({ success: true, data: semester });
});

const updateSemester = asyncHandler(async (req, res) => {
  const semester = await semesterService.updateSemester(req.params.id, req.body);
  res.json({ success: true, data: semester });
});

const deleteSemester = asyncHandler(async (req, res) => {
  await semesterService.deleteSemester(req.params.id);
  res.json({ success: true, data: { deleted: true } });
});

const reorderSemesters = asyncHandler(async (req, res) => {
  const curriculumId = req.params.curriculumId || req.params.id;
  const semesters = await semesterService.reorderSemesters(curriculumId, req.body.orderedIds);
  res.json({ success: true, data: semesters });
});

module.exports = { listSemesters, createSemester, updateSemester, deleteSemester, reorderSemesters };
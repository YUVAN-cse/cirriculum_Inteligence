const asyncHandler = require('../../shared/middleware/asyncHandler');
const curriculumService = require('./curriculum.service');

const createCurriculum = asyncHandler(async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    const err = new Error('Curriculum name is required');
    err.statusCode = 400;
    throw err;
  }
  const curriculum = await curriculumService.createCurriculum(req.body);
  res.status(201).json({ success: true, data: curriculum });
});

const listCurricula = asyncHandler(async (req, res) => {
  const curricula = await curriculumService.listCurricula();
  res.json({ success: true, data: curricula });
});

const getCurriculum = asyncHandler(async (req, res) => {
  const curriculum = await curriculumService.getCurriculumById(req.params.id);
  res.json({ success: true, data: curriculum });
});

module.exports = { createCurriculum, listCurricula, getCurriculum };
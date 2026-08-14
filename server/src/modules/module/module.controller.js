const asyncHandler = require('../../shared/middleware/asyncHandler');
const moduleService = require('./module.service');
const { createTopic } = require('../topic/topic.controller');

const updateModule = asyncHandler(async (req, res) => {
  const mod = await moduleService.updateModule(req.params.id, req.body);
  res.json({ success: true, data: mod });
});

const deleteModule = asyncHandler(async (req, res) => {
  await moduleService.deleteModule(req.params.id);
  res.json({ success: true, data: { deleted: true } });
});

module.exports = { updateModule, deleteModule, createTopic };
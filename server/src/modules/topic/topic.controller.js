const asyncHandler = require('../../shared/middleware/asyncHandler');
const topicService = require('./topic.service');

const createTopic = asyncHandler(async (req, res) => {
  const topic = await topicService.createTopic(req.params.id, req.body);
  res.status(201).json({ success: true, data: topic });
});

const updateTopic = asyncHandler(async (req, res) => {
  const topic = await topicService.updateTopic(req.params.id, req.body);
  res.json({ success: true, data: topic });
});

const deleteTopic = asyncHandler(async (req, res) => {
  await topicService.deleteTopic(req.params.id);
  res.json({ success: true, data: { deleted: true } });
});

module.exports = { createTopic, updateTopic, deleteTopic };
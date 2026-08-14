const asyncHandler = require('../../shared/middleware/asyncHandler');
const learningOutcomeService = require('./learningOutcome.service');

const updateLearningOutcome = asyncHandler(async (req, res) => {
  const lo = await learningOutcomeService.updateLearningOutcome(req.params.id, req.body);
  res.json({ success: true, data: lo });
});

const deleteLearningOutcome = asyncHandler(async (req, res) => {
  await learningOutcomeService.deleteLearningOutcome(req.params.id);
  res.json({ success: true, data: { deleted: true } });
});

module.exports = { updateLearningOutcome, deleteLearningOutcome };
const asyncHandler = require('../../shared/middleware/asyncHandler');
const recommendationService = require('./recommendation.service');

const getRecommendations = asyncHandler(async (req, res) => {
  const { role } = req.query;
  const data = await recommendationService.generateRecommendations(req.params.id, role || null);
  res.json({ success: true, data });
});

module.exports = { getRecommendations };
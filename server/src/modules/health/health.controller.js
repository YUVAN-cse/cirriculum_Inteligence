const asyncHandler = require('../../shared/middleware/asyncHandler');
const healthService = require('./health.service');

const getHealthReport = asyncHandler(async (req, res) => {
  const health = await healthService.calculateHealth(req.params.id);
  res.json({ success: true, data: health });
});

module.exports = { getHealthReport };
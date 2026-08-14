const asyncHandler = require('../../shared/middleware/asyncHandler');
const linterService = require('./linter.service');

const getLinterReport = asyncHandler(async (req, res) => {
  const report = await linterService.lintCurriculum(req.params.id);
  res.json({ success: true, data: report });
});

module.exports = { getLinterReport };
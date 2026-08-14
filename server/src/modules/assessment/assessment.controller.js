const asyncHandler = require('../../shared/middleware/asyncHandler');
const assessmentService = require('./assessment.service');

const updateAssessment = asyncHandler(async (req, res) => {
  const assessment = await assessmentService.updateAssessment(req.params.id, req.body);
  res.json({ success: true, data: assessment });
});

const deleteAssessment = asyncHandler(async (req, res) => {
  await assessmentService.deleteAssessment(req.params.id);
  res.json({ success: true, data: { deleted: true } });
});

module.exports = { updateAssessment, deleteAssessment };
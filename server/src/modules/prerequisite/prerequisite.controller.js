const asyncHandler = require('../../shared/middleware/asyncHandler');
const prerequisiteService = require('./prerequisite.service');

const deletePrerequisite = asyncHandler(async (req, res) => {
  await prerequisiteService.deletePrerequisite(req.params.id);
  res.json({ success: true, data: { deleted: true } });
});

module.exports = { deletePrerequisite };
const asyncHandler = require('../../shared/middleware/asyncHandler');
const curriculumVersionService = require('./curriculumVersion.service');

const listVersions = asyncHandler(async (req, res) => {
  const versions = await curriculumVersionService.getVersionsForCurriculum(req.params.curriculumId);
  res.json({ success: true, data: versions });
});

module.exports = { listVersions };
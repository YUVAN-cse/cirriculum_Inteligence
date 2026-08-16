const asyncHandler = require('../../shared/middleware/asyncHandler');
const industryService = require('./industry.service');

const listRoles = asyncHandler(async (req, res) => {
  const roles = await industryService.listRoles();
  res.json({ success: true, data: roles });
});

const getAlignment = asyncHandler(async (req, res) => {
  const { role } = req.query;
  if (!role) {
    const err = new Error('The "role" query parameter is required');
    err.statusCode = 400;
    throw err;
  }
  const alignment = await industryService.calculateAlignment(req.params.id, role);
  res.json({ success: true, data: alignment });
});

module.exports = { listRoles, getAlignment };
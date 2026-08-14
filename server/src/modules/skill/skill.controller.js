const asyncHandler = require('../../shared/middleware/asyncHandler');
const skillService = require('./skill.service');

const listSkills = asyncHandler(async (req, res) => {
  const skills = await skillService.listSkills();
  res.json({ success: true, data: skills });
});

const createSkill = asyncHandler(async (req, res) => {
  const skill = await skillService.createSkill(req.body);
  res.status(201).json({ success: true, data: skill });
});

module.exports = { listSkills, createSkill };
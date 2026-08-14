const Skill = require('./skill.model');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listSkills() {
  return Skill.find().sort({ name: 1 });
}

async function findOrCreateSkill(name, category) {
  const trimmed = name.trim();
  const existing = await Skill.findOne({ name: new RegExp(`^${escapeRegex(trimmed)}$`, 'i') });
  if (existing) return existing;
  return Skill.create({ name: trimmed, category: category || 'General' });
}

async function createSkill(payload) {
  if (!payload.name || !payload.name.trim()) {
    const err = new Error('Skill name is required');
    err.statusCode = 400;
    throw err;
  }
  return findOrCreateSkill(payload.name, payload.category);
}

module.exports = { listSkills, findOrCreateSkill, createSkill };
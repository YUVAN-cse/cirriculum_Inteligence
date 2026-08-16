const mongoose = require('mongoose');

const IMPORTANCE = ['core', 'important', 'supporting'];
const MINIMUM_LEVEL = ['basic', 'intermediate', 'advanced'];

const industryRoleSkillMapSchema = new mongoose.Schema(
  {
    roleId: { type: mongoose.Schema.Types.ObjectId, ref: 'IndustryRole', required: true, index: true },
    skillId: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true, index: true },
    importance: { type: String, enum: IMPORTANCE, default: 'important' },
    weight: { type: Number, min: 1, max: 10, default: 5 },
    minimumLevel: { type: String, enum: MINIMUM_LEVEL, default: 'intermediate' }
  },
  { timestamps: true }
);

// One weight/importance entry per (role, skill) pair — re-seeding updates
// the existing entry instead of creating a duplicate.
industryRoleSkillMapSchema.index({ roleId: 1, skillId: 1 }, { unique: true });

module.exports = mongoose.model('IndustryRoleSkillMap', industryRoleSkillMapSchema);
const mongoose = require('mongoose');

const industryRoleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, default: '' },
    category: { type: String, default: 'General' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('IndustryRole', industryRoleSchema);
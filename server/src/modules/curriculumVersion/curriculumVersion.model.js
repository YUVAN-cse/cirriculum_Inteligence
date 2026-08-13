const mongoose = require('mongoose');
const { VERSION_STATUS } = require('../../shared/constants/enums');

const curriculumVersionSchema = new mongoose.Schema(
  {
    curriculumId: { type: mongoose.Schema.Types.ObjectId, ref: 'Curriculum', required: true, index: true },
    versionNumber: { type: Number, required: true },
    label: { type: String, default: '' },
    status: { type: String, enum: VERSION_STATUS, default: 'draft' },
    // Set when this version was forked from another (e.g. by the What-if
    // Simulator in Milestone 8). Null for an original version.
    parentVersionId: { type: mongoose.Schema.Types.ObjectId, ref: 'CurriculumVersion', default: null },
    notes: { type: String, default: '' }
  },
  { timestamps: true }
);

curriculumVersionSchema.index({ curriculumId: 1, versionNumber: 1 }, { unique: true });

module.exports = mongoose.model('CurriculumVersion', curriculumVersionSchema);
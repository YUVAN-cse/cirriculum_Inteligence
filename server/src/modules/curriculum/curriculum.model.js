const mongoose = require('mongoose');

const curriculumSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    programType: { type: String, default: '' },
    durationYears: { type: Number, default: 4 },
    activeVersionId: { type: mongoose.Schema.Types.ObjectId, ref: 'CurriculumVersion', default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Curriculum', curriculumSchema);
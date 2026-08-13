const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    curriculumVersionId: { type: mongoose.Schema.Types.ObjectId, ref: 'CurriculumVersion', required: true, index: true },
    semesterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Semester', required: true, index: true },
    code: { type: String, required: true, trim: true },
    title: { type: String, required: true },
    credits: { type: Number, default: 3 },
    description: { type: String, default: '' },
    skillIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Skill' }]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Course', courseSchema);
const mongoose = require('mongoose');

const semesterSchema = new mongoose.Schema(
  {
    curriculumVersionId: { type: mongoose.Schema.Types.ObjectId, ref: 'CurriculumVersion', required: true, index: true },
    name: { type: String, required: true },
    order: { type: Number, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Semester', semesterSchema);
const mongoose = require('mongoose');
const { PREREQUISITE_TYPE } = require('../../shared/constants/enums');

const prerequisiteSchema = new mongoose.Schema(
  {
    curriculumVersionId: { type: mongoose.Schema.Types.ObjectId, ref: 'CurriculumVersion', required: true, index: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    requiredCourseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    type: { type: String, enum: PREREQUISITE_TYPE, default: 'hard' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Prerequisite', prerequisiteSchema);
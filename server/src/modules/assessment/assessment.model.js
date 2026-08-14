const mongoose = require('mongoose');
const { ASSESSMENT_TYPE } = require('../../shared/constants/enums');

const assessmentSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true },
    type: { type: String, enum: ASSESSMENT_TYPE, default: 'Exam' },
    weightPercent: { type: Number, default: 0, min: 0, max: 100 },
    learningOutcomeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'LearningOutcome' }]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Assessment', assessmentSchema);
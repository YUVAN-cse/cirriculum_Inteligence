const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true },
    type: { type: String, default: 'Exam' },
    weightPercent: { type: Number, default: 0 },
    learningOutcomeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'LearningOutcome' }]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Assessment', assessmentSchema);
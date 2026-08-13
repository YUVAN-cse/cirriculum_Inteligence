const mongoose = require('mongoose');

const learningOutcomeSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    description: { type: String, required: true },
    bloomLevel: { type: String, default: '' },
    assessmentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Assessment' }]
  },
  { timestamps: true }
);

module.exports = mongoose.model('LearningOutcome', learningOutcomeSchema);
const mongoose = require('mongoose');

const topicSchema = new mongoose.Schema(
  {
    moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'CourseModule', required: true, index: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true },
    order: { type: Number, required: true },
    skillIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Skill' }]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Topic', topicSchema);
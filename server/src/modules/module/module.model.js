const mongoose = require('mongoose');

// Named "CourseModule" (not "Module") to avoid colliding with Node's own
// module system — this represents the curriculum entity from the domain
// hierarchy: Course -> Module -> Topic.
const courseModuleSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true },
    order: { type: Number, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('CourseModule', courseModuleSchema);
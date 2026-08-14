const express = require('express');
const {
  getCourse,
  updateCourse,
  deleteCourse,
  attachSkill,
  detachSkill,
  createLearningOutcome,
  createAssessment,
  createPrerequisite,
  createModule
} = require('./course.controller');

const router = express.Router();

router.get('/:id', getCourse);
router.patch('/:id', updateCourse);
router.delete('/:id', deleteCourse);

router.post('/:id/skills', attachSkill);
router.delete('/:id/skills/:skillId', detachSkill);

router.post('/:id/learning-outcomes', createLearningOutcome);
router.post('/:id/assessments', createAssessment);
router.post('/:id/prerequisites', createPrerequisite);
router.post('/:id/modules', createModule);

module.exports = router;
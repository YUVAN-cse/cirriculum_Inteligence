const express = require('express');
const curriculumRoutes = require('../modules/curriculum/curriculum.routes');
const semesterRoutes = require('../modules/semester/semester.routes');
const courseRoutes = require('../modules/course/course.routes');
const moduleRoutes = require('../modules/module/module.routes');
const topicRoutes = require('../modules/topic/topic.routes');
const skillRoutes = require('../modules/skill/skill.routes');
const learningOutcomeRoutes = require('../modules/learningOutcome/learningOutcome.routes');
const assessmentRoutes = require('../modules/assessment/assessment.routes');
const prerequisiteRoutes = require('../modules/prerequisite/prerequisite.routes');
const industryRoutes = require('../modules/industry/industry.routes');
const simulationRoutes = require('../modules/simulation/simulation.routes');

const router = express.Router();

router.use('/curricula', curriculumRoutes);
router.use('/semesters', semesterRoutes);
router.use('/courses', courseRoutes);
router.use('/modules', moduleRoutes);
router.use('/topics', topicRoutes);
router.use('/skills', skillRoutes);
router.use('/learning-outcomes', learningOutcomeRoutes);
router.use('/assessments', assessmentRoutes);
router.use('/prerequisites', prerequisiteRoutes);
router.use('/industry', industryRoutes);
router.use('/simulations', simulationRoutes);

router.get('/health-check', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

module.exports = router;
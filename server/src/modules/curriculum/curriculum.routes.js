const express = require('express');
const { createCurriculum, listCurricula, getCurriculum } = require('./curriculum.controller');
const curriculumVersionRoutes = require('../curriculumVersion/curriculumVersion.routes');
const { listSemesters, createSemester, reorderSemesters } = require('../semester/semester.controller');
const graphRoutes = require('../graph/graph.routes');
const linterRoutes = require('../linter/linter.routes');
const healthRoutes = require('../health/health.routes');
const { getAlignment } = require('../industry/industry.controller');
const { getRecommendations } = require('../recommendation/recommendation.controller');
const { createSimulation } = require('../simulation/simulation.controller');

const router = express.Router();

router.get('/', listCurricula);
router.post('/', createCurriculum);
router.get('/:id', getCurriculum);

router.get('/:id/semesters', listSemesters);
router.post('/:id/semesters', createSemester);
router.patch('/:id/semesters/reorder', reorderSemesters);

router.use('/:curriculumId/versions', curriculumVersionRoutes);
router.use('/:id/graph', graphRoutes);
router.use('/:id/linter', linterRoutes);
router.use('/:id/health', healthRoutes);
router.get('/:id/industry-alignment', getAlignment);
router.get('/:id/recommendations', getRecommendations);
router.post('/:id/simulations', createSimulation);

module.exports = router;
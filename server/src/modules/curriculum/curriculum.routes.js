const express = require('express');
const { createCurriculum, listCurricula, getCurriculum } = require('./curriculum.controller');
const curriculumVersionRoutes = require('../curriculumVersion/curriculumVersion.routes');

const router = express.Router();

router.get('/', listCurricula);
router.post('/', createCurriculum);
router.get('/:id', getCurriculum);
router.use('/:curriculumId/versions', curriculumVersionRoutes);

module.exports = router;
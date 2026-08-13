const express = require('express');
const curriculumRoutes = require('../modules/curriculum/curriculum.routes');

const router = express.Router();

router.use('/curricula', curriculumRoutes);

router.get('/health-check', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

module.exports = router;
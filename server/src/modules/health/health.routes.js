const express = require('express');
const { getHealthReport } = require('./health.controller');

const router = express.Router({ mergeParams: true });

router.get('/', getHealthReport);

module.exports = router;
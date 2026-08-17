const express = require('express');
const { applySimulation, discardSimulation } = require('./simulation.controller');

const router = express.Router();

router.post('/:id/apply', applySimulation);
router.post('/:id/discard', discardSimulation);

module.exports = router;
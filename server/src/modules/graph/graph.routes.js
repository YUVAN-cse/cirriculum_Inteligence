const express = require('express');
const { getGraph } = require('./graph.controller');

const router = express.Router({ mergeParams: true });

router.get('/', getGraph);

module.exports = router;
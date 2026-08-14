const express = require('express');
const { getLinterReport } = require('./linter.controller');

const router = express.Router({ mergeParams: true });

router.get('/', getLinterReport);

module.exports = router;
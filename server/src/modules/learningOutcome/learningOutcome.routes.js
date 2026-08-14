const express = require('express');
const { updateLearningOutcome, deleteLearningOutcome } = require('./learningOutcome.controller');

const router = express.Router();

router.patch('/:id', updateLearningOutcome);
router.delete('/:id', deleteLearningOutcome);

module.exports = router;
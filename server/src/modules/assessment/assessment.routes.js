const express = require('express');
const { updateAssessment, deleteAssessment } = require('./assessment.controller');

const router = express.Router();

router.patch('/:id', updateAssessment);
router.delete('/:id', deleteAssessment);

module.exports = router;
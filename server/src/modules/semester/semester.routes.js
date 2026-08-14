const express = require('express');
const { updateSemester, deleteSemester } = require('./semester.controller');
const { createCourse } = require('../course/course.controller');

const router = express.Router();

router.patch('/:id', updateSemester);
router.delete('/:id', deleteSemester);
router.post('/:id/courses', createCourse);

module.exports = router;
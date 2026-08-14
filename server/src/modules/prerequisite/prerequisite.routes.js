const express = require('express');
const { deletePrerequisite } = require('./prerequisite.controller');

const router = express.Router();

router.delete('/:id', deletePrerequisite);

module.exports = router;
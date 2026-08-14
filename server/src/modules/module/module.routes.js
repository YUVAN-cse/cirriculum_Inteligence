const express = require('express');
const { updateModule, deleteModule, createTopic } = require('./module.controller');

const router = express.Router();

router.patch('/:id', updateModule);
router.delete('/:id', deleteModule);
router.post('/:id/topics', createTopic);

module.exports = router;
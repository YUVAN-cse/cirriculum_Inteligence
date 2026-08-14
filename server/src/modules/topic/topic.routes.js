const express = require('express');
const { updateTopic, deleteTopic } = require('./topic.controller');

const router = express.Router();

router.patch('/:id', updateTopic);
router.delete('/:id', deleteTopic);

module.exports = router;
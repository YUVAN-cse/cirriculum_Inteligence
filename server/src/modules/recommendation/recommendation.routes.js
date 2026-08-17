const express = require('express');
const { getRecommendations } = require('./recommendation.controller');

const router = express.Router({ mergeParams: true });

router.get('/', getRecommendations);

module.exports = router;
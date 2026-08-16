const express = require('express');
const { listRoles } = require('./industry.controller');

const router = express.Router();

router.get('/roles', listRoles);

module.exports = router;
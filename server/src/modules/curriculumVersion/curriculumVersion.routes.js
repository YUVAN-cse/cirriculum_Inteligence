const express = require('express');
const { listVersions } = require('./curriculumVersion.controller');

const router = express.Router({ mergeParams: true });

router.get('/', listVersions);

module.exports = router;
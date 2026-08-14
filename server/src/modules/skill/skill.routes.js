const express = require('express');
const { listSkills, createSkill } = require('./skill.controller');

const router = express.Router();

router.get('/', listSkills);
router.post('/', createSkill);

module.exports = router;
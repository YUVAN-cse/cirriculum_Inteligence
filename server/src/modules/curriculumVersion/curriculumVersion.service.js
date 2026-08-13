const CurriculumVersion = require('./curriculumVersion.model');

async function createInitialVersion(curriculumId, { label = 'v1', status = 'published' } = {}) {
  return CurriculumVersion.create({
    curriculumId,
    versionNumber: 1,
    label,
    status,
    parentVersionId: null
  });
}

async function getVersionsForCurriculum(curriculumId) {
  return CurriculumVersion.find({ curriculumId }).sort({ versionNumber: -1 });
}

async function getVersionById(versionId) {
  return CurriculumVersion.findById(versionId);
}

/**
 * Forks a new version from an existing one. This is the mechanism the
 * What-if Simulator (Milestone 8) will call: it creates a version with
 * status "simulation" and parentVersionId pointing at the source. Nothing
 * else in the system currently calls this — it exists now so simulation
 * doesn't require a schema change later.
 */
async function forkVersion(sourceVersionId, { status = 'simulation', label = '' } = {}) {
  const source = await CurriculumVersion.findById(sourceVersionId);
  if (!source) {
    const err = new Error('Source curriculum version not found');
    err.statusCode = 404;
    throw err;
  }
  const latest = await CurriculumVersion.find({ curriculumId: source.curriculumId })
    .sort({ versionNumber: -1 })
    .limit(1);
  const nextVersionNumber = latest.length ? latest[0].versionNumber + 1 : 1;

  return CurriculumVersion.create({
    curriculumId: source.curriculumId,
    versionNumber: nextVersionNumber,
    label: label || `${source.label || 'v' + source.versionNumber} (fork)`,
    status,
    parentVersionId: source._id
  });
}

module.exports = {
  createInitialVersion,
  getVersionsForCurriculum,
  getVersionById,
  forkVersion
};
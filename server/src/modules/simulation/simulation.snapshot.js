const curriculumService = require('../curriculum/curriculum.service');
const linterService = require('../linter/linter.service');

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

function badRequest(message, details) {
  const err = new Error(message);
  err.statusCode = 400;
  if (details) err.details = details;
  return err;
}

// Deep-clones and converts every Mongoose ObjectId/Date into a plain
// string/ISO-string in one pass (Mongoose's ObjectId#toJSON returns the hex
// string, so JSON.stringify already does the conversion for us). This is
// what makes the snapshot a genuine "plain JS" structure that operations
// can freely mutate without touching Mongoose at all.
function toPlainJSON(value) {
  return JSON.parse(JSON.stringify(value));
}

/**
 * Loads a plain-JS snapshot of the curriculum's current active version by
 * reusing linterService.gatherCurriculumData — the exact same read M4 uses.
 * This guarantees the snapshot has an identical shape to what the real
 * Linter/Health/Industry analysis already expects, with zero duplicated
 * read/assembly logic.
 */
async function loadCurriculumSnapshot(curriculumId) {
  const curriculum = await curriculumService.getCurriculumById(curriculumId); // throws 404
  const gathered = await linterService.gatherCurriculumData(curriculumId);
  const plain = toPlainJSON(gathered);

  return {
    curriculumId: curriculum._id.toString(),
    curriculumName: curriculum.name,
    curriculumVersionId: plain.curriculumVersionId,
    semesters: plain.semesters,
    courses: plain.courses,
    modules: plain.modules,
    topics: plain.topics,
    learningOutcomes: plain.learningOutcomes,
    assessments: plain.assessments,
    prerequisites: plain.prerequisites,
    allSkills: plain.allSkills
  };
}

/**
 * A deterministic fingerprint built entirely from data Mongoose already
 * maintains (`timestamps: true` on every model): entity counts (catches
 * additions/removals) plus the most recent updatedAt across every entity
 * (catches in-place edits). No new versioning system — just a compact,
 * comparable key computed from what's already there.
 */
function computeCurriculumFingerprint(snapshot) {
  const allDocs = [
    ...snapshot.semesters,
    ...snapshot.courses,
    ...snapshot.modules,
    ...snapshot.topics,
    ...snapshot.learningOutcomes,
    ...snapshot.assessments,
    ...snapshot.prerequisites
  ];

  const counts = {
    semesters: snapshot.semesters.length,
    courses: snapshot.courses.length,
    modules: snapshot.modules.length,
    topics: snapshot.topics.length,
    learningOutcomes: snapshot.learningOutcomes.length,
    assessments: snapshot.assessments.length,
    prerequisites: snapshot.prerequisites.length
  };

  const latestUpdatedAt = allDocs.reduce((max, doc) => {
    const t = doc.updatedAt ? new Date(doc.updatedAt).getTime() : 0;
    return t > max ? t : max;
  }, 0);

  return `${JSON.stringify(counts)}|${latestUpdatedAt}`;
}

module.exports = { loadCurriculumSnapshot, computeCurriculumFingerprint, notFound, badRequest, toPlainJSON };
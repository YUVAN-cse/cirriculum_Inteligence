const HEALTH_CATEGORY_KEYS = ['prerequisite', 'learningOutcome', 'assessment', 'skill', 'structure', 'workload'];

function buildDelta(before, after) {
  return { before, after, delta: after - before };
}

function buildChanges(before, after) {
  const changes = {
    healthScore: buildDelta(before.health.score, after.health.score),
    criticalIssues: buildDelta(before.linter.summary.critical, after.linter.summary.critical),
    warnings: buildDelta(before.linter.summary.warning, after.linter.summary.warning),
    suggestions: buildDelta(before.linter.summary.suggestion, after.linter.summary.suggestion),
    healthCategories: {}
  };

  HEALTH_CATEGORY_KEYS.forEach((key) => {
    changes.healthCategories[key] = buildDelta(before.health.breakdown[key], after.health.breakdown[key]);
  });

  changes.industryScore = before.industry && after.industry ? buildDelta(before.industry.score, after.industry.score) : null;

  return changes;
}

function buildDiff(appliedOps) {
  const diff = {
    addedCourses: [],
    removedCourses: [],
    movedCourses: [],
    addedSkills: [],
    removedSkills: [],
    addedPrerequisites: [],
    removedPrerequisites: [],
    modifiedCredits: []
  };

  appliedOps.forEach((entry) => {
    switch (entry.type) {
      case 'ADD_COURSE':
        diff.addedCourses.push(entry.course);
        break;
      case 'REMOVE_COURSE':
        diff.removedCourses.push(entry.course);
        break;
      case 'MOVE_COURSE':
        diff.movedCourses.push({ course: entry.course, fromSemesterId: entry.fromSemesterId, toSemesterId: entry.toSemesterId });
        break;
      case 'ADD_SKILL':
        diff.addedSkills.push({ courseCode: entry.courseCode, skillName: entry.skillName });
        break;
      case 'REMOVE_SKILL':
        diff.removedSkills.push({ courseCode: entry.courseCode, skillName: entry.skillName });
        break;
      case 'ADD_PREREQUISITE':
        diff.addedPrerequisites.push({
          courseCode: entry.courseCode,
          requiredCourseCode: entry.requiredCourseCode,
          type: entry.prerequisiteType
        });
        break;
      case 'REMOVE_PREREQUISITE':
        diff.removedPrerequisites.push({
          courseCode: entry.courseCode,
          requiredCourseCode: entry.requiredCourseCode,
          type: entry.prerequisiteType
        });
        break;
      case 'MODIFY_CREDITS':
        diff.modifiedCredits.push({ courseCode: entry.courseCode, before: entry.before, after: entry.after });
        break;
      default:
        break;
    }
  });

  return diff;
}

module.exports = { buildChanges, buildDiff };
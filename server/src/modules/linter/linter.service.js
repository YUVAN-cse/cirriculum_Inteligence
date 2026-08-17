const curriculumService = require('../curriculum/curriculum.service');
const semesterService = require('../semester/semester.service');
const courseService = require('../course/course.service');
const moduleService = require('../module/module.service');
const topicService = require('../topic/topic.service');
const learningOutcomeService = require('../learningOutcome/learningOutcome.service');
const assessmentService = require('../assessment/assessment.service');
const prerequisiteService = require('../prerequisite/prerequisite.service');
const skillService = require('../skill/skill.service');

async function gatherCurriculumData(curriculumId) {
  const curriculum = await curriculumService.getCurriculumById(curriculumId); // throws 404 if missing
  const versionId = curriculum.activeVersion ? curriculum.activeVersion._id : null;
  const allSkills = await skillService.listSkills();

  if (!versionId) {
    return {
      curriculumId,
      curriculumVersionId: null,
      semesters: [],
      courses: [],
      modules: [],
      topics: [],
      learningOutcomes: [],
      assessments: [],
      prerequisites: [],
      allSkills: allSkills.map((s) => s.toObject())
    };
  }

  const semesters = await semesterService.listSemestersRawForVersion(versionId);
  const courses = await courseService.listCoursesForVersion(versionId);
  const courseIds = courses.map((c) => c._id);
  const modules = await moduleService.listModulesForCourses(courseIds);
  const moduleIds = modules.map((m) => m._id);
  const topics = await topicService.listTopicsForModules(moduleIds);
  const learningOutcomes = await learningOutcomeService.listLearningOutcomesForCourses(courseIds);
  const assessments = await assessmentService.listAssessmentsForCourses(courseIds);
  const prerequisites = await prerequisiteService.listPrerequisitesForVersion(versionId);

  return {
    curriculumId,
    curriculumVersionId: versionId,
    semesters: semesters.map((s) => s.toObject()),
    courses: courses.map((c) => c.toObject()),
    modules: modules.map((m) => m.toObject()),
    topics: topics.map((t) => t.toObject()),
    learningOutcomes: learningOutcomes.map((lo) => lo.toObject()),
    assessments: assessments.map((a) => a.toObject()),
    prerequisites: prerequisites.map((p) => p.toObject()),
    allSkills: allSkills.map((s) => s.toObject())
  };
}

function createFinding({
  ruleId,
  severity,
  category,
  title,
  description,
  entityType,
  entityId,
  relatedEntityIds = [],
  evidence,
  recommendation
}) {
  return {
    ruleId,
    severity,
    category,
    title,
    description,
    entityType,
    entityId: entityId ? entityId.toString() : null,
    relatedEntityIds: relatedEntityIds.filter(Boolean).map((id) => id.toString()),
    evidence,
    recommendation
  };
}

// --------------------------------------------------------------------------
// CRITICAL RULE 1 — PREREQUISITE_CYCLE
// --------------------------------------------------------------------------
function runPrerequisiteCycleRule(data) {
  const findings = [];
  const courseById = new Map(data.courses.map((c) => [c._id.toString(), c]));

  const adjacency = new Map();
  data.prerequisites.forEach((p) => {
    const key = p.courseId.toString();
    const list = adjacency.get(key) || [];
    list.push(p.requiredCourseId.toString());
    adjacency.set(key, list);
  });

  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;
  const color = new Map();
  data.courses.forEach((c) => color.set(c._id.toString(), WHITE));

  const seenCycleSignatures = new Set();
  const path = [];

  function codeOf(id) {
    const c = courseById.get(id);
    return c ? c.code : id;
  }

  function dfs(nodeId) {
    color.set(nodeId, GRAY);
    path.push(nodeId);

    const neighbors = adjacency.get(nodeId) || [];
    for (const next of neighbors) {
      if (!courseById.has(next)) continue;
      const state = color.get(next);

      if (state === GRAY) {
        const startIndex = path.indexOf(next);
        const cycleNodes = path.slice(startIndex).concat([next]);
        const signature = Array.from(new Set(cycleNodes)).sort().join(',');
        if (!seenCycleSignatures.has(signature)) {
          seenCycleSignatures.add(signature);
          const evidencePath = cycleNodes.map(codeOf).join(' → ');
          findings.push(
            createFinding({
              ruleId: 'PREREQUISITE_CYCLE',
              severity: 'CRITICAL',
              category: 'PREREQUISITE',
              title: 'Prerequisite cycle detected',
              description:
                'A circular prerequisite dependency exists between courses, making it impossible to satisfy prerequisites in any order.',
              entityType: 'course',
              entityId: cycleNodes[0],
              relatedEntityIds: cycleNodes.slice(1),
              evidence: evidencePath,
              recommendation: 'Remove or restructure one of the prerequisite relationships in this cycle.'
            })
          );
        }
      } else if (state === WHITE) {
        dfs(next);
      }
    }

    path.pop();
    color.set(nodeId, BLACK);
  }

  data.courses.forEach((c) => {
    const id = c._id.toString();
    if (color.get(id) === WHITE) dfs(id);
  });

  return findings;
}

// --------------------------------------------------------------------------
// CRITICAL RULE 2 — INVALID_PREREQUISITE_ORDER
// --------------------------------------------------------------------------
function runPrerequisiteOrderingRule(data) {
  const findings = [];
  const courseById = new Map(data.courses.map((c) => [c._id.toString(), c]));
  const semesterOrderById = new Map(data.semesters.map((s) => [s._id.toString(), s.order]));

  data.prerequisites.forEach((p) => {
    const courseId = p.courseId.toString();
    const requiredId = p.requiredCourseId.toString();
    const course = courseById.get(courseId);
    const requiredCourse = courseById.get(requiredId);
    if (!course || !requiredCourse) return;

    const courseOrder = semesterOrderById.get(course.semesterId.toString());
    const requiredOrder = semesterOrderById.get(requiredCourse.semesterId.toString());
    if (courseOrder === undefined || requiredOrder === undefined) return;

    if (requiredOrder >= courseOrder) {
      findings.push(
        createFinding({
          ruleId: 'INVALID_PREREQUISITE_ORDER',
          severity: 'CRITICAL',
          category: 'PREREQUISITE',
          title: 'Invalid prerequisite ordering',
          description: `"${requiredCourse.code}" is required by "${course.code}" but does not occur in an earlier semester.`,
          entityType: 'course',
          entityId: course._id,
          relatedEntityIds: [requiredCourse._id],
          evidence: `${requiredCourse.code} (semester ${requiredOrder}) is a prerequisite of ${course.code} (semester ${courseOrder})`,
          recommendation: `Move "${requiredCourse.code}" to an earlier semester than "${course.code}", or remove this prerequisite.`
        })
      );
    }
  });

  return findings;
}

// --------------------------------------------------------------------------
// NEW — CRITICAL RULE: DANGLING_PREREQUISITE
// --------------------------------------------------------------------------
// Detects a prerequisite whose courseId or requiredCourseId no longer
// resolves to a real course. This can never happen on a real curriculum
// (course deletion cascades through Prerequisite), so this rule is inert
// for M1–M7. It exists specifically so the What-If Simulator (M8) can show
// the consequence of a REMOVE_COURSE operation on a course that other
// courses still require, instead of silently hiding the broken reference.
function runDanglingPrerequisiteRule(data) {
  const findings = [];
  const courseById = new Map(data.courses.map((c) => [c._id.toString(), c]));

  data.prerequisites.forEach((p) => {
    const courseId = p.courseId.toString();
    const requiredId = p.requiredCourseId.toString();
    const courseExists = courseById.has(courseId);
    const requiredExists = courseById.has(requiredId);
    if (courseExists && requiredExists) return;

    const knownCourse = courseExists ? courseById.get(courseId) : null;
    const knownRequired = requiredExists ? courseById.get(requiredId) : null;

    findings.push(
      createFinding({
        ruleId: 'DANGLING_PREREQUISITE',
        severity: 'CRITICAL',
        category: 'PREREQUISITE',
        title: 'Dangling prerequisite reference',
        description: 'A prerequisite relationship references a course that no longer exists in this curriculum.',
        entityType: 'prerequisite',
        entityId: p._id,
        relatedEntityIds: [knownCourse ? knownCourse._id : courseId, knownRequired ? knownRequired._id : requiredId].filter(
          Boolean
        ),
        evidence: `Prerequisite links ${knownCourse ? knownCourse.code : `course ${courseId}`} to ${
          knownRequired ? knownRequired.code : `course ${requiredId}`
        }, but ${!courseExists ? 'the dependent course' : 'the required course'} no longer exists.`,
        recommendation: 'Remove this prerequisite relationship, or restore the missing course.'
      })
    );
  });

  return findings;
}

// --------------------------------------------------------------------------
// WARNING RULE 3 — UNASSESSED_LEARNING_OUTCOME
// --------------------------------------------------------------------------
function runLearningOutcomeRules(data) {
  const findings = [];
  const courseById = new Map(data.courses.map((c) => [c._id.toString(), c]));

  const assessmentsByLO = new Map();
  data.assessments.forEach((a) => {
    (a.learningOutcomeIds || []).forEach((loId) => {
      const key = loId.toString();
      const set = assessmentsByLO.get(key) || new Set();
      set.add(a._id.toString());
      assessmentsByLO.set(key, set);
    });
  });

  data.learningOutcomes.forEach((lo) => {
    const loId = lo._id.toString();
    const ownAssessmentIds = (lo.assessmentIds || []).map((id) => id.toString());
    const reverseAssessmentIds = Array.from(assessmentsByLO.get(loId) || []);
    const covered = ownAssessmentIds.length > 0 || reverseAssessmentIds.length > 0;

    if (!covered) {
      const course = courseById.get(lo.courseId.toString());
      findings.push(
        createFinding({
          ruleId: 'UNASSESSED_LEARNING_OUTCOME',
          severity: 'WARNING',
          category: 'LEARNING_OUTCOME',
          title: 'Learning outcome has no assessment',
          description: `The learning outcome "${lo.description}" in ${
            course ? course.code : 'an unknown course'
          } is not linked to any assessment.`,
          entityType: 'learningOutcome',
          entityId: lo._id,
          relatedEntityIds: course ? [course._id] : [],
          evidence: `Learning outcome "${lo.description}" has 0 linked assessments.`,
          recommendation: 'Link this learning outcome to at least one assessment, or remove it if it is no longer relevant.'
        })
      );
    }
  });

  return findings;
}

// --------------------------------------------------------------------------
// WARNING RULE 4 — UNMAPPED_ASSESSMENT
// --------------------------------------------------------------------------
function runAssessmentRules(data) {
  const findings = [];
  const courseById = new Map(data.courses.map((c) => [c._id.toString(), c]));

  data.assessments.forEach((a) => {
    const loIds = a.learningOutcomeIds || [];
    if (loIds.length === 0) {
      const course = courseById.get(a.courseId.toString());
      findings.push(
        createFinding({
          ruleId: 'UNMAPPED_ASSESSMENT',
          severity: 'WARNING',
          category: 'ASSESSMENT',
          title: 'Assessment has no linked learning outcomes',
          description: `The assessment "${a.title}" in ${
            course ? course.code : 'an unknown course'
          } does not measure any learning outcome.`,
          entityType: 'assessment',
          entityId: a._id,
          relatedEntityIds: course ? [course._id] : [],
          evidence: `Assessment "${a.title}" (${a.type}, ${a.weightPercent}%) has 0 linked learning outcomes.`,
          recommendation: 'Link this assessment to the learning outcome(s) it measures, or remove it if unused.'
        })
      );
    }
  });

  return findings;
}

// --------------------------------------------------------------------------
// WARNING RULE 5 — COURSE_WITH_NO_SKILLS
// WARNING RULE 6 — ORPHAN_SKILL
// SUGGESTION RULE 11 — UNUSED_SKILL
// --------------------------------------------------------------------------
function runSkillRules(data) {
  const findings = [];
  const skillUsageInCourses = new Set();
  const skillUsageInTopics = new Set();

  data.courses.forEach((c) => (c.skillIds || []).forEach((s) => skillUsageInCourses.add((s._id || s).toString())));
  data.topics.forEach((t) => (t.skillIds || []).forEach((s) => skillUsageInTopics.add((s._id || s).toString())));

  data.courses.forEach((course) => {
    if (!course.skillIds || course.skillIds.length === 0) {
      findings.push(
        createFinding({
          ruleId: 'COURSE_WITH_NO_SKILLS',
          severity: 'WARNING',
          category: 'SKILL',
          title: 'Course has no mapped skills',
          description: `"${course.code} — ${course.title}" does not have any skills mapped to it.`,
          entityType: 'course',
          entityId: course._id,
          relatedEntityIds: [],
          evidence: `${course.code} has 0 mapped skills.`,
          recommendation: 'Map at least one skill to this course so it can contribute to skill coverage and industry alignment.'
        })
      );
    }
  });

  data.allSkills.forEach((skill) => {
    const skillId = skill._id.toString();
    const usedByCourse = skillUsageInCourses.has(skillId);
    const usedByTopic = skillUsageInTopics.has(skillId);

    if (!usedByCourse && !usedByTopic) {
      findings.push(
        createFinding({
          ruleId: 'ORPHAN_SKILL',
          severity: 'WARNING',
          category: 'SKILL',
          title: 'Orphan skill',
          description: `The skill "${skill.name}" is not referenced by any course or topic.`,
          entityType: 'skill',
          entityId: skill._id,
          relatedEntityIds: [],
          evidence: `"${skill.name}" has 0 references across all courses and topics.`,
          recommendation: 'Attach this skill to a relevant course or topic, or remove it from the skill catalog.'
        })
      );
    } else if (!usedByCourse && usedByTopic) {
      findings.push(
        createFinding({
          ruleId: 'UNUSED_SKILL',
          severity: 'SUGGESTION',
          category: 'SKILL',
          title: 'Skill not used at course level',
          description: `The skill "${skill.name}" is referenced by a topic but is not mapped to any course directly.`,
          entityType: 'skill',
          entityId: skill._id,
          relatedEntityIds: [],
          evidence: `"${skill.name}" appears on topic(s) but on 0 courses.`,
          recommendation:
            'Consider also mapping this skill to the relevant course(s) so it counts toward course-level skill coverage.'
        })
      );
    }
  });

  return findings;
}

// --------------------------------------------------------------------------
// WARNING RULE 7 — EMPTY_COURSE
// WARNING RULE 8 — ORPHAN_ENTITY
// --------------------------------------------------------------------------
function runStructureRules(data) {
  const findings = [];
  const courseById = new Map(data.courses.map((c) => [c._id.toString(), c]));
  const moduleById = new Map(data.modules.map((m) => [m._id.toString(), m]));

  const modulesByCourse = new Map();
  data.modules.forEach((m) => {
    const key = m.courseId.toString();
    const list = modulesByCourse.get(key) || [];
    list.push(m);
    modulesByCourse.set(key, list);
  });

  const learningOutcomesByCourse = new Map();
  data.learningOutcomes.forEach((lo) => {
    const key = lo.courseId.toString();
    const list = learningOutcomesByCourse.get(key) || [];
    list.push(lo);
    learningOutcomesByCourse.set(key, list);
  });

  const assessmentsByCourse = new Map();
  data.assessments.forEach((a) => {
    const key = a.courseId.toString();
    const list = assessmentsByCourse.get(key) || [];
    list.push(a);
    assessmentsByCourse.set(key, list);
  });

  data.courses.forEach((course) => {
    const courseId = course._id.toString();
    const hasModules = (modulesByCourse.get(courseId) || []).length > 0;
    const hasSkills = (course.skillIds || []).length > 0;
    const hasOutcomes = (learningOutcomesByCourse.get(courseId) || []).length > 0;
    const hasAssessments = (assessmentsByCourse.get(courseId) || []).length > 0;

    if (!hasModules && !hasSkills && !hasOutcomes && !hasAssessments) {
      findings.push(
        createFinding({
          ruleId: 'EMPTY_COURSE',
          severity: 'WARNING',
          category: 'STRUCTURE',
          title: 'Course has no meaningful content',
          description: `"${course.code} — ${course.title}" has no modules, skills, learning outcomes, or assessments.`,
          entityType: 'course',
          entityId: course._id,
          relatedEntityIds: [],
          evidence: `${course.code}: 0 modules, 0 skills, 0 learning outcomes, 0 assessments.`,
          recommendation:
            'Add at least modules/topics, skills, learning outcomes, or assessments so this course contributes meaningfully to the curriculum.'
        })
      );
    }
  });

  data.modules.forEach((mod) => {
    if (!courseById.has(mod.courseId.toString())) {
      findings.push(
        createFinding({
          ruleId: 'ORPHAN_ENTITY',
          severity: 'WARNING',
          category: 'STRUCTURE',
          title: 'Orphan module',
          description: `Module "${mod.title}" references a course that no longer exists.`,
          entityType: 'module',
          entityId: mod._id,
          relatedEntityIds: [],
          evidence: `Module "${mod.title}" has courseId ${mod.courseId} which does not resolve to an existing course.`,
          recommendation: 'Delete this orphaned module or reassign it to a valid course.'
        })
      );
    }
  });

  data.topics.forEach((topic) => {
    if (!moduleById.has(topic.moduleId.toString())) {
      findings.push(
        createFinding({
          ruleId: 'ORPHAN_ENTITY',
          severity: 'WARNING',
          category: 'STRUCTURE',
          title: 'Orphan topic',
          description: `Topic "${topic.title}" references a module that no longer exists.`,
          entityType: 'topic',
          entityId: topic._id,
          relatedEntityIds: [],
          evidence: `Topic "${topic.title}" has moduleId ${topic.moduleId} which does not resolve to an existing module.`,
          recommendation: 'Delete this orphaned topic or reassign it to a valid module.'
        })
      );
    }
  });

  data.learningOutcomes.forEach((lo) => {
    if (!courseById.has(lo.courseId.toString())) {
      findings.push(
        createFinding({
          ruleId: 'ORPHAN_ENTITY',
          severity: 'WARNING',
          category: 'STRUCTURE',
          title: 'Orphan learning outcome',
          description: `Learning outcome "${lo.description}" references a course that no longer exists.`,
          entityType: 'learningOutcome',
          entityId: lo._id,
          relatedEntityIds: [],
          evidence: `Learning outcome "${lo.description}" has courseId ${lo.courseId} which does not resolve to an existing course.`,
          recommendation: 'Delete this orphaned learning outcome or reassign it to a valid course.'
        })
      );
    }
  });

  data.assessments.forEach((a) => {
    if (!courseById.has(a.courseId.toString())) {
      findings.push(
        createFinding({
          ruleId: 'ORPHAN_ENTITY',
          severity: 'WARNING',
          category: 'STRUCTURE',
          title: 'Orphan assessment',
          description: `Assessment "${a.title}" references a course that no longer exists.`,
          entityType: 'assessment',
          entityId: a._id,
          relatedEntityIds: [],
          evidence: `Assessment "${a.title}" has courseId ${a.courseId} which does not resolve to an existing course.`,
          recommendation: 'Delete this orphaned assessment or reassign it to a valid course.'
        })
      );
    }
  });

  return findings;
}

// --------------------------------------------------------------------------
// SUGGESTION RULE 9 — POSSIBLE_TOPIC_OVERLAP
// --------------------------------------------------------------------------
function normalizeTitle(title) {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ');
}

function runTopicOverlapRule(data) {
  const findings = [];
  const courseById = new Map(data.courses.map((c) => [c._id.toString(), c]));
  const moduleById = new Map(data.modules.map((m) => [m._id.toString(), m]));

  const groups = new Map();
  data.topics.forEach((topic) => {
    const normalized = normalizeTitle(topic.title);
    if (normalized.length < 4) return;
    const list = groups.get(normalized) || [];
    list.push(topic);
    groups.set(normalized, list);
  });

  groups.forEach((topics) => {
    if (topics.length < 2) return;
    const distinctCourseIds = new Set(topics.map((t) => t.courseId.toString()));
    if (distinctCourseIds.size < 2) return;

    const evidenceParts = topics.map((t) => {
      const course = courseById.get(t.courseId.toString());
      const mod = moduleById.get(t.moduleId.toString());
      return `"${t.title}" (${course ? course.code : 'unknown course'}${mod ? ' / ' + mod.title : ''})`;
    });

    findings.push(
      createFinding({
        ruleId: 'POSSIBLE_TOPIC_OVERLAP',
        severity: 'SUGGESTION',
        category: 'STRUCTURE',
        title: 'Possible topic overlap',
        description: `${topics.length} topics share the same normalized title across different courses. This may indicate duplicated content.`,
        entityType: 'topic',
        entityId: topics[0]._id,
        relatedEntityIds: topics.slice(1).map((t) => t._id),
        evidence: evidenceParts.join(', '),
        recommendation: 'Review these topics to confirm whether the content is intentionally repeated or should be consolidated.'
      })
    );
  });

  return findings;
}

// --------------------------------------------------------------------------
// SUGGESTION RULE 10 — SEMESTER_WORKLOAD_IMBALANCE
// --------------------------------------------------------------------------
const WORKLOAD_DEVIATION_PERCENT_THRESHOLD = 0.3;
const WORKLOAD_MIN_ABSOLUTE_DEVIATION = 3;

function runWorkloadRules(data) {
  const findings = [];
  if (data.semesters.length === 0) return findings;

  const creditsBySemester = new Map();
  data.semesters.forEach((s) => creditsBySemester.set(s._id.toString(), 0));
  data.courses.forEach((c) => {
    const key = c.semesterId.toString();
    if (creditsBySemester.has(key)) {
      creditsBySemester.set(key, creditsBySemester.get(key) + (c.credits || 0));
    }
  });

  const totals = Array.from(creditsBySemester.values());
  const average = totals.reduce((sum, v) => sum + v, 0) / totals.length;
  if (average === 0) return findings;

  data.semesters.forEach((semester) => {
    const total = creditsBySemester.get(semester._id.toString());
    const absoluteDeviation = Math.abs(total - average);
    const percentDeviation = absoluteDeviation / average;

    if (
      percentDeviation > WORKLOAD_DEVIATION_PERCENT_THRESHOLD &&
      absoluteDeviation >= WORKLOAD_MIN_ABSOLUTE_DEVIATION
    ) {
      const direction = total > average ? 'higher' : 'lower';
      findings.push(
        createFinding({
          ruleId: 'SEMESTER_WORKLOAD_IMBALANCE',
          severity: 'SUGGESTION',
          category: 'WORKLOAD',
          title: 'Semester workload imbalance',
          description: `"${semester.name}" has a credit load ${direction} than the curriculum average.`,
          entityType: 'semester',
          entityId: semester._id,
          relatedEntityIds: [],
          evidence: `${semester.name}: ${total} credits vs curriculum average of ${average.toFixed(
            1
          )} credits (${(percentDeviation * 100).toFixed(0)}% deviation).`,
          recommendation: `Consider redistributing courses to and from "${semester.name}" to bring its workload closer to the curriculum average.`
        })
      );
    }
  });

  return findings;
}

function runAllRules(data) {
  return [
    ...runPrerequisiteCycleRule(data),
    ...runPrerequisiteOrderingRule(data),
    ...runDanglingPrerequisiteRule(data),
    ...runLearningOutcomeRules(data),
    ...runAssessmentRules(data),
    ...runSkillRules(data),
    ...runStructureRules(data),
    ...runTopicOverlapRule(data),
    ...runWorkloadRules(data)
  ];
}

function buildSummary(findings) {
  const summary = { critical: 0, warning: 0, suggestion: 0, total: findings.length };
  findings.forEach((f) => {
    if (f.severity === 'CRITICAL') summary.critical += 1;
    else if (f.severity === 'WARNING') summary.warning += 1;
    else if (f.severity === 'SUGGESTION') summary.suggestion += 1;
  });
  return summary;
}

async function lintCurriculum(curriculumId) {
  const data = await gatherCurriculumData(curriculumId);
  const findings = runAllRules(data);
  return { summary: buildSummary(findings), findings };
}

module.exports = {
  lintCurriculum,
  gatherCurriculumData,
  runPrerequisiteCycleRule,
  runPrerequisiteOrderingRule,
  runDanglingPrerequisiteRule,
  runLearningOutcomeRules,
  runAssessmentRules,
  runSkillRules,
  runStructureRules,
  runTopicOverlapRule,
  runWorkloadRules,
  runAllRules
};
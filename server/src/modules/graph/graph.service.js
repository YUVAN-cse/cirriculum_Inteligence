const Curriculum = require('../curriculum/curriculum.model');
const Semester = require('../semester/semester.model');
const Course = require('../course/course.model');
const CourseModule = require('../module/module.model');
const Topic = require('../topic/topic.model');
const LearningOutcome = require('../learningOutcome/learningOutcome.model');
const Assessment = require('../assessment/assessment.model');
const Prerequisite = require('../prerequisite/prerequisite.model');

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

// Simple deterministic column layout: one x-column per node type, nodes
// stacked vertically within their column in query order. No layout library
// needed — the user can drag nodes afterward, and positions are never
// persisted (the graph is recomputed fresh from MongoDB on every request).
const COLUMN_X = {
  curriculum: 0,
  semester: 300,
  course: 600,
  skill: 900,
  module: 1200,
  topic: 1500,
  learningOutcome: 1800,
  assessment: 2100
};

function makeYCounter() {
  const counts = {};
  return function nextY(type) {
    counts[type] = counts[type] || 0;
    const y = 40 + counts[type] * 140;
    counts[type] += 1;
    return y;
  };
}

async function buildGraph(curriculumId) {
  const curriculum = await Curriculum.findById(curriculumId);
  if (!curriculum) throw notFound('Curriculum not found');

  if (!curriculum.activeVersionId) {
    return { nodes: [], edges: [] };
  }

  const versionId = curriculum.activeVersionId;

  const semesters = await Semester.find({ curriculumVersionId: versionId }).sort({ order: 1 });
  const courses = await Course.find({ curriculumVersionId: versionId })
    .sort({ code: 1 })
    .populate('skillIds');
  const courseIds = courses.map((c) => c._id);

  const modules = await CourseModule.find({ courseId: { $in: courseIds } }).sort({ order: 1 });
  const moduleIds = modules.map((m) => m._id);

  const topics = await Topic.find({ moduleId: { $in: moduleIds } }).sort({ order: 1 });
  const learningOutcomes = await LearningOutcome.find({ courseId: { $in: courseIds } }).sort({ createdAt: 1 });
  const assessments = await Assessment.find({ courseId: { $in: courseIds } }).sort({ createdAt: 1 });
  const prerequisites = await Prerequisite.find({ curriculumVersionId: versionId });

  const nodes = [];
  const edges = [];
  const nextY = makeYCounter();

  // Curriculum node
  const curriculumNodeId = `curriculum-${curriculum._id}`;
  nodes.push({
    id: curriculumNodeId,
    type: 'curriculum',
    position: { x: COLUMN_X.curriculum, y: nextY('curriculum') },
    data: {
      label: curriculum.name,
      programType: curriculum.programType,
      durationYears: curriculum.durationYears
    }
  });

  // Semester nodes
  const semesterNodeId = {};
  for (const sem of semesters) {
    const id = `semester-${sem._id}`;
    semesterNodeId[sem._id.toString()] = id;
    nodes.push({
      id,
      type: 'semester',
      position: { x: COLUMN_X.semester, y: nextY('semester') },
      data: { label: sem.name, order: sem.order }
    });
    edges.push({
      id: `e-curr-sem-${sem._id}`,
      source: curriculumNodeId,
      target: id,
      label: 'CONTAINS',
      type: 'CONTAINS'
    });
  }

  // Skill nodes — deduped, one node per distinct skill actually used
  const skillNodeId = {};
  const seenSkills = {};
  for (const course of courses) {
    for (const skill of course.skillIds) {
      const key = skill._id.toString();
      if (!seenSkills[key]) seenSkills[key] = skill;
    }
  }
  for (const key of Object.keys(seenSkills)) {
    const skill = seenSkills[key];
    const id = `skill-${key}`;
    skillNodeId[key] = id;
    nodes.push({
      id,
      type: 'skill',
      position: { x: COLUMN_X.skill, y: nextY('skill') },
      data: { label: skill.name, category: skill.category }
    });
  }

  // Course nodes + CONTAINS (semester->course) + TEACHES (course->skill)
  const courseNodeId = {};
  for (const course of courses) {
    const id = `course-${course._id}`;
    courseNodeId[course._id.toString()] = id;
    nodes.push({
      id,
      type: 'course',
      position: { x: COLUMN_X.course, y: nextY('course') },
      data: {
        label: course.title,
        code: course.code,
        credits: course.credits
      }
    });

    const semId = semesterNodeId[course.semesterId.toString()];
    if (semId) {
      edges.push({
        id: `e-sem-course-${course._id}`,
        source: semId,
        target: id,
        label: 'CONTAINS',
        type: 'CONTAINS'
      });
    }

    for (const skill of course.skillIds) {
      edges.push({
        id: `e-teaches-${course._id}-${skill._id}`,
        source: id,
        target: skillNodeId[skill._id.toString()],
        label: 'TEACHES',
        type: 'TEACHES'
      });
    }
  }

  // Prerequisite edges (course -> course)
  for (const p of prerequisites) {
    const sourceId = courseNodeId[p.courseId.toString()];
    const targetId = courseNodeId[p.requiredCourseId.toString()];
    if (sourceId && targetId) {
      edges.push({
        id: `e-prereq-${p._id}`,
        source: sourceId,
        target: targetId,
        label: 'PREREQUISITE',
        type: 'PREREQUISITE'
      });
    }
  }

  // Module nodes + CONTAINS (course -> module)
  const moduleNodeId = {};
  for (const mod of modules) {
    const id = `module-${mod._id}`;
    moduleNodeId[mod._id.toString()] = id;
    nodes.push({
      id,
      type: 'module',
      position: { x: COLUMN_X.module, y: nextY('module') },
      data: { label: mod.title }
    });
    const courseId = courseNodeId[mod.courseId.toString()];
    if (courseId) {
      edges.push({
        id: `e-course-module-${mod._id}`,
        source: courseId,
        target: id,
        label: 'CONTAINS',
        type: 'CONTAINS'
      });
    }
  }

  // Topic nodes + CONTAINS (module -> topic)
  for (const topic of topics) {
    const id = `topic-${topic._id}`;
    nodes.push({
      id,
      type: 'topic',
      position: { x: COLUMN_X.topic, y: nextY('topic') },
      data: { label: topic.title }
    });
    const modId = moduleNodeId[topic.moduleId.toString()];
    if (modId) {
      edges.push({
        id: `e-module-topic-${topic._id}`,
        source: modId,
        target: id,
        label: 'CONTAINS',
        type: 'CONTAINS'
      });
    }
  }

  // Learning Outcome nodes + HAS_OUTCOME (course -> LO)
  const loNodeId = {};
  for (const lo of learningOutcomes) {
    const id = `outcome-${lo._id}`;
    loNodeId[lo._id.toString()] = id;
    nodes.push({
      id,
      type: 'learningOutcome',
      position: { x: COLUMN_X.learningOutcome, y: nextY('learningOutcome') },
      data: { label: lo.description, bloomLevel: lo.bloomLevel }
    });
    const courseId = courseNodeId[lo.courseId.toString()];
    if (courseId) {
      edges.push({
        id: `e-hasoutcome-${lo._id}`,
        source: courseId,
        target: id,
        label: 'HAS_OUTCOME',
        type: 'HAS_OUTCOME'
      });
    }
  }

  // Assessment nodes + ASSESSED_BY (LO -> assessment)
  for (const assessment of assessments) {
    const id = `assessment-${assessment._id}`;
    nodes.push({
      id,
      type: 'assessment',
      position: { x: COLUMN_X.assessment, y: nextY('assessment') },
      data: {
        label: assessment.title,
        assessmentType: assessment.type,
        weightPercent: assessment.weightPercent
      }
    });
    for (const loId of assessment.learningOutcomeIds) {
      const sourceId = loNodeId[loId.toString()];
      if (sourceId) {
        edges.push({
          id: `e-assessedby-${loId}-${assessment._id}`,
          source: sourceId,
          target: id,
          label: 'ASSESSED_BY',
          type: 'ASSESSED_BY'
        });
      }
    }
  }

  return { nodes, edges };
}

module.exports = { buildGraph };
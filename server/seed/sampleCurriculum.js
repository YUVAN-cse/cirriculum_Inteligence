require('dotenv').config();
const mongoose = require('mongoose');
const { MONGO_URI } = require('../src/config/env');

const Curriculum = require('../src/modules/curriculum/curriculum.model');
const CurriculumVersion = require('../src/modules/curriculumVersion/curriculumVersion.model');
const Semester = require('../src/modules/semester/semester.model');
const Course = require('../src/modules/course/course.model');
const CourseModule = require('../src/modules/module/module.model');
const Topic = require('../src/modules/topic/topic.model');
const Skill = require('../src/modules/skill/skill.model');
const LearningOutcome = require('../src/modules/learningOutcome/learningOutcome.model');
const Assessment = require('../src/modules/assessment/assessment.model');
const Prerequisite = require('../src/modules/prerequisite/prerequisite.model');

async function run() {
  await mongoose.connect(MONGO_URI);
  console.log('[seed] Connected to MongoDB');

  await Promise.all([
    Curriculum.deleteMany({}),
    CurriculumVersion.deleteMany({}),
    Semester.deleteMany({}),
    Course.deleteMany({}),
    CourseModule.deleteMany({}),
    Topic.deleteMany({}),
    Skill.deleteMany({}),
    LearningOutcome.deleteMany({}),
    Assessment.deleteMany({}),
    Prerequisite.deleteMany({})
  ]);
  console.log('[seed] Cleared existing collections');

  const curriculum = await Curriculum.create({
    name: 'B.Tech Computer Science Engineering',
    description: 'Sample 4-year CSE curriculum used to exercise the full pipeline.',
    programType: 'B.Tech CSE',
    durationYears: 4
  });

  const version = await CurriculumVersion.create({
    curriculumId: curriculum._id,
    versionNumber: 1,
    label: 'v1',
    status: 'published',
    parentVersionId: null
  });

  curriculum.activeVersionId = version._id;
  await curriculum.save();

  const skillNames = [
    ['Data Structures', 'Core CS'],
    ['Algorithms', 'Core CS'],
    ['REST API Design', 'Backend'],
    ['Database Design', 'Backend'],
    ['Python Programming', 'Programming'],
    ['Machine Learning Fundamentals', 'AI/ML'],
    ['Cloud Deployment', 'Cloud'],
    ['Networking Fundamentals', 'Systems']
  ];
  const skills = {};
  for (const [name, category] of skillNames) {
    skills[name] = await Skill.create({ name, category });
  }

  const semester1 = await Semester.create({ curriculumVersionId: version._id, name: 'Semester 1', order: 1 });
  const semester2 = await Semester.create({ curriculumVersionId: version._id, name: 'Semester 2', order: 2 });
  const semester3 = await Semester.create({ curriculumVersionId: version._id, name: 'Semester 3', order: 3 });

  const cs101 = await Course.create({
    curriculumVersionId: version._id,
    semesterId: semester1._id,
    code: 'CS101',
    title: 'Introduction to Programming',
    credits: 4,
    description: 'Foundations of programming using Python.',
    skillIds: [skills['Python Programming']._id]
  });

  const cs201 = await Course.create({
    curriculumVersionId: version._id,
    semesterId: semester2._id,
    code: 'CS201',
    title: 'Data Structures and Algorithms',
    credits: 4,
    description: 'Core data structures and algorithmic problem solving.',
    skillIds: [skills['Data Structures']._id, skills['Algorithms']._id]
  });

  const cs301 = await Course.create({
    curriculumVersionId: version._id,
    semesterId: semester3._id,
    code: 'CS301',
    title: 'Database Systems',
    credits: 3,
    description: 'Relational database design and query optimization.',
    skillIds: [skills['Database Design']._id]
  });

  const cs302 = await Course.create({
    curriculumVersionId: version._id,
    semesterId: semester3._id,
    code: 'CS302',
    title: 'Web Backend Development',
    credits: 3,
    description: 'Building REST APIs with modern backend frameworks.',
    skillIds: [skills['REST API Design']._id]
  });

  await Prerequisite.create({
    curriculumVersionId: version._id,
    courseId: cs201._id,
    requiredCourseId: cs101._id,
    type: 'hard'
  });

  await Prerequisite.create({
    curriculumVersionId: version._id,
    courseId: cs302._id,
    requiredCourseId: cs301._id,
    type: 'recommended'
  });

  const cs201Module = await CourseModule.create({ courseId: cs201._id, title: 'Trees and Graphs', order: 1 });
  await Topic.create({
    moduleId: cs201Module._id,
    courseId: cs201._id,
    title: 'Binary Search Trees',
    order: 1,
    skillIds: [skills['Data Structures']._id]
  });

  const lo1 = await LearningOutcome.create({
    courseId: cs201._id,
    description: 'Implement and analyze core data structures.',
    bloomLevel: 'Apply'
  });

  const assessment1 = await Assessment.create({
    courseId: cs201._id,
    title: 'Midterm Exam',
    type: 'Exam',
    weightPercent: 30,
    learningOutcomeIds: [lo1._id]
  });

  lo1.assessmentIds = [assessment1._id];
  await lo1.save();

  console.log('[seed] Sample curriculum created:', curriculum.name);
  console.log('[seed] Curriculum ID:', curriculum._id.toString());
  console.log('[seed] Active Version ID:', version._id.toString());

  await mongoose.disconnect();
  console.log('[seed] Done');
}

run().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
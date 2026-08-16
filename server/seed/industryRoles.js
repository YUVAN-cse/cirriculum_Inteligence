require('dotenv').config();
const mongoose = require('mongoose');
const { MONGO_URI } = require('../src/config/env');

const IndustryRole = require('../src/modules/industry/industryRole.model');
const IndustryRoleSkillMap = require('../src/modules/industry/industryRoleSkillMap.model');
const skillService = require('../src/modules/skill/skill.service');

// Weight scale: core = 8-10, important = 5-7, supporting = 2-4.
// Not an exhaustive industry database — a strong deterministic reference
// dataset, per the M6 spec.
const ROLE_DEFINITIONS = [
  {
    slug: 'backend-engineer',
    name: 'Backend Engineer',
    description: 'Builds and maintains backend services, APIs, databases and distributed systems.',
    category: 'Software Engineering',
    skills: [
      { name: 'Data Structures', category: 'Programming', importance: 'core', weight: 9 },
      { name: 'Algorithms', category: 'Programming', importance: 'core', weight: 9 },
      { name: 'Object Oriented Programming', category: 'Programming', importance: 'important', weight: 6 },
      { name: 'Database Design', category: 'Database', importance: 'core', weight: 9 },
      { name: 'SQL', category: 'Database', importance: 'core', weight: 8 },
      { name: 'MongoDB', category: 'Database', importance: 'important', weight: 6 },
      { name: 'REST API Design', category: 'Backend', importance: 'core', weight: 10 },
      { name: 'Authentication', category: 'Security', importance: 'important', weight: 6 },
      { name: 'Authorization', category: 'Security', importance: 'important', weight: 6 },
      { name: 'Backend Development', category: 'Backend', importance: 'core', weight: 10 },
      { name: 'Node.js', category: 'Backend', importance: 'core', weight: 9 },
      { name: 'Testing', category: 'Testing', importance: 'important', weight: 6 },
      { name: 'Git', category: 'DevOps', importance: 'supporting', weight: 4 },
      { name: 'Docker', category: 'DevOps', importance: 'important', weight: 6 },
      { name: 'Cloud Fundamentals', category: 'Cloud', importance: 'important', weight: 6 },
      { name: 'System Design', category: 'Architecture', importance: 'core', weight: 10 },
      { name: 'Caching', category: 'Architecture', importance: 'important', weight: 5 },
      { name: 'Message Queues', category: 'Architecture', importance: 'important', weight: 5 },
      { name: 'Distributed Systems', category: 'Architecture', importance: 'core', weight: 8 }
    ]
  },
  {
    slug: 'frontend-engineer',
    name: 'Frontend Engineer',
    description: 'Builds user-facing web interfaces with a focus on usability, performance and accessibility.',
    category: 'Software Engineering',
    skills: [
      { name: 'HTML', category: 'Frontend', importance: 'core', weight: 8 },
      { name: 'CSS', category: 'Frontend', importance: 'core', weight: 8 },
      { name: 'JavaScript', category: 'Programming', importance: 'core', weight: 10 },
      { name: 'TypeScript', category: 'Programming', importance: 'important', weight: 6 },
      { name: 'React', category: 'Frontend', importance: 'core', weight: 10 },
      { name: 'Next.js', category: 'Frontend', importance: 'important', weight: 7 },
      { name: 'Frontend Architecture', category: 'Architecture', importance: 'core', weight: 8 },
      { name: 'Responsive Design', category: 'Frontend', importance: 'important', weight: 6 },
      { name: 'Accessibility', category: 'Frontend', importance: 'important', weight: 5 },
      { name: 'Web Performance', category: 'Frontend', importance: 'important', weight: 5 },
      { name: 'Testing', category: 'Testing', importance: 'important', weight: 6 },
      { name: 'Git', category: 'DevOps', importance: 'supporting', weight: 4 },
      { name: 'REST API Integration', category: 'Backend', importance: 'important', weight: 6 }
    ]
  },
  {
    slug: 'full-stack-engineer',
    name: 'Full Stack Engineer',
    description: 'Works across the entire stack, from frontend interfaces to backend services and data.',
    category: 'Software Engineering',
    skills: [
      { name: 'HTML', category: 'Frontend', importance: 'important', weight: 6 },
      { name: 'CSS', category: 'Frontend', importance: 'important', weight: 6 },
      { name: 'JavaScript', category: 'Programming', importance: 'core', weight: 9 },
      { name: 'React', category: 'Frontend', importance: 'core', weight: 8 },
      { name: 'Next.js', category: 'Frontend', importance: 'important', weight: 6 },
      { name: 'Node.js', category: 'Backend', importance: 'core', weight: 9 },
      { name: 'REST API Design', category: 'Backend', importance: 'core', weight: 9 },
      { name: 'Authentication', category: 'Security', importance: 'important', weight: 5 },
      { name: 'Database Design', category: 'Database', importance: 'core', weight: 8 },
      { name: 'SQL', category: 'Database', importance: 'important', weight: 6 },
      { name: 'MongoDB', category: 'Database', importance: 'important', weight: 6 },
      { name: 'Testing', category: 'Testing', importance: 'important', weight: 6 },
      { name: 'Git', category: 'DevOps', importance: 'supporting', weight: 4 },
      { name: 'Docker', category: 'DevOps', importance: 'important', weight: 5 },
      { name: 'Cloud Fundamentals', category: 'Cloud', importance: 'important', weight: 5 },
      { name: 'System Design', category: 'Architecture', importance: 'core', weight: 8 }
    ]
  },
  {
    slug: 'data-engineer',
    name: 'Data Engineer',
    description: 'Designs and builds data pipelines, storage systems and infrastructure for large-scale data processing.',
    category: 'Data',
    skills: [
      { name: 'Python', category: 'Programming', importance: 'core', weight: 9 },
      { name: 'SQL', category: 'Database', importance: 'core', weight: 9 },
      { name: 'Data Modeling', category: 'Data', importance: 'core', weight: 8 },
      { name: 'Database Design', category: 'Database', importance: 'important', weight: 6 },
      { name: 'ETL', category: 'Data', importance: 'core', weight: 9 },
      { name: 'Data Pipelines', category: 'Data', importance: 'core', weight: 9 },
      { name: 'Data Warehousing', category: 'Data', importance: 'important', weight: 7 },
      { name: 'Distributed Systems', category: 'Architecture', importance: 'important', weight: 6 },
      { name: 'Apache Spark', category: 'Data', importance: 'important', weight: 7 },
      { name: 'Data Processing', category: 'Data', importance: 'core', weight: 8 },
      { name: 'Cloud Fundamentals', category: 'Cloud', importance: 'important', weight: 6 },
      { name: 'Docker', category: 'DevOps', importance: 'supporting', weight: 4 },
      { name: 'Git', category: 'DevOps', importance: 'supporting', weight: 3 }
    ]
  },
  {
    slug: 'ml-engineer',
    name: 'ML Engineer',
    description: 'Builds, trains, evaluates and deploys machine learning models into production systems.',
    category: 'AI/ML',
    skills: [
      { name: 'Python', category: 'Programming', importance: 'core', weight: 9 },
      { name: 'Data Structures', category: 'Programming', importance: 'important', weight: 5 },
      { name: 'Algorithms', category: 'Programming', importance: 'important', weight: 5 },
      { name: 'Statistics', category: 'AI/ML', importance: 'core', weight: 8 },
      { name: 'Linear Algebra', category: 'AI/ML', importance: 'important', weight: 6 },
      { name: 'Machine Learning', category: 'AI/ML', importance: 'core', weight: 10 },
      { name: 'Deep Learning', category: 'AI/ML', importance: 'important', weight: 7 },
      { name: 'Model Evaluation', category: 'AI/ML', importance: 'important', weight: 6 },
      { name: 'Feature Engineering', category: 'AI/ML', importance: 'important', weight: 6 },
      { name: 'Data Processing', category: 'Data', importance: 'important', weight: 6 },
      { name: 'MLOps', category: 'AI/ML', importance: 'important', weight: 6 },
      { name: 'Docker', category: 'DevOps', importance: 'supporting', weight: 4 },
      { name: 'Cloud Fundamentals', category: 'Cloud', importance: 'supporting', weight: 4 },
      { name: 'Git', category: 'DevOps', importance: 'supporting', weight: 3 }
    ]
  },
  {
    slug: 'cloud-devops-engineer',
    name: 'Cloud / DevOps Engineer',
    description: 'Builds and operates cloud infrastructure, deployment pipelines and system reliability practices.',
    category: 'Cloud & DevOps',
    skills: [
      { name: 'Linux', category: 'DevOps', importance: 'core', weight: 8 },
      { name: 'Networking', category: 'DevOps', importance: 'important', weight: 6 },
      { name: 'Git', category: 'DevOps', importance: 'supporting', weight: 4 },
      { name: 'Docker', category: 'DevOps', importance: 'core', weight: 9 },
      { name: 'Kubernetes', category: 'DevOps', importance: 'core', weight: 9 },
      { name: 'CI/CD', category: 'DevOps', importance: 'core', weight: 8 },
      { name: 'Cloud Fundamentals', category: 'Cloud', importance: 'core', weight: 9 },
      { name: 'AWS', category: 'Cloud', importance: 'important', weight: 7 },
      { name: 'Infrastructure as Code', category: 'DevOps', importance: 'important', weight: 7 },
      { name: 'Monitoring', category: 'DevOps', importance: 'important', weight: 6 },
      { name: 'Logging', category: 'DevOps', importance: 'supporting', weight: 4 },
      { name: 'Security', category: 'Security', importance: 'important', weight: 6 },
      { name: 'Distributed Systems', category: 'Architecture', importance: 'important', weight: 6 },
      { name: 'System Design', category: 'Architecture', importance: 'important', weight: 6 }
    ]
  }
];

async function run() {
  await mongoose.connect(MONGO_URI);
  console.log('[seed:industry] Connected to MongoDB');

  for (const roleDef of ROLE_DEFINITIONS) {
    // Idempotent: upsert by slug rather than always inserting.
    const role = await IndustryRole.findOneAndUpdate(
      { slug: roleDef.slug },
      {
        slug: roleDef.slug,
        name: roleDef.name,
        description: roleDef.description,
        category: roleDef.category
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    for (const skillDef of roleDef.skills) {
      // Reuses the existing skill.service logic — same case-insensitive
      // find-or-create the Curriculum Builder uses, so no duplicate skills
      // are ever created.
      const skill = await skillService.findOrCreateSkill(skillDef.name, skillDef.category);

      // Idempotent: upsert by (roleId, skillId) rather than always inserting.
      await IndustryRoleSkillMap.findOneAndUpdate(
        { roleId: role._id, skillId: skill._id },
        {
          roleId: role._id,
          skillId: skill._id,
          importance: skillDef.importance,
          weight: skillDef.weight,
          minimumLevel: skillDef.minimumLevel || 'intermediate'
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    console.log(`[seed:industry] Upserted role "${role.name}" with ${roleDef.skills.length} skill requirements`);
  }

  console.log('[seed:industry] Done');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[seed:industry] Failed:', err);
  process.exit(1);
});
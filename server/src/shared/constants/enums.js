const VERSION_STATUS = ['draft', 'published', 'simulation', 'archived'];
const SEVERITY = ['CRITICAL', 'WARNING', 'SUGGESTION'];
const PREREQUISITE_TYPE = ['hard', 'recommended'];
const ASSESSMENT_TYPE = ['Exam', 'Quiz', 'Assignment', 'Lab', 'Project'];
const LINT_CATEGORY = ['PREREQUISITE', 'LEARNING_OUTCOME', 'ASSESSMENT', 'SKILL', 'STRUCTURE', 'WORKLOAD'];
const INDUSTRY_ROLES = [
  'Software Engineer',
  'Backend Engineer',
  'AI/ML Engineer',
  'Data Engineer',
  'Cloud Engineer',
  'Cybersecurity Engineer'
];

module.exports = {
  VERSION_STATUS,
  SEVERITY,
  PREREQUISITE_TYPE,
  ASSESSMENT_TYPE,
  LINT_CATEGORY,
  INDUSTRY_ROLES
};
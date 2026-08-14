const linterService = require('../linter/linter.service');

// Transparent, documented penalty model — the only numbers the score is
// ever built from.
const SEVERITY_PENALTY = {
  CRITICAL: -15,
  WARNING: -4,
  SUGGESTION: -1
};

const CATEGORY_KEYS = {
  PREREQUISITE: 'prerequisite',
  LEARNING_OUTCOME: 'learningOutcome',
  ASSESSMENT: 'assessment',
  SKILL: 'skill',
  STRUCTURE: 'structure',
  WORKLOAD: 'workload'
};

const CATEGORY_LABELS = {
  prerequisite: 'Prerequisite health',
  learningOutcome: 'Learning outcome coverage',
  assessment: 'Assessment alignment',
  skill: 'Skill coverage',
  structure: 'Curriculum structure',
  workload: 'Workload balance'
};

function isKnownSeverity(severity) {
  return Object.prototype.hasOwnProperty.call(SEVERITY_PENALTY, severity);
}

// Edge case 8: an unknown/invalid severity on a finding is safely ignored
// rather than crashing the calculation or producing NaN.
function calculateIssueSummary(findings) {
  const summary = { critical: 0, warning: 0, suggestion: 0, total: 0 };

  (findings || []).forEach((f) => {
    if (!f || !isKnownSeverity(f.severity)) return;
    if (f.severity === 'CRITICAL') summary.critical += 1;
    else if (f.severity === 'WARNING') summary.warning += 1;
    else if (f.severity === 'SUGGESTION') summary.suggestion += 1;
    summary.total += 1;
  });

  return summary;
}

function calculatePenaltyImpact(findings) {
  const impact = { critical: 0, warning: 0, suggestion: 0 };

  (findings || []).forEach((f) => {
    if (!f || !isKnownSeverity(f.severity)) return;
    if (f.severity === 'CRITICAL') impact.critical += SEVERITY_PENALTY.CRITICAL;
    else if (f.severity === 'WARNING') impact.warning += SEVERITY_PENALTY.WARNING;
    else if (f.severity === 'SUGGESTION') impact.suggestion += SEVERITY_PENALTY.SUGGESTION;
  });

  return impact;
}

function calculateOverallScore(findings) {
  const impact = calculatePenaltyImpact(findings);
  const totalPenalty = -(impact.critical + impact.warning + impact.suggestion);
  return Math.max(0, 100 - totalPenalty);
}

// Edge case 9: an unknown/invalid category on a finding is safely ignored —
// it still shows up in the overall score (via calculateOverallScore, which
// doesn't filter by category) but contributes to no specific category bar.
function calculateCategoryScores(findings) {
  const scores = {};
  Object.values(CATEGORY_KEYS).forEach((key) => {
    scores[key] = 100;
  });

  (findings || []).forEach((f) => {
    if (!f || !isKnownSeverity(f.severity)) return;
    const categoryKey = CATEGORY_KEYS[f.category];
    if (!categoryKey) return;
    scores[categoryKey] += SEVERITY_PENALTY[f.severity];
  });

  Object.keys(scores).forEach((key) => {
    scores[key] = Math.max(0, scores[key]);
  });

  return scores;
}

function getHealthStatus(score) {
  if (score >= 90) return 'EXCELLENT';
  if (score >= 75) return 'GOOD';
  if (score >= 60) return 'FAIR';
  if (score >= 40) return 'NEEDS_ATTENTION';
  return 'CRITICAL';
}

function findWeakestCategory(breakdown) {
  const orderedKeys = Object.values(CATEGORY_KEYS);
  let weakestKey = null;
  let weakestScore = 101;

  orderedKeys.forEach((key) => {
    const value = breakdown[key];
    if (typeof value === 'number' && value < weakestScore) {
      weakestScore = value;
      weakestKey = key;
    }
  });

  return { key: weakestKey, score: weakestScore };
}

function generateHealthExplanation(score, breakdown, summary) {
  if (summary.total === 0) {
    return ['Excellent — no curriculum health issues were detected.'];
  }

  const explanation = [];

  if (score >= 90) {
    explanation.push('The curriculum has strong structural health with minimal detected issues.');
  } else if (score < 60) {
    explanation.push('The curriculum requires significant structural improvements.');
  } else {
    explanation.push('The curriculum has generally sound structure with some areas needing attention.');
  }

  if (summary.critical > 0) {
    explanation.push('Critical structural issues are significantly affecting curriculum health.');
  } else {
    explanation.push('No critical curriculum issues were detected.');
  }

  if (summary.warning > 0) {
    explanation.push('The curriculum contains several issues that should be reviewed.');
  }

  if (summary.suggestion > 0) {
    explanation.push('Some optimization opportunities were identified.');
  }

  const weakest = findWeakestCategory(breakdown);
  if (weakest.key && weakest.score < 100) {
    explanation.push(`${CATEGORY_LABELS[weakest.key]} is currently the weakest health category.`);
  }

  return explanation;
}

/**
 * M5 consumes M4 directly: it calls the existing linter service and derives
 * the score, category breakdown, issue summary, penalty impact and
 * explanation purely from the findings array it returns. No detection logic
 * is duplicated here — this module only scores what the linter already
 * found.
 */
async function calculateHealth(curriculumId) {
  const lintReport = await linterService.lintCurriculum(curriculumId); // throws 404 if curriculum missing
  const findings = lintReport.findings;

  const issues = calculateIssueSummary(findings);
  const impact = calculatePenaltyImpact(findings);
  const score = calculateOverallScore(findings);
  const breakdown = calculateCategoryScores(findings);
  const status = getHealthStatus(score);
  const explanation = generateHealthExplanation(score, breakdown, issues);

  return { score, status, breakdown, issues, impact, explanation };
}

module.exports = {
  calculateHealth,
  calculateOverallScore,
  calculateCategoryScores,
  calculateIssueSummary,
  calculatePenaltyImpact,
  getHealthStatus,
  generateHealthExplanation,
  SEVERITY_PENALTY,
  CATEGORY_KEYS,
  CATEGORY_LABELS
};
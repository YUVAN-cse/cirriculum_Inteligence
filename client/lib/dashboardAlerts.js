// Pure display function — filters and relabels data already produced by
// M4 (linter), M5 (health), M6 (industry), and M7 (recommendations).
// Computes nothing new: no scores, no severities, no rules engine.

const HEALTH_CATEGORY_LABELS = {
  prerequisite: 'Prerequisite health',
  learningOutcome: 'Learning outcome coverage',
  assessment: 'Assessment alignment',
  skill: 'Skill coverage',
  structure: 'Curriculum structure',
  workload: 'Workload balance'
};

// Reuses the same GOOD-status boundary M5's getHealthStatus() already
// defines (score >= 75 is GOOD or better) — not a new threshold.
const WEAK_HEALTH_THRESHOLD = 75;

export function buildPriorityAlerts(
  { linterFindings, healthBreakdown, industryGaps, recommendations },
  maxAlerts = 6
) {
  const alerts = [];

  // 1. Critical linter findings
  (linterFindings || [])
    .filter((f) => f.severity === 'CRITICAL')
    .forEach((f) => {
      alerts.push({ emoji: '🔴', text: f.title, group: 1 });
    });

  // 2. Low health categories
  if (healthBreakdown) {
    Object.entries(healthBreakdown).forEach(([key, score]) => {
      if (typeof score === 'number' && score < WEAK_HEALTH_THRESHOLD) {
        alerts.push({
          emoji: '🟠',
          text: `${HEALTH_CATEGORY_LABELS[key] || key} is below target (${score}/100)`,
          group: 2
        });
      }
    });
  }

  // 3. Missing core industry skills
  (industryGaps || [])
    .filter((g) => g.status === 'missing' && g.importance === 'core')
    .forEach((g) => {
      alerts.push({ emoji: '🟠', text: `${g.skill} is missing`, group: 3 });
    });

  // 4. High-priority AI recommendations
  (recommendations || [])
    .filter((r) => r.priority === 'HIGH')
    .forEach((r) => {
      alerts.push({ emoji: '🟡', text: r.title, group: 4 });
    });

  return alerts.sort((a, b) => a.group - b.group).slice(0, maxAlerts);
}
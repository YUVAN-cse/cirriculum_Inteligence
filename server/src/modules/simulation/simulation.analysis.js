const linterService = require('../linter/linter.service');
const healthService = require('../health/health.service');
const industryService = require('../industry/industry.service');

/**
 * Runs the SAME deterministic M4/M5/M6 pure functions against a plain-JS
 * snapshot instead of live MongoDB data. Nothing here re-implements a
 * rule, score formula, or coverage calculation — every computation below
 * calls directly into linterService / healthService / industryService.
 * Only the input (real DB vs. simulated snapshot) differs.
 */
async function analyzeSnapshot(snapshot, roleSlug) {
  const findings = linterService.runAllRules(snapshot);

  const linterSummary = healthService.calculateIssueSummary(findings);
  const linter = { summary: linterSummary, findings };

  const healthScore = healthService.calculateOverallScore(findings);
  const healthBreakdown = healthService.calculateCategoryScores(findings);
  const healthStatus = healthService.getHealthStatus(healthScore);
  const health = { score: healthScore, status: healthStatus, breakdown: healthBreakdown };

  let industry = null;
  if (roleSlug) {
    industry = await analyzeIndustryForSnapshot(snapshot, roleSlug);
  }

  return { linter, health, industry };
}

async function analyzeIndustryForSnapshot(snapshot, roleSlug) {
  const role = await industryService.getRoleBySlug(roleSlug); // throws 404 for unknown role
  const requiredSkills = await industryService.getRoleSkillRequirements(role._id);

  const seen = new Map();
  snapshot.courses.forEach((course) => {
    (course.skillIds || []).forEach((skill) => {
      if (!skill || !skill.name) return;
      const normalized = industryService.normalizeSkillName(skill.name);
      if (normalized && !seen.has(normalized)) seen.set(normalized, skill.name);
    });
  });
  const curriculumSkillEntries = Array.from(seen.entries());
  const curriculumSkillSet = new Set(curriculumSkillEntries.map(([norm]) => norm));

  const coverage = industryService.calculateSkillCoverage(requiredSkills, curriculumSkillSet, curriculumSkillEntries);
  const score = industryService.calculateIndustryScore(coverage);
  const status = industryService.getIndustryStatus(score);
  const summary = industryService.calculateCoverageSummary(coverage);
  const categories = industryService.calculateCategoryScores(coverage);
  const topGaps = industryService.getTopGaps(coverage);
  const topStrengths = industryService.getTopStrengths(coverage);

  return { role: { name: role.name, slug: role.slug }, score, status, summary, categories, topGaps, topStrengths };
}

module.exports = { analyzeSnapshot };
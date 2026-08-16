const IndustryRole = require('./industryRole.model');
const IndustryRoleSkillMap = require('./industryRoleSkillMap.model');
const curriculumService = require('../curriculum/curriculum.service');
const courseService = require('../course/course.service');

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

const IMPORTANCE_RANK = { core: 3, important: 2, supporting: 1 };

// Deterministic, conservative partial-coverage map. Only used when NO exact
// normalized match exists. Every entry here is an explicit human-authored
// mapping — never inferred, never AI-generated. Keys and values are already
// normalized (see normalizeSkillName below) so lookups are a direct match.
const RELATED_SKILL_MAP = {
  'database design': ['sql', 'mongodb'],
  'system design': ['distributed systems'],
  authentication: ['authorization'],
  authorization: ['authentication'],
  'rest api integration': ['rest api design'],
  'frontend architecture': ['react', 'next js'],
  'data processing': ['etl', 'data pipelines'],
  'cloud fundamentals': ['aws', 'docker']
};

// --------------------------------------------------------------------------
// Pure, testable functions
// --------------------------------------------------------------------------

function normalizeSkillName(name) {
  if (typeof name !== 'string') return '';
  return name
    .trim()
    .toLowerCase()
    .replace(/[.\-_/]+/g, ' ') // simple punctuation -> space (e.g. "Node.js" -> "node js")
    .replace(/[^a-z0-9\s]/g, '') // strip any remaining punctuation
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeWeight(weight) {
  return typeof weight === 'number' && Number.isFinite(weight) && weight > 0 ? weight : 0;
}

function sanitizeImportance(importance) {
  return ['core', 'important', 'supporting'].includes(importance) ? importance : 'supporting';
}

function calculateSkillCoverage(requiredSkills, curriculumSkillSet, curriculumSkillEntries) {
  return requiredSkills.map((req) => {
    const normalizedRequired = normalizeSkillName(req.skill);
    const weight = sanitizeWeight(req.weight);
    const importance = sanitizeImportance(req.importance);
    const category = req.category || 'General';

    if (curriculumSkillSet.has(normalizedRequired)) {
      const match = curriculumSkillEntries.find(([norm]) => norm === normalizedRequired);
      return {
        skill: req.skill,
        category,
        importance,
        weight,
        status: 'covered',
        coveragePercent: 100,
        matchedCurriculumSkills: match ? [match[1]] : [req.skill]
      };
    }

    const relatedNormalizedNames = RELATED_SKILL_MAP[normalizedRequired] || [];
    const matchedRelated = relatedNormalizedNames
      .filter((relNorm) => curriculumSkillSet.has(relNorm))
      .map((relNorm) => {
        const found = curriculumSkillEntries.find(([norm]) => norm === relNorm);
        return found ? found[1] : relNorm;
      });

    if (matchedRelated.length > 0) {
      return {
        skill: req.skill,
        category,
        importance,
        weight,
        status: 'partial',
        coveragePercent: 50,
        matchedCurriculumSkills: matchedRelated
      };
    }

    return {
      skill: req.skill,
      category,
      importance,
      weight,
      status: 'missing',
      coveragePercent: 0,
      matchedCurriculumSkills: []
    };
  });
}

function calculateIndustryScore(coverage) {
  const totalWeight = coverage.reduce((sum, c) => sum + c.weight, 0);
  if (totalWeight === 0) return 0;
  const earnedWeight = coverage.reduce((sum, c) => sum + (c.weight * c.coveragePercent) / 100, 0);
  const score = Math.round((earnedWeight / totalWeight) * 100);
  return Math.max(0, Math.min(100, score));
}

function calculateCoverageSummary(coverage) {
  const summary = { required: coverage.length, covered: 0, partial: 0, missing: 0 };
  coverage.forEach((c) => {
    if (c.status === 'covered') summary.covered += 1;
    else if (c.status === 'partial') summary.partial += 1;
    else summary.missing += 1;
  });
  return summary;
}

function calculateCategoryScores(coverage) {
  const groups = new Map();
  coverage.forEach((c) => {
    const category = c.category || 'General';
    const bucket = groups.get(category) || { requiredWeight: 0, earnedWeight: 0 };
    bucket.requiredWeight += c.weight;
    bucket.earnedWeight += (c.weight * c.coveragePercent) / 100;
    groups.set(category, bucket);
  });

  return Array.from(groups.entries())
    .map(([category, bucket]) => ({
      category,
      score: bucket.requiredWeight > 0 ? Math.round((bucket.earnedWeight / bucket.requiredWeight) * 100) : 0,
      requiredWeight: bucket.requiredWeight,
      earnedWeight: Math.round(bucket.earnedWeight * 100) / 100
    }))
    .sort((a, b) => a.category.localeCompare(b.category));
}

function getIndustryStatus(score) {
  if (score >= 90) return 'EXCELLENT';
  if (score >= 75) return 'GOOD';
  if (score >= 60) return 'FAIR';
  if (score >= 40) return 'NEEDS_ATTENTION';
  return 'CRITICAL';
}

function getTopGaps(coverage, limit = 5) {
  return coverage
    .filter((c) => c.status !== 'covered')
    .slice()
    .sort((a, b) => {
      const rankDiff = IMPORTANCE_RANK[b.importance] - IMPORTANCE_RANK[a.importance];
      if (rankDiff !== 0) return rankDiff;
      if (b.weight !== a.weight) return b.weight - a.weight;
      return a.skill.localeCompare(b.skill);
    })
    .slice(0, limit);
}

function getTopStrengths(coverage, limit = 5) {
  return coverage
    .filter((c) => c.status === 'covered')
    .slice()
    .sort((a, b) => {
      if (b.weight !== a.weight) return b.weight - a.weight;
      return a.skill.localeCompare(b.skill);
    })
    .slice(0, limit);
}

function buildGapsWithReason(coverage) {
  return coverage
    .filter((c) => c.status !== 'covered')
    .map((c) => ({
      ...c,
      reason:
        c.status === 'partial'
          ? `Partially covered via related curriculum skill(s): ${c.matchedCurriculumSkills.join(', ')}.`
          : 'No matching curriculum skill was found.'
    }));
}

function generateExplanation(roleName, summary, categories, topGaps, insufficientData) {
  if (insufficientData) {
    return 'No curriculum skills have been mapped yet.';
  }
  if (summary.required === 0) {
    return `No industry requirements are defined for ${roleName}.`;
  }

  const sortedByScoreDesc = categories.slice().sort((a, b) => b.score - a.score);
  const strongest = sortedByScoreDesc[0];
  const weakest = sortedByScoreDesc[sortedByScoreDesc.length - 1];

  let sentence = `This curriculum covers ${summary.covered} of ${summary.required} required skills for ${roleName}.`;

  if (strongest && weakest && strongest.category !== weakest.category) {
    sentence += ` The strongest coverage is in ${strongest.category} skills, while ${weakest.category} has the largest gaps.`;
  } else if (topGaps.length > 0) {
    sentence += ` The largest gap is in ${topGaps[0].skill}.`;
  }

  return sentence;
}

// --------------------------------------------------------------------------
// Data access (own models only)
// --------------------------------------------------------------------------

async function listRoles() {
  const roles = await IndustryRole.find().sort({ name: 1 });
  return roles.map((r) => ({
    id: r._id.toString(),
    name: r.name,
    slug: r.slug,
    description: r.description,
    category: r.category
  }));
}

async function getRoleBySlug(slug) {
  if (!slug) throw notFound('Industry role not found');
  const role = await IndustryRole.findOne({ slug: slug.toLowerCase().trim() });
  if (!role) throw notFound('Industry role not found');
  return role;
}

async function getRoleSkillRequirements(roleId) {
  const entries = await IndustryRoleSkillMap.find({ roleId }).populate('skillId');
  return entries
    .filter((e) => e.skillId) // skip dangling refs safely — never crash
    .map((e) => ({
      skill: e.skillId.name,
      category: e.skillId.category || 'General',
      importance: e.importance,
      weight: e.weight,
      minimumLevel: e.minimumLevel
    }));
}

/**
 * Orchestrates the full comparison: curriculum skills (read via
 * courseService, never the Course model directly) vs. industry role
 * requirements (read from this module's own models). Only course-level
 * skillIds are used as "curriculum skills" — the same inventory M4/M5 treat
 * as the curriculum's skill coverage — keeping this metric consistent with
 * the rest of the system rather than introducing a second definition.
 */
async function calculateAlignment(curriculumId, roleSlug) {
  const curriculum = await curriculumService.getCurriculumById(curriculumId); // throws 404
  const role = await getRoleBySlug(roleSlug); // throws 404
  const requiredSkills = await getRoleSkillRequirements(role._id);

  let curriculumSkillEntries = [];
  if (curriculum.activeVersion) {
    const courses = await courseService.listCoursesForVersion(curriculum.activeVersion._id);
    const seen = new Map();
    courses.forEach((course) => {
      (course.skillIds || []).forEach((skill) => {
        const normalized = normalizeSkillName(skill.name);
        if (normalized && !seen.has(normalized)) seen.set(normalized, skill.name);
      });
    });
    curriculumSkillEntries = Array.from(seen.entries());
  }

  const curriculumSkillSet = new Set(curriculumSkillEntries.map(([norm]) => norm));
  const insufficientData = curriculumSkillSet.size === 0;

  const coverage = calculateSkillCoverage(requiredSkills, curriculumSkillSet, curriculumSkillEntries);
  const score = calculateIndustryScore(coverage);
  const status = getIndustryStatus(score);
  const summary = calculateCoverageSummary(coverage);
  const categories = calculateCategoryScores(coverage);
  const topGaps = getTopGaps(coverage);
  const topStrengths = getTopStrengths(coverage);
  const gaps = buildGapsWithReason(coverage);
  const explanation = generateExplanation(role.name, summary, categories, topGaps, insufficientData);

  return {
    curriculum: { id: curriculum._id.toString(), name: curriculum.name },
    role: { name: role.name, slug: role.slug },
    score,
    status,
    summary,
    coverage,
    gaps,
    categories,
    topGaps,
    topStrengths,
    explanation,
    insufficientData
  };
}

module.exports = {
  listRoles,
  getRoleBySlug,
  getRoleSkillRequirements,
  calculateAlignment,
  normalizeSkillName,
  calculateSkillCoverage,
  calculateIndustryScore,
  calculateCategoryScores,
  calculateCoverageSummary,
  getIndustryStatus,
  getTopGaps,
  getTopStrengths,
  RELATED_SKILL_MAP
};
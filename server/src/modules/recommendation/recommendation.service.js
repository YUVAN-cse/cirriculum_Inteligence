const curriculumService = require('../curriculum/curriculum.service');
const linterService = require('../linter/linter.service');
const healthService = require('../health/health.service');
const industryService = require('../industry/industry.service');
const groqService = require('../../shared/ai/groq.service');
const { aiResponseSchema } = require('./recommendation.validation');

// Reduced from 20 -> 8. This was the single largest contributor to the
// 6198-token overflow: each finding carried 4 text fields (title,
// description, evidence, recommendation), and 20 of them easily exceeded
// Groq's free-tier 6000 TPM limit once combined with max_tokens.
const MAX_FINDINGS_SENT_TO_AI = 8;
const MAX_RECOMMENDATIONS = 5;
const HEALTH_CATEGORY_KEYS = ['prerequisite', 'learningOutcome', 'assessment', 'skill', 'structure', 'workload'];
const PRIORITY_RANK = { HIGH: 3, MEDIUM: 2, LOW: 1 };

// Lowered from 2500 -> 1400. Groq's TPM limit counts requested completion
// budget alongside prompt tokens, so this alone removes ~1100 tokens from
// every request regardless of curriculum size.
const RECOMMENDATION_MAX_TOKENS = 1400;

// Rough heuristic (~4 chars/token) used only for the diagnostic log below —
// not sent to Groq, not used for any business logic.
function estimateTokenCount(text) {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

function truncate(text, maxLen) {
  if (!text) return '';
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

// --------------------------------------------------------------------------
// Deterministic finding identity
// --------------------------------------------------------------------------
function buildFindingId(finding) {
  return `${finding.ruleId}:${finding.entityType}:${finding.entityId || 'none'}`;
}

// Prioritizes CRITICAL, then WARNING, then SUGGESTION, then caps the count.
// Unchanged in behavior — only the cap and the per-finding field set change.
function prioritizeFindingsForPrompt(findings) {
  const severityRank = { CRITICAL: 3, WARNING: 2, SUGGESTION: 1 };
  return [...findings]
    .sort((a, b) => {
      const rankDiff = (severityRank[b.severity] || 0) - (severityRank[a.severity] || 0);
      if (rankDiff !== 0) return rankDiff;
      return a.ruleId.localeCompare(b.ruleId);
    })
    .slice(0, MAX_FINDINGS_SENT_TO_AI);
}

// --------------------------------------------------------------------------
// Gather deterministic analysis (M4 + M5 + M6) via service-to-service calls
// --------------------------------------------------------------------------
async function gatherAnalysis(curriculumId, roleSlug) {
  const curriculum = await curriculumService.getCurriculumById(curriculumId); // throws 404 if missing
  const lintReport = await linterService.lintCurriculum(curriculumId);
  const health = await healthService.calculateHealth(curriculumId);

  let industry = null;
  if (roleSlug) {
    industry = await industryService.calculateAlignment(curriculumId, roleSlug); // throws 404 for unknown role
  }

  return { curriculum, lintReport, health, industry };
}

// --------------------------------------------------------------------------
// Grounding payload — the ONLY data the AI is allowed to reason from
// --------------------------------------------------------------------------
// CHANGED: each finding now sends only id, severity, category, title, and a
// truncated evidence string. "description" and the linter's own
// "recommendation" text were dropped — description mostly restated the
// title, and the linter's suggested fix isn't needed for the AI to ground
// itself (the AI generates its own recommendation from evidence + category).
// This keeps the same real findings as the source of truth (nothing about
// what counts as "grounded" changes) while cutting per-finding size by
// roughly half.
function buildGroundingPayload({ curriculum, lintReport, health, industry }) {
  const promptFindings = prioritizeFindingsForPrompt(lintReport.findings).map((f) => ({
    id: buildFindingId(f),
    severity: f.severity,
    category: f.category,
    title: truncate(f.title, 90),
    evidence: truncate(f.evidence, 160)
  }));

  return {
    curriculum: {
      id: curriculum._id.toString(),
      name: curriculum.name,
      programType: curriculum.programType,
      durationYears: curriculum.durationYears
    },
    health: {
      score: health.score,
      status: health.status,
      breakdown: health.breakdown
    },
    linter: {
      summary: lintReport.summary,
      findings: promptFindings
    },
    industry: industry
      ? {
          role: industry.role,
          score: industry.score,
          status: industry.status,
          summary: industry.summary,
          gaps: industry.topGaps.map((g) => ({
            skill: g.skill,
            category: g.category,
            importance: g.importance,
            weight: g.weight,
            status: g.status
          })),
          strengths: industry.topStrengths.map((s) => ({
            skill: s.skill,
            category: s.category,
            weight: s.weight
          }))
        }
      : null
  };
}

// --------------------------------------------------------------------------
// Prompts
// --------------------------------------------------------------------------
// CHANGED: trimmed redundant sentences while keeping every grounding rule
// intact — no protective instruction was removed, only repeated phrasing.
function buildSystemPrompt() {
  return `You are a curriculum improvement assistant.
You receive deterministic curriculum analysis from trusted internal engines (a linter, a health scorer, an industry alignment engine).
Only make recommendations supported by the supplied evidence. Never invent curriculum facts, industry requirements, findings, scores, or statistics.
Never claim a course teaches a skill unless the supplied data indicates it.
Cite evidence using the EXACT finding ids, skill names, and health category keys supplied — never invented ones.
If evidence is insufficient for a recommendation, do not make it.
Return a maximum of 5 recommendations, prioritized by importance. Combine findings that point to the same underlying problem into one recommendation.
Return ONLY the requested JSON object, no prose outside it.`;
}

// CHANGED: the shape example is now a single minimal item instead of a
// fully-fleshed multi-string example — same required keys, smaller footprint.
function buildUserPrompt(payload) {
  const responseShapeExample = {
    summary: 'Brief overview grounded only in the data below.',
    recommendations: [
      {
        title: 'Actionable title',
        priority: 'HIGH | MEDIUM | LOW',
        category: 'e.g. Industry Alignment, Prerequisites, Skill Coverage',
        problem: 'Grounded in data below',
        evidence: ['Cite a specific finding id, skill gap, or health category from the data below'],
        recommendation: 'Concrete action',
        implementation: ['Step 1', 'Step 2'],
        expectedImpact: 'Grounded in data below',
        sourceRefs: {
          linterFindingIds: ['exact ids from linter.findings[].id, or []'],
          industrySkillNames: ['exact names from industry.gaps[].skill or industry.strengths[].skill, or []'],
          healthCategories: ['exact keys from health.breakdown, or []']
        }
      }
    ]
  };

  return `Deterministic curriculum analysis data (use ONLY this as evidence):
${JSON.stringify(payload)}

Respond with ONLY JSON matching this shape (shape example only, not data to reuse):
${JSON.stringify(responseShapeExample)}`;
}

function parseAIResponse(rawContent) {
  let parsed;
  try {
    parsed = JSON.parse(rawContent);
  } catch (err) {
    const error = new Error('AI response was not valid JSON');
    error.statusCode = 502;
    throw error;
  }

  const result = aiResponseSchema.safeParse(parsed);
  if (!result.success) {
    const error = new Error('AI response did not match the expected structure');
    error.statusCode = 502;
    throw error;
  }

  return result.data;
}

// --------------------------------------------------------------------------
// Deterministic priority floor — unchanged
// --------------------------------------------------------------------------
function deriveDeterministicPriority(rec, payload, validLinterFindingsById, industryGapsBySkill) {
  let hasCritical = false;
  let hasWarning = false;
  let hasCoreIndustryGap = false;
  let hasImportantIndustryGap = false;
  let hasWeakHealthCategory = false;
  let hasModerateHealthCategory = false;

  (rec.sourceRefs.linterFindingIds || []).forEach((id) => {
    const finding = validLinterFindingsById.get(id);
    if (!finding) return;
    if (finding.severity === 'CRITICAL') hasCritical = true;
    if (finding.severity === 'WARNING') hasWarning = true;
  });

  (rec.sourceRefs.industrySkillNames || []).forEach((skillName) => {
    const gap = industryGapsBySkill.get(skillName.toLowerCase());
    if (!gap) return;
    if (gap.importance === 'core') hasCoreIndustryGap = true;
    if (gap.importance === 'important') hasImportantIndustryGap = true;
  });

  (rec.sourceRefs.healthCategories || []).forEach((key) => {
    const score = payload.health.breakdown[key];
    if (typeof score !== 'number') return;
    if (score < 60) hasWeakHealthCategory = true;
    else if (score < 80) hasModerateHealthCategory = true;
  });

  if (hasCritical || hasCoreIndustryGap || hasWeakHealthCategory) return 'HIGH';
  if (hasWarning || hasImportantIndustryGap || hasModerateHealthCategory) return 'MEDIUM';
  return 'LOW';
}

// --------------------------------------------------------------------------
// Grounding validation — UNCHANGED. Still discards any recommendation
// citing a finding id, skill name, or health category that wasn't actually
// present in what we sent the AI.
// --------------------------------------------------------------------------
function isGrounded(rec, validLinterFindingsById, validIndustrySkillNames, validHealthCategories) {
  const refs = rec.sourceRefs;

  const linterIdsValid = (refs.linterFindingIds || []).every((id) => validLinterFindingsById.has(id));
  const industrySkillsValid = (refs.industrySkillNames || []).every((name) =>
    validIndustrySkillNames.has(name.toLowerCase())
  );
  const healthCategoriesValid = (refs.healthCategories || []).every((key) => validHealthCategories.has(key));

  if (!linterIdsValid || !industrySkillsValid || !healthCategoriesValid) return false;

  const totalRefs =
    (refs.linterFindingIds || []).length +
    (refs.industrySkillNames || []).length +
    (refs.healthCategories || []).length;

  return totalRefs > 0;
}

function buildAnalysisSummary({ lintReport, health, industry }) {
  return {
    healthScore: health.score,
    industryScore: industry ? industry.score : null,
    criticalIssues: lintReport.summary.critical,
    warnings: lintReport.summary.warning,
    suggestions: lintReport.summary.suggestion,
    industryGaps: industry ? industry.summary.missing + industry.summary.partial : null
  };
}

// --------------------------------------------------------------------------
// Orchestration
// --------------------------------------------------------------------------
async function generateRecommendations(curriculumId, roleSlug) {
  const analysis = await gatherAnalysis(curriculumId, roleSlug);
  const { curriculum, lintReport, health, industry } = analysis;
  const payload = buildGroundingPayload(analysis);

  const baseResponse = {
    curriculum: { id: curriculum._id.toString(), name: curriculum.name },
    role: industry ? industry.role : null,
    analysis: buildAnalysisSummary(analysis),
    industryRoleNote: !roleSlug
      ? 'Industry role is required for industry-aware recommendations. Showing structural and health-based recommendations only.'
      : null
  };

  const hasNoEvidence =
    lintReport.summary.total === 0 &&
    health.score === 100 &&
    (!industry || industry.summary.missing + industry.summary.partial === 0);

  if (hasNoEvidence) {
    return {
      ...baseResponse,
      summary: 'Your curriculum is currently healthy and well aligned. No major AI recommendations are necessary.',
      recommendations: []
    };
  }

  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(payload);

  // Temporary diagnostic log — safe to remove once TPM headroom is
  // confirmed in production. Never logs the API key.
  const estimatedPromptTokens = estimateTokenCount(systemPrompt) + estimateTokenCount(userPrompt);
  console.log('[Groq Request] estimated input/context size (approx tokens):', estimatedPromptTokens);
  console.log('[Groq Request] max_tokens requested:', RECOMMENDATION_MAX_TOKENS);
  console.log('[Groq Request] estimated total (input + max_tokens):', estimatedPromptTokens + RECOMMENDATION_MAX_TOKENS);
  console.log('[Groq Request] findings sent:', payload.linter.findings.length, '/ industry gaps sent:', payload.industry ? payload.industry.gaps.length : 0);

  let aiResult;
  try {
    const rawContent = await groqService.createChatCompletion({
      systemPrompt,
      userPrompt,
      maxTokens: RECOMMENDATION_MAX_TOKENS
    });
    aiResult = parseAIResponse(rawContent);
  } catch (err) {
    const error = new Error('AI recommendations are temporarily unavailable.');
    error.statusCode = err.statusCode && err.statusCode !== 500 ? err.statusCode : 502;
    throw error;
  }

  const validLinterFindingsById = new Map(payload.linter.findings.map((f) => [f.id, f]));
  const validIndustrySkillNames = new Set(
    industry ? [...industry.topGaps, ...industry.topStrengths].map((s) => s.skill.toLowerCase()) : []
  );
  const industryGapsBySkill = new Map(industry ? industry.topGaps.map((g) => [g.skill.toLowerCase(), g]) : []);
  const validHealthCategories = new Set(HEALTH_CATEGORY_KEYS);

  const groundedRecommendations = aiResult.recommendations.filter((rec) =>
    isGrounded(rec, validLinterFindingsById, validIndustrySkillNames, validHealthCategories)
  );

  const finalRecommendations = groundedRecommendations
    .map((rec, index) => {
      const derivedPriority = deriveDeterministicPriority(rec, payload, validLinterFindingsById, industryGapsBySkill);
      const aiRank = PRIORITY_RANK[rec.priority] || 1;
      const derivedRank = PRIORITY_RANK[derivedPriority] || 1;
      const finalPriority = derivedRank >= aiRank ? derivedPriority : rec.priority;

      return {
        id: `rec-${index + 1}`,
        title: rec.title,
        priority: finalPriority,
        category: rec.category,
        problem: rec.problem,
        evidence: rec.evidence,
        recommendation: rec.recommendation,
        implementation: rec.implementation,
        expectedImpact: rec.expectedImpact,
        sourceRefs: rec.sourceRefs
      };
    })
    .sort((a, b) => (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0))
    .slice(0, MAX_RECOMMENDATIONS);

  return {
    ...baseResponse,
    summary: aiResult.summary,
    recommendations: finalRecommendations
  };
}

module.exports = {
  generateRecommendations,
  buildFindingId,
  buildGroundingPayload,
  buildSystemPrompt,
  buildUserPrompt,
  deriveDeterministicPriority,
  isGrounded
};
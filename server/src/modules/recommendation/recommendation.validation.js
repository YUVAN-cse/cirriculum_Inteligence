const { z } = require('zod');

const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];

const sourceRefsSchema = z
  .object({
    linterFindingIds: z.array(z.string()).default([]),
    industrySkillNames: z.array(z.string()).default([]),
    healthCategories: z.array(z.string()).default([])
  })
  .default({ linterFindingIds: [], industrySkillNames: [], healthCategories: [] });

const recommendationSchema = z.object({
  title: z.string().min(1),
  priority: z.enum(PRIORITIES),
  category: z.string().min(1),
  problem: z.string().min(1),
  evidence: z.array(z.string().min(1)).min(1),
  recommendation: z.string().min(1),
  implementation: z.array(z.string().min(1)).min(1),
  expectedImpact: z.string().min(1),
  sourceRefs: sourceRefsSchema
});

// Capped generously here (8) — the hard "maximum 5" business rule is
// enforced after grounding validation, in recommendation.service.js, since
// some AI-returned recommendations may still be discarded for lacking
// valid evidence references.
const aiResponseSchema = z.object({
  summary: z.string().min(1),
  recommendations: z.array(recommendationSchema).max(8)
});

module.exports = { aiResponseSchema, PRIORITIES };
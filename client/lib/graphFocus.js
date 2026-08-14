// Maps a linter finding's entityType to the node-id prefix used by the
// Milestone 3 Graph page, so "View in Graph" can highlight the exact nodes
// involved without creating any second graph implementation.
const NODE_PREFIX_BY_ENTITY_TYPE = {
  curriculum: 'curriculum',
  semester: 'semester',
  course: 'course',
  skill: 'skill',
  module: 'module',
  topic: 'topic',
  learningOutcome: 'outcome',
  assessment: 'assessment'
};

export function buildGraphFocusIds(finding) {
  const prefix = NODE_PREFIX_BY_ENTITY_TYPE[finding.entityType];
  if (!prefix) return [];
  const ids = [finding.entityId, ...(finding.relatedEntityIds || [])].filter(Boolean);
  return ids.map((id) => `${prefix}-${id}`);
}
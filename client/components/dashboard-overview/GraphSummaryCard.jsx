import DashboardSectionCard from './DashboardSectionCard';

export default function GraphSummaryCard({ curriculumId, graphStats, hasRelationships, loading, error, onRetry }) {
  return (
    <DashboardSectionCard
      title="Knowledge Graph"
      loading={loading}
      error={error}
      onRetry={onRetry}
      actionHref={`/curricula/${curriculumId}/graph`}
      actionLabel="Explore Graph"
    >
      {graphStats && !hasRelationships && (
        <p className="text-sm text-slate-400">No relationships have been defined yet.</p>
      )}
      {graphStats && hasRelationships && (
        <ul className="space-y-1 text-sm text-slate-600">
          <li>Courses: {graphStats.courses}</li>
          <li>Skills: {graphStats.skills}</li>
          <li>Modules: {graphStats.modules}</li>
          <li>Learning Outcomes: {graphStats.learningOutcomes}</li>
          <li>Relationships: {graphStats.relationships}</li>
        </ul>
      )}
    </DashboardSectionCard>
  );
}
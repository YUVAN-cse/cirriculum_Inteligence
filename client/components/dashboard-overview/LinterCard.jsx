import DashboardSectionCard from './DashboardSectionCard';
import LinterSummaryBar from '@/components/linter/LinterSummaryBar';

export default function LinterCard({ curriculumId, linter, loading, error, onRetry }) {
  const isHealthy = linter && linter.summary.total === 0;
  const hasCritical = linter && linter.summary.critical > 0;

  return (
    <DashboardSectionCard
      title="Linter Summary"
      loading={loading}
      error={error}
      onRetry={onRetry}
      actionHref={`/curricula/${curriculumId}/linter`}
      actionLabel="View All Findings"
      highlight={hasCritical}
    >
      {linter && (
        <div className="space-y-3">
          <LinterSummaryBar summary={linter.summary} />
          {isHealthy && <p className="text-center text-sm text-green-700">Curriculum looks healthy</p>}
        </div>
      )}
    </DashboardSectionCard>
  );
}
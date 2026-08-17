import DashboardSectionCard from './DashboardSectionCard';
import HealthScoreGauge from '@/components/health/HealthScoreGauge';
import CategoryBreakdown from '@/components/health/CategoryBreakdown';

export default function HealthCard({ curriculumId, health, loading, error, onRetry }) {
  return (
    <DashboardSectionCard
      title="Curriculum Health"
      loading={loading}
      error={error}
      onRetry={onRetry}
      actionHref={`/curricula/${curriculumId}/health`}
      actionLabel="View Health Details"
      highlight={!loading && !error && health && health.status === 'CRITICAL'}
    >
      {health && (
        <div className="space-y-4">
          <div className="flex justify-center">
            <HealthScoreGauge score={health.score} status={health.status} />
          </div>
          <CategoryBreakdown breakdown={health.breakdown} />
        </div>
      )}
    </DashboardSectionCard>
  );
}
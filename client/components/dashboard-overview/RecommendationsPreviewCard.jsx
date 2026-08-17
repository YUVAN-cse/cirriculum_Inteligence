import DashboardSectionCard from './DashboardSectionCard';
import { Badge } from '@/components/ui/badge';

const PRIORITY_BADGE_VARIANT = { HIGH: 'destructive', MEDIUM: 'default', LOW: 'secondary' };

export default function RecommendationsPreviewCard({ curriculumId, data, loading, error, onRetry }) {
  const recommendations = data ? data.recommendations : [];

  return (
    <DashboardSectionCard
      title="AI Recommendations"
      loading={loading}
      error={error}
      onRetry={onRetry}
      actionHref={`/curricula/${curriculumId}/recommendations`}
      actionLabel="View All Recommendations"
    >
      {data && (
        <div className="space-y-2">
          <p className="text-sm text-slate-500">
            {recommendations.length} recommendation{recommendations.length === 1 ? '' : 's'}
          </p>
          {recommendations.length === 0 ? (
            <p className="text-sm text-slate-600">{data.summary}</p>
          ) : (
            recommendations.slice(0, 3).map((rec) => (
              <div key={rec.id} className="rounded-md border border-slate-100 p-2">
                <div className="flex items-center gap-2">
                  <Badge variant={PRIORITY_BADGE_VARIANT[rec.priority] || 'outline'}>{rec.priority}</Badge>
                  <span className="text-sm font-medium text-slate-800">{rec.title}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </DashboardSectionCard>
  );
}
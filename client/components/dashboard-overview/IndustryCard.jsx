import DashboardSectionCard from './DashboardSectionCard';
import RoleSelector from '@/components/industry/RoleSelector';
import CoverageSummary from '@/components/industry/CoverageSummary';

export default function IndustryCard({
  curriculumId,
  roles,
  selectedRoleSlug,
  onRoleChange,
  industry,
  loading,
  error,
  onRetry
}) {
  return (
    <DashboardSectionCard
      title="Industry Alignment"
      loading={loading}
      error={error}
      onRetry={onRetry}
      actionHref={
        selectedRoleSlug
          ? `/curricula/${curriculumId}/industry?role=${selectedRoleSlug}`
          : `/curricula/${curriculumId}/industry`
      }
      actionLabel="View Industry Analysis"
    >
      <div className="space-y-3">
        <RoleSelector roles={roles} selectedSlug={selectedRoleSlug} onChange={onRoleChange} />

        {industry && industry.insufficientData && (
          <p className="text-sm text-amber-700">Not enough curriculum skill data to calculate industry alignment.</p>
        )}

        {industry && !industry.insufficientData && (
          <>
            <p className="text-center text-2xl font-semibold text-slate-900">
              {industry.score} <span className="text-sm font-normal text-slate-400">/ 100</span>
            </p>
            <CoverageSummary summary={industry.summary} />
            {industry.topGaps.length > 0 && (
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Top Gaps</p>
                <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
                  {industry.topGaps.slice(0, 3).map((g, idx) => (
                    <li key={idx}>{g.skill}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardSectionCard>
  );
}
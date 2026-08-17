import DashboardSectionCard from './DashboardSectionCard';

export default function CurriculumOverviewCard({ curriculum, graphStats, loading, error, onRetry }) {
  return (
    <DashboardSectionCard title="Curriculum Overview" loading={loading} error={error} onRetry={onRetry}>
      {curriculum && graphStats && (
        <ul className="grid grid-cols-2 gap-2 text-sm text-slate-600">
          <li>Version: {curriculum.activeVersion ? curriculum.activeVersion.label : '—'}</li>
          <li>Semesters: {graphStats.semesters}</li>
          <li>Courses: {graphStats.courses}</li>
          <li>Modules: {graphStats.modules}</li>
          <li>Skills: {graphStats.skills}</li>
          <li>Learning Outcomes: {graphStats.learningOutcomes}</li>
          <li>Assessments: {graphStats.assessments}</li>
        </ul>
      )}
    </DashboardSectionCard>
  );
}
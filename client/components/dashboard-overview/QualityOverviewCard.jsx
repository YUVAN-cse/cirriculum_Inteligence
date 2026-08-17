export default function QualityOverviewCard({ health, linter, industry, recommendationsCount }) {
  const items = [
    { label: 'Health', value: health ? health.score : '—' },
    { label: 'Industry Alignment', value: industry && !industry.insufficientData ? industry.score : '—' },
    { label: 'Critical Issues', value: linter ? linter.summary.critical : '—' },
    { label: 'Warnings', value: linter ? linter.summary.warning : '—' },
    { label: 'Suggestions', value: linter ? linter.summary.suggestion : '—' },
    {
      label: 'Industry Gaps',
      value: industry && !industry.insufficientData ? industry.summary.missing + industry.summary.partial : '—'
    },
    { label: 'AI Recommendations', value: recommendationsCount !== null ? recommendationsCount : '—' }
  ];

  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <h2 className="mb-3 text-sm font-semibold text-slate-700">Curriculum Quality</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="rounded-md bg-slate-50 p-3 text-center">
            <p className="text-lg font-semibold text-slate-900">{item.value}</p>
            <p className="text-xs text-slate-500">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
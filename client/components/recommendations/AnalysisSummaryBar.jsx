export default function AnalysisSummaryBar({ analysis }) {
  const items = [
    { label: 'Health', value: analysis.healthScore, className: 'text-slate-900' },
    { label: 'Industry', value: analysis.industryScore ?? '—', className: 'text-slate-900' },
    { label: 'Critical', value: analysis.criticalIssues, className: 'text-red-600' },
    { label: 'Gaps', value: analysis.industryGaps ?? '—', className: 'text-amber-600' }
  ];

  return (
    <div className="grid grid-cols-4 gap-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border border-slate-200 p-3 text-center">
          <p className={`text-2xl font-semibold ${item.className}`}>{item.value}</p>
          <p className="text-xs uppercase tracking-wide text-slate-500">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
function DeltaBadge({ delta }) {
  if (delta > 0) return <span className="text-xs font-semibold text-green-600">↑ +{delta}</span>;
  if (delta < 0) return <span className="text-xs font-semibold text-red-600">↓ {delta}</span>;
  return <span className="text-xs font-semibold text-slate-400">— 0</span>;
}

function ScoreColumn({ label, before, after, delta }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3 text-center">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <div className="mt-1 flex items-center justify-center gap-2">
        <span className="text-lg font-semibold text-slate-400">{before}</span>
        <span className="text-slate-300">→</span>
        <span className="text-lg font-semibold text-slate-900">{after}</span>
      </div>
      <DeltaBadge delta={delta} />
    </div>
  );
}

export default function BeforeAfterScore({ changes }) {
  const items = [
    { label: 'Health', ...changes.healthScore },
    ...(changes.industryScore ? [{ label: 'Industry', ...changes.industryScore }] : []),
    { label: 'Critical', ...changes.criticalIssues },
    { label: 'Warnings', ...changes.warnings },
    { label: 'Suggestions', ...changes.suggestions }
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
      {items.map((item) => (
        <ScoreColumn key={item.label} label={item.label} before={item.before} after={item.after} delta={item.delta} />
      ))}
    </div>
  );
}
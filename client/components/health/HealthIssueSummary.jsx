export default function HealthIssueSummary({ issues }) {
  const items = [
    { label: 'Critical', value: issues.critical, className: 'text-red-600' },
    { label: 'Warnings', value: issues.warning, className: 'text-amber-600' },
    { label: 'Suggestions', value: issues.suggestion, className: 'text-blue-600' }
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border border-slate-200 p-3 text-center">
          <p className={`text-2xl font-semibold ${item.className}`}>{item.value}</p>
          <p className="text-xs uppercase tracking-wide text-slate-500">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
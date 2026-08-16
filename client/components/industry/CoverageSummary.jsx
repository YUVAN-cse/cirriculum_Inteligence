export default function CoverageSummary({ summary }) {
  const items = [
    { label: 'Required Skills', value: summary.required, className: 'text-slate-900' },
    { label: 'Covered', value: summary.covered, className: 'text-green-600' },
    { label: 'Partial', value: summary.partial, className: 'text-amber-600' },
    { label: 'Missing', value: summary.missing, className: 'text-red-600' }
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
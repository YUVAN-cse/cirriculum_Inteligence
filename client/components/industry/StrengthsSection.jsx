export default function StrengthsSection({ strengths }) {
  if (strengths.length === 0) {
    return <p className="text-sm text-slate-400">No covered skills yet for this role.</p>;
  }

  return (
    <ol className="space-y-1">
      {strengths.map((s, idx) => (
        <li key={`${s.skill}-${idx}`} className="flex items-center justify-between rounded-md border border-slate-100 p-2 text-sm">
          <span className="text-slate-800">
            {idx + 1}. {s.skill}
          </span>
          <span className="text-xs text-slate-400">Weight {s.weight}</span>
        </li>
      ))}
    </ol>
  );
}
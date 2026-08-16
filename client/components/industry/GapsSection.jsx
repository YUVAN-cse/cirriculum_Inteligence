import { Badge } from '@/components/ui/badge';

const IMPORTANCE_LABELS = { core: 'Core', important: 'Important', supporting: 'Supporting' };

export default function GapsSection({ gaps }) {
  if (gaps.length === 0) {
    return <p className="text-sm text-slate-400">No skill gaps for this role — every required skill is covered.</p>;
  }

  return (
    <ul className="space-y-2">
      {gaps.map((g, idx) => (
        <li key={`${g.skill}-${idx}`} className="rounded-md border border-slate-100 p-3">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-800">{g.skill}</span>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{IMPORTANCE_LABELS[g.importance] || g.importance}</Badge>
              <span className="text-xs text-slate-400">Weight {g.weight}</span>
            </div>
          </div>
          <p className="mt-1 text-xs text-slate-500">{g.reason}</p>
        </li>
      ))}
    </ul>
  );
}
import { Badge } from '@/components/ui/badge';

const STATUS_DISPLAY = {
  covered: { icon: '✓', label: 'Covered', className: 'text-green-700 bg-green-50' },
  partial: { icon: '◐', label: 'Partial', className: 'text-amber-700 bg-amber-50' },
  missing: { icon: '✕', label: 'Missing', className: 'text-red-700 bg-red-50' }
};

const IMPORTANCE_LABELS = { core: 'Core', important: 'Important', supporting: 'Supporting' };

export default function SkillCoverageTable({ coverage }) {
  if (coverage.length === 0) {
    return <p className="text-sm text-slate-400">No required skills to display for this role.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2">Skill</th>
            <th className="px-3 py-2">Importance</th>
            <th className="px-3 py-2">Weight</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Matched Curriculum Skill</th>
          </tr>
        </thead>
        <tbody>
          {coverage.map((c, idx) => {
            const display = STATUS_DISPLAY[c.status] || STATUS_DISPLAY.missing;
            return (
              <tr key={`${c.skill}-${idx}`} className="border-t border-slate-100">
                <td className="px-3 py-2 font-medium text-slate-800">{c.skill}</td>
                <td className="px-3 py-2">
                  <Badge variant="outline">{IMPORTANCE_LABELS[c.importance] || c.importance}</Badge>
                </td>
                <td className="px-3 py-2 text-slate-500">{c.weight}</td>
                <td className="px-3 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${display.className}`}>
                    {display.icon} {display.label}
                  </span>
                </td>
                <td className="px-3 py-2 text-slate-500">
                  {c.matchedCurriculumSkills.length > 0 ? c.matchedCurriculumSkills.join(', ') : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
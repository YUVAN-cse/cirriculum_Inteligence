const CATEGORY_LABELS = {
  prerequisite: 'Prerequisite Health',
  learningOutcome: 'Learning Outcome Health',
  assessment: 'Assessment Alignment',
  skill: 'Skill Coverage',
  structure: 'Curriculum Structure',
  workload: 'Workload Balance'
};

const CATEGORY_ORDER = ['prerequisite', 'learningOutcome', 'assessment', 'skill', 'structure', 'workload'];

function barColor(value) {
  if (value >= 90) return '#16a34a';
  if (value >= 75) return '#22c55e';
  if (value >= 60) return '#eab308';
  if (value >= 40) return '#f97316';
  return '#dc2626';
}

export default function CategoryBreakdown({ breakdown }) {
  return (
    <div className="space-y-3">
      {CATEGORY_ORDER.map((key) => {
        const value = breakdown[key] ?? 0;
        return (
          <div key={key}>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700">{CATEGORY_LABELS[key]}</span>
              <span className="text-slate-500">{value} / 100</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full transition-all"
                style={{ width: `${value}%`, backgroundColor: barColor(value) }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
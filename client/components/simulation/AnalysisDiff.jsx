const HEALTH_CATEGORY_LABELS = {
  prerequisite: 'Prerequisites',
  learningOutcome: 'Learning Outcomes',
  assessment: 'Assessment',
  skill: 'Skills',
  structure: 'Structure',
  workload: 'Workload'
};

function DeltaText({ before, after, delta }) {
  const color = delta > 0 ? 'text-green-600' : delta < 0 ? 'text-red-600' : 'text-slate-400';
  const sign = delta > 0 ? '+' : '';
  return (
    <span>
      {before} → {after} <span className={`font-medium ${color}`}>({sign}{delta})</span>
    </span>
  );
}

export default function AnalysisDiff({ changes, afterIndustry }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Linter Impact</h3>
        <ul className="space-y-1 text-sm text-slate-600">
          <li>Critical: <DeltaText {...changes.criticalIssues} /></li>
          <li>Warnings: <DeltaText {...changes.warnings} /></li>
          <li>Suggestions: <DeltaText {...changes.suggestions} /></li>
        </ul>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Health Impact</h3>
        <ul className="space-y-1 text-sm text-slate-600">
          {Object.entries(changes.healthCategories).map(([key, val]) => (
            <li key={key}>
              {HEALTH_CATEGORY_LABELS[key] || key}: <DeltaText {...val} />
            </li>
          ))}
        </ul>
      </div>

      {changes.industryScore && afterIndustry && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Industry Impact — {afterIndustry.role.name}</h3>
          <p className="text-sm text-slate-600">
            Score: <DeltaText {...changes.industryScore} />
          </p>
          {afterIndustry.topGaps.length > 0 && (
            <div className="mt-2">
              <p className="text-xs font-medium text-slate-500">Remaining gaps</p>
              <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
                {afterIndustry.topGaps.slice(0, 5).map((g, idx) => (
                  <li key={idx}>{g.skill}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
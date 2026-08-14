export default function HealthExplanation({ score, issues, impact, explanation }) {
  const bullets = [];

  if (issues.critical > 0) {
    bullets.push(
      `${issues.critical} critical issue${issues.critical === 1 ? '' : 's'} caused a ${Math.abs(
        impact.critical
      )}-point penalty.`
    );
  }
  if (issues.warning > 0) {
    bullets.push(
      `${issues.warning} warning${issues.warning === 1 ? '' : 's'} caused a ${Math.abs(
        impact.warning
      )}-point penalty.`
    );
  }
  if (issues.suggestion > 0) {
    bullets.push(
      `${issues.suggestion} suggestion${issues.suggestion === 1 ? '' : 's'} caused a ${Math.abs(
        impact.suggestion
      )}-point penalty.`
    );
  }

  explanation.forEach((line) => {
    if (!bullets.includes(line)) bullets.push(line);
  });

  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <p className="mb-2 text-sm font-semibold text-slate-900">Why is this curriculum at {score}?</p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
        {bullets.map((line, idx) => (
          <li key={idx}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
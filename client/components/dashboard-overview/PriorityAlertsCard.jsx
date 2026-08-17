export default function PriorityAlertsCard({ alerts, loading }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <h2 className="mb-3 text-sm font-semibold text-slate-700">Needs Attention</h2>
      {loading && <p className="text-sm text-slate-400">Loading…</p>}
      {!loading && alerts.length === 0 && (
        <p className="text-sm text-green-700">Your curriculum currently has no major issues.</p>
      )}
      {!loading && alerts.length > 0 && (
        <ul className="space-y-1.5 text-sm text-slate-700">
          {alerts.map((alert, idx) => (
            <li key={idx}>
              {alert.emoji} {alert.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
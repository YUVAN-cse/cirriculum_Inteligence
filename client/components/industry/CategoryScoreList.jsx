function barColor(value) {
  if (value >= 90) return '#16a34a';
  if (value >= 75) return '#22c55e';
  if (value >= 60) return '#eab308';
  if (value >= 40) return '#f97316';
  return '#dc2626';
}

export default function CategoryScoreList({ categories }) {
  if (categories.length === 0) {
    return <p className="text-sm text-slate-400">No categories to display.</p>;
  }

  return (
    <div className="space-y-3">
      {categories.map((cat) => (
        <div key={cat.category}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">{cat.category}</span>
            <span className="text-slate-500">{cat.score} / 100</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full transition-all"
              style={{ width: `${cat.score}%`, backgroundColor: barColor(cat.score) }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
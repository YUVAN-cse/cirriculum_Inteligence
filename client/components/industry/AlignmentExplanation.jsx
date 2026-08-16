export default function AlignmentExplanation({ explanation }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <p className="text-sm font-semibold text-slate-900">Why this score?</p>
      <p className="mt-2 text-sm text-slate-600">{explanation}</p>
    </div>
  );
}
'use client';

const STATUS_COLORS = {
  EXCELLENT: '#16a34a',
  GOOD: '#22c55e',
  FAIR: '#eab308',
  NEEDS_ATTENTION: '#f97316',
  CRITICAL: '#dc2626'
};

const STATUS_LABELS = {
  EXCELLENT: 'Excellent',
  GOOD: 'Good',
  FAIR: 'Fair',
  NEEDS_ATTENTION: 'Needs Attention',
  CRITICAL: 'Critical'
};

export default function AlignmentScoreGauge({ score, status }) {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, score));
  const offset = circumference - (clampedScore / 100) * circumference;
  const color = STATUS_COLORS[status] || '#64748b';

  return (
    <div className="flex flex-col items-center">
      <svg width="180" height="180" viewBox="0 0 180 180">
        <circle cx="90" cy="90" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="14" />
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 90 90)"
          style={{ transition: 'stroke-dashoffset 0.4s ease' }}
        />
        <text x="90" y="86" textAnchor="middle" fontSize="36" fontWeight="600" className="fill-slate-900">
          {score}
        </text>
        <text x="90" y="108" textAnchor="middle" fontSize="12" className="fill-slate-400">
          / 100
        </text>
      </svg>
      <span
        className="mt-1 rounded-full px-3 py-1 text-sm font-semibold"
        style={{ backgroundColor: `${color}20`, color }}
      >
        {STATUS_LABELS[status] || status}
      </span>
    </div>
  );
}
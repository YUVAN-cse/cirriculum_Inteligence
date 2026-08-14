'use client';

import BaseNode from './BaseNode';

const VARIANTS = {
  module: { border: 'border-purple-400', bg: 'bg-purple-50', text: 'text-purple-900' },
  topic: { border: 'border-slate-300', bg: 'bg-slate-50', text: 'text-slate-800' },
  learningOutcome: { border: 'border-amber-400', bg: 'bg-amber-50', text: 'text-amber-900' },
  assessment: { border: 'border-red-400', bg: 'bg-red-50', text: 'text-red-900' },
  semester: { border: 'border-slate-400', bg: 'bg-slate-100', text: 'text-slate-900' },
  curriculum: { border: 'border-slate-900', bg: 'bg-slate-900', text: 'text-white' }
};

export default function GenericNode({ type, data, selected }) {
  const v = VARIANTS[type] || VARIANTS.topic;
  return (
    <BaseNode className={`${v.border} ${v.bg}`} dimmed={data.dimmed} highlighted={data.highlighted} selected={selected}>
      <p className={`text-[10px] font-medium uppercase tracking-wide ${v.text} opacity-70`}>{type}</p>
      <p className={`text-sm font-medium ${v.text} line-clamp-2`}>{data.label}</p>
      {data.assessmentType && (
        <p className={`text-xs ${v.text} opacity-70`}>
          {data.assessmentType} · {data.weightPercent}%
        </p>
      )}
      {data.bloomLevel && <p className={`text-xs ${v.text} opacity-70`}>{data.bloomLevel}</p>}
    </BaseNode>
  );
}
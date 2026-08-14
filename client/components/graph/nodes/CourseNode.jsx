'use client';

import BaseNode from './BaseNode';

export default function CourseNode({ data, selected }) {
  return (
    <BaseNode className="border-blue-400" dimmed={data.dimmed} highlighted={data.highlighted} selected={selected}>
      <p className="text-[10px] font-mono uppercase tracking-wide text-blue-600">{data.code}</p>
      <p className="text-sm font-semibold text-slate-900 line-clamp-2">{data.label}</p>
      <p className="text-xs text-slate-500">{data.credits} credits</p>
    </BaseNode>
  );
}
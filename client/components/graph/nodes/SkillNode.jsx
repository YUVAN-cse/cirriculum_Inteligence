'use client';

import BaseNode from './BaseNode';

export default function SkillNode({ data, selected }) {
  return (
    <BaseNode
      className="border-green-400 bg-green-50"
      dimmed={data.dimmed}
      highlighted={data.highlighted}
      selected={selected}
    >
      <p className="text-sm font-semibold text-green-900 line-clamp-2">{data.label}</p>
      <p className="text-xs text-green-700">{data.category}</p>
    </BaseNode>
  );
}
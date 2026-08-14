'use client';

import { Handle, Position } from 'reactflow';

export default function BaseNode({ children, className = '', dimmed, highlighted, selected }) {
  return (
    <div
      className={`rounded-lg border-2 bg-white px-3 py-2 shadow-sm transition-all duration-150 ${className} ${
        highlighted ? 'ring-2 ring-offset-1 ring-amber-400' : ''
      } ${selected ? 'ring-2 ring-offset-1 ring-slate-900' : ''} ${dimmed ? 'opacity-20' : 'opacity-100'}`}
      style={{ minWidth: 170 }}
    >
      <Handle type="target" position={Position.Left} className="h-2 w-2 bg-slate-400" />
      {children}
      <Handle type="source" position={Position.Right} className="h-2 w-2 bg-slate-400" />
    </div>
  );
}
'use client';

import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

export default function GraphSearch({ value, onChange }) {
  return (
    <div className="relative w-64">
      <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search nodes…"
        className="h-8 pl-7"
      />
    </div>
  );
}
'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const SEVERITIES = ['All', 'CRITICAL', 'WARNING', 'SUGGESTION'];
const CATEGORIES = [
  { value: 'All', label: 'All' },
  { value: 'PREREQUISITE', label: 'Prerequisites' },
  { value: 'LEARNING_OUTCOME', label: 'Learning Outcomes' },
  { value: 'ASSESSMENT', label: 'Assessments' },
  { value: 'SKILL', label: 'Skills' },
  { value: 'STRUCTURE', label: 'Structure' },
  { value: 'WORKLOAD', label: 'Workload' }
];

export default function LinterFilters({ severity, category, onSeverityChange, onCategoryChange }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-slate-500">Severity</span>
        <Select value={severity} onValueChange={onSeverityChange}>
          <SelectTrigger className="h-8 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SEVERITIES.map((s) => (
              <SelectItem key={s} value={s}>
                {s === 'All' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-slate-500">Category</span>
        <Select value={category} onValueChange={onCategoryChange}>
          <SelectTrigger className="h-8 w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
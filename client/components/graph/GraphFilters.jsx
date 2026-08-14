'use client';

import { Button } from '@/components/ui/button';

const FILTERS = [
  { key: 'course', label: 'Courses' },
  { key: 'skill', label: 'Skills' },
  { key: 'prerequisites', label: 'Prerequisites' },
  { key: 'module', label: 'Modules' },
  { key: 'topic', label: 'Topics' },
  { key: 'learningOutcome', label: 'Learning Outcomes' },
  { key: 'assessment', label: 'Assessments' }
];

export default function GraphFilters({ visibleTypes, showPrerequisites, onToggleType, onTogglePrereq, onShowAll }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2">
      <Button size="sm" variant="outline" onClick={onShowAll}>
        All
      </Button>
      {FILTERS.map((f) => {
        const active = f.key === 'prerequisites' ? showPrerequisites : visibleTypes.has(f.key);
        return (
          <Button
            key={f.key}
            size="sm"
            variant={active ? 'default' : 'outline'}
            onClick={() => (f.key === 'prerequisites' ? onTogglePrereq() : onToggleType(f.key))}
          >
            {f.label}
          </Button>
        );
      })}
    </div>
  );
}
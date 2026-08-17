'use client';

import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';

const OPERATION_LABELS = {
  ADD_COURSE: 'Add Course',
  REMOVE_COURSE: 'Remove Course',
  MOVE_COURSE: 'Move Course',
  ADD_PREREQUISITE: 'Add Prerequisite',
  REMOVE_PREREQUISITE: 'Remove Prerequisite',
  ADD_SKILL: 'Add Skill',
  REMOVE_SKILL: 'Remove Skill',
  MODIFY_CREDITS: 'Modify Credits'
};

export default function OperationCard({ index, operation, onRemove }) {
  const { type, display } = operation;

  return (
    <div className="flex items-start justify-between rounded-lg border border-slate-200 p-3">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
          {index + 1}. {OPERATION_LABELS[type] || type}
        </p>
        <div className="mt-1 space-y-0.5 text-sm text-slate-700">
          {display.map((line, idx) => (
            <p key={idx}>
              <span className="text-slate-400">{line.label}: </span>
              {line.value}
            </p>
          ))}
        </div>
      </div>
      <Button size="icon" variant="ghost" className="text-slate-400 hover:text-red-600" onClick={() => onRemove(index)}>
        <Trash2 size={14} />
      </Button>
    </div>
  );
}
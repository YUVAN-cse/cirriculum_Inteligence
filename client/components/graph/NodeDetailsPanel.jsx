'use client';

import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

const TYPE_LABELS = {
  course: 'Course',
  skill: 'Skill',
  module: 'Module',
  topic: 'Topic',
  learningOutcome: 'Learning Outcome',
  assessment: 'Assessment',
  semester: 'Semester',
  curriculum: 'Curriculum'
};

export default function NodeDetailsPanel({ node, onClose }) {
  if (!node) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-center text-sm text-slate-400">
        Click a node to see its details here.
      </div>
    );
  }

  const { type, data } = node;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 p-3">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
          {TYPE_LABELS[type] || type}
        </span>
        <Button size="icon" variant="ghost" onClick={onClose}>
          <X size={14} />
        </Button>
      </div>
      <div className="space-y-2 p-4 text-sm">
        <p className="text-base font-semibold text-slate-900">{data.label}</p>
        {data.code && <p className="text-slate-500">Code: {data.code}</p>}
        {data.credits !== undefined && <p className="text-slate-500">Credits: {data.credits}</p>}
        {data.category && <p className="text-slate-500">Category: {data.category}</p>}
        {data.assessmentType && <p className="text-slate-500">Type: {data.assessmentType}</p>}
        {data.weightPercent !== undefined && <p className="text-slate-500">Weight: {data.weightPercent}%</p>}
        {data.bloomLevel && <p className="text-slate-500">Bloom Level: {data.bloomLevel}</p>}
        {data.programType && <p className="text-slate-500">Program: {data.programType}</p>}
        {data.durationYears !== undefined && <p className="text-slate-500">Duration: {data.durationYears} years</p>}
      </div>
    </div>
  );
}
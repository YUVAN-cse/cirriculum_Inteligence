'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2, Plus } from 'lucide-react';
import InlineEditText from './InlineEditText';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import { createLearningOutcome, updateLearningOutcome, deleteLearningOutcome } from '@/lib/api/learningOutcomes';

export default function LearningOutcomesSection({ course, onChanged }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  async function handleAdd() {
    if (!draft.trim()) return;
    try {
      await createLearningOutcome(course._id, { description: draft.trim() });
      setDraft('');
      setAdding(false);
      await onChanged();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to add learning outcome');
    }
  }

  async function handleEdit(id, description) {
    try {
      await updateLearningOutcome(id, { description });
      await onChanged();
    } catch (err) {
      toast.error('Failed to update learning outcome');
    }
  }

  async function handleDelete(id) {
    try {
      await deleteLearningOutcome(id);
      await onChanged();
    } catch (err) {
      toast.error('Failed to delete learning outcome');
    }
  }

  return (
    <div className="space-y-2">
      {course.learningOutcomes.length === 0 && !adding && (
        <p className="text-sm text-slate-400">No learning outcomes yet.</p>
      )}
      <ul className="space-y-2">
        {course.learningOutcomes.map((lo) => (
          <li key={lo._id} className="flex items-center justify-between gap-2 rounded-md border border-slate-100 p-2">
            <InlineEditText
              value={lo.description}
              onSave={(val) => handleEdit(lo._id, val)}
              className="flex-1"
              textClassName="text-sm text-slate-700"
            />
            <ConfirmDeleteDialog
              trigger={
                <button className="text-slate-400 hover:text-red-600">
                  <Trash2 size={14} />
                </button>
              }
              title="Delete this learning outcome?"
              onConfirm={() => handleDelete(lo._id)}
            />
          </li>
        ))}
      </ul>

      {adding ? (
        <div className="flex gap-2">
          <Input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="Student can design a normalized schema"
            className="h-8"
          />
          <Button size="sm" onClick={handleAdd}>
            Add
          </Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
          <Plus size={14} className="mr-1" /> Add Learning Outcome
        </Button>
      )}
    </div>
  );
}
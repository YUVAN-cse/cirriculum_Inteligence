'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Trash2, Plus } from 'lucide-react';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import { createPrerequisite, deletePrerequisite } from '@/lib/api/prerequisites';

export default function PrerequisitesSection({ course, allCourses, onChanged }) {
  const [adding, setAdding] = useState(false);
  const [requiredCourseId, setRequiredCourseId] = useState('');
  const [type, setType] = useState('hard');

  const options = allCourses.filter((c) => c._id !== course._id);

  async function handleAdd() {
    if (!requiredCourseId) return;
    try {
      await createPrerequisite(course._id, { requiredCourseId, type });
      setRequiredCourseId('');
      setAdding(false);
      await onChanged();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to add prerequisite');
    }
  }

  async function handleDelete(id) {
    try {
      await deletePrerequisite(id);
      await onChanged();
    } catch (err) {
      toast.error('Failed to remove prerequisite');
    }
  }

  return (
    <div className="space-y-2">
      {course.prerequisites.length === 0 && !adding && (
        <p className="text-sm text-slate-400">No prerequisites yet.</p>
      )}
      <ul className="space-y-2">
        {course.prerequisites.map((p) => (
          <li key={p._id} className="flex items-center justify-between gap-2 rounded-md border border-slate-100 p-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-mono text-xs text-slate-500">{p.requiredCourseId?.code}</span>
              <span>{p.requiredCourseId?.title}</span>
              <Badge variant={p.type === 'hard' ? 'default' : 'secondary'}>{p.type}</Badge>
            </div>
            <ConfirmDeleteDialog
              trigger={
                <button className="text-slate-400 hover:text-red-600">
                  <Trash2 size={14} />
                </button>
              }
              title="Remove this prerequisite?"
              onConfirm={() => handleDelete(p._id)}
            />
          </li>
        ))}
      </ul>

      {adding ? (
        <div className="flex items-center gap-2">
          <Select value={requiredCourseId} onValueChange={setRequiredCourseId}>
            <SelectTrigger className="h-8 flex-1">
              <SelectValue placeholder="Select course" />
            </SelectTrigger>
            <SelectContent>
              {options.map((c) => (
                <SelectItem key={c._id} value={c._id}>
                  {c.code} — {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="h-8 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hard">Hard</SelectItem>
              <SelectItem value="recommended">Recommended</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={handleAdd}>
            Add
          </Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setAdding(true)} disabled={options.length === 0}>
          <Plus size={14} className="mr-1" /> Add Prerequisite
        </Button>
      )}
    </div>
  );
}

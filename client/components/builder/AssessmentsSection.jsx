'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { createAssessment, deleteAssessment } from '@/lib/api/assessments';

const ASSESSMENT_TYPES = ['Exam', 'Quiz', 'Assignment', 'Lab', 'Project'];

export default function AssessmentsSection({ course, onChanged }) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: '', type: 'Exam', weightPercent: 10 });

  async function handleAdd() {
    if (!form.title.trim()) return;
    try {
      await createAssessment(course._id, { ...form, weightPercent: Number(form.weightPercent) || 0 });
      setForm({ title: '', type: 'Exam', weightPercent: 10 });
      setAdding(false);
      await onChanged();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to add assessment');
    }
  }

  async function handleDelete(id) {
    try {
      await deleteAssessment(id);
      await onChanged();
    } catch (err) {
      toast.error('Failed to delete assessment');
    }
  }

  return (
    <div className="space-y-2">
      {course.assessments.length === 0 && !adding && (
        <p className="text-sm text-slate-400">No assessments yet.</p>
      )}
      <ul className="space-y-2">
        {course.assessments.map((a) => (
          <li key={a._id} className="flex items-center justify-between gap-2 rounded-md border border-slate-100 p-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-700">{a.title}</span>
              <Badge variant="outline">{a.type}</Badge>
              <span className="text-xs text-slate-400">{a.weightPercent}%</span>
            </div>
            <ConfirmDeleteDialog
              trigger={
                <button className="text-slate-400 hover:text-red-600">
                  <Trash2 size={14} />
                </button>
              }
              title={`Delete "${a.title}"?`}
              onConfirm={() => handleDelete(a._id)}
            />
          </li>
        ))}
      </ul>

      {adding ? (
        <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2">
          <Input
            autoFocus
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Midterm Exam"
            className="h-8"
          />
          <Select value={form.type} onValueChange={(val) => setForm((f) => ({ ...f, type: val }))}>
            <SelectTrigger className="h-8 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ASSESSMENT_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="number"
            min="0"
            max="100"
            value={form.weightPercent}
            onChange={(e) => setForm((f) => ({ ...f, weightPercent: e.target.value }))}
            className="h-8 w-16"
          />
          <Button size="sm" onClick={handleAdd}>
            Add
          </Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
          <Plus size={14} className="mr-1" /> Add Assessment
        </Button>
      )}
    </div>
  );
}
'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, ChevronUp, ChevronDown, Trash2 } from 'lucide-react';
import InlineEditText from './InlineEditText';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import {
  createSemester,
  updateSemester,
  deleteSemester,
  reorderSemesters
} from '@/lib/api/semesters';

export default function SemesterPanel({
  curriculumId,
  semesters,
  selectedSemesterId,
  onSelectSemester,
  onSemestersChanged
}) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');

  async function handleAdd() {
    if (!newName.trim()) return;
    try {
      const created = await createSemester(curriculumId, { name: newName.trim() });
      toast.success(`Semester "${created.name}" created`);
      setNewName('');
      setAdding(false);
      await onSemestersChanged();
      onSelectSemester(created._id);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to create semester');
    }
  }

  async function handleRename(id, name) {
    try {
      await updateSemester(id, { name });
      toast.success('Semester renamed');
      await onSemestersChanged();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to rename semester');
    }
  }

  async function handleDelete(id) {
    try {
      await deleteSemester(id);
      toast.success('Semester deleted');
      if (selectedSemesterId === id) onSelectSemester(null);
      await onSemestersChanged();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to delete semester');
    }
  }

  async function handleMove(index, direction) {
    const newOrder = [...semesters];
    const swapWith = index + direction;
    if (swapWith < 0 || swapWith >= newOrder.length) return;
    [newOrder[index], newOrder[swapWith]] = [newOrder[swapWith], newOrder[index]];
    try {
      await reorderSemesters(curriculumId, newOrder.map((s) => s._id));
      await onSemestersChanged();
    } catch (err) {
      toast.error('Failed to reorder semesters');
    }
  }

  return (
    <div className="flex h-full flex-col border-r border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-200 p-3">
        <h2 className="text-sm font-semibold text-slate-700">Semesters</h2>
        <Button size="icon" variant="ghost" onClick={() => setAdding((v) => !v)}>
          <Plus size={16} />
        </Button>
      </div>

      {adding && (
        <div className="flex gap-1 border-b border-slate-200 p-2">
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="Semester name"
            className="h-8 flex-1 rounded-md border border-slate-300 px-2 text-sm"
          />
          <Button size="sm" onClick={handleAdd}>
            Add
          </Button>
        </div>
      )}

      <ScrollArea className="flex-1">
        {semesters.length === 0 && (
          <p className="p-4 text-sm text-slate-400">No semesters yet. Add one above.</p>
        )}
        <ul>
          {semesters.map((semester, index) => (
            <li
              key={semester._id}
              className={`flex items-center justify-between gap-1 border-b border-slate-100 px-3 py-2 text-sm ${
                selectedSemesterId === semester._id ? 'bg-slate-100' : 'hover:bg-slate-50'
              }`}
            >
              <button
                className="flex-1 truncate text-left"
                onClick={() => onSelectSemester(semester._id)}
              >
                <InlineEditText
                  value={semester.name}
                  onSave={(val) => handleRename(semester._id, val)}
                  textClassName="font-medium text-slate-800"
                />
                <span className="text-xs text-slate-400">{semester.courses.length} courses</span>
              </button>
              <div className="flex flex-col">
                <button
                  disabled={index === 0}
                  onClick={() => handleMove(index, -1)}
                  className="text-slate-400 hover:text-slate-700 disabled:opacity-30"
                >
                  <ChevronUp size={14} />
                </button>
                <button
                  disabled={index === semesters.length - 1}
                  onClick={() => handleMove(index, 1)}
                  className="text-slate-400 hover:text-slate-700 disabled:opacity-30"
                >
                  <ChevronDown size={14} />
                </button>
              </div>
              <ConfirmDeleteDialog
                trigger={
                  <button className="text-slate-400 hover:text-red-600">
                    <Trash2 size={14} />
                  </button>
                }
                title={`Delete "${semester.name}"?`}
                description="This will also delete every course, module, topic, and assessment inside this semester."
                onConfirm={() => handleDelete(semester._id)}
              />
            </li>
          ))}
        </ul>
      </ScrollArea>
    </div>
  );
}
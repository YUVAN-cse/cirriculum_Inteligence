'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Pencil, Check, X } from 'lucide-react';

export default function InlineEditText({ value, onSave, className = '', textClassName = '' }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);

  function startEdit() {
    setDraft(value);
    setEditing(true);
  }

  async function save() {
    if (!draft.trim() || draft === value) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await onSave(draft.trim());
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        <Input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save();
            if (e.key === 'Escape') setEditing(false);
          }}
          className="h-8"
        />
        <button onClick={save} disabled={saving} className="text-green-600 hover:text-green-700">
          <Check size={16} />
        </button>
        <button onClick={() => setEditing(false)} className="text-slate-400 hover:text-slate-600">
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className={`group flex items-center gap-2 ${className}`}>
      <span className={textClassName}>{value}</span>
      <button
        onClick={startEdit}
        className="opacity-0 text-slate-400 transition-opacity hover:text-slate-700 group-hover:opacity-100"
      >
        <Pencil size={13} />
      </button>
    </div>
  );
}
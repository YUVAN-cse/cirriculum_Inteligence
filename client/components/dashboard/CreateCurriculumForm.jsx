'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { createCurriculum } from '@/lib/api/curricula';

export default function CreateCurriculumForm({ onCreated }) {
  const [form, setForm] = useState({
    name: '',
    programType: '',
    durationYears: 4,
    description: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await createCurriculum({
        ...form,
        durationYears: Number(form.durationYears) || 4
      });
      setForm({ name: '', programType: '', durationYears: 4, description: '' });
      onCreated(created);
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to create curriculum.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 rounded-lg border border-slate-200 p-4 md:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          value={form.name}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="B.Tech Computer Science Engineering"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="programType">Program Type</Label>
        <Input
          id="programType"
          value={form.programType}
          onChange={(e) => handleChange('programType', e.target.value)}
          placeholder="B.Tech CSE"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="durationYears">Duration (years)</Label>
        <Input
          id="durationYears"
          type="number"
          min="1"
          max="6"
          value={form.durationYears}
          onChange={(e) => handleChange('durationYears', e.target.value)}
        />
      </div>
      <div className="space-y-1 md:col-span-2">
        <Label htmlFor="description">Description</Label>
        <Input
          id="description"
          value={form.description}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="Short description of this curriculum"
        />
      </div>
      {error && <p className="text-sm text-red-600 md:col-span-2">{error}</p>}
      <div className="md:col-span-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Creating…' : 'Create Curriculum'}
        </Button>
      </div>
    </form>
  );
}
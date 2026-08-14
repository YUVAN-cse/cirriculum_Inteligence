'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X } from 'lucide-react';
import { attachSkill, detachSkill } from '@/lib/api/courses';
import { fetchSkills } from '@/lib/api/skills';

export default function SkillsSection({ course, onChanged }) {
  const [allSkills, setAllSkills] = useState([]);
  const [newSkillName, setNewSkillName] = useState('');

  useEffect(() => {
    fetchSkills().then(setAllSkills).catch(() => {});
  }, [course.skills.length]);

  async function handleAdd(name) {
    if (!name.trim()) return;
    try {
      await attachSkill(course._id, { name: name.trim() });
      setNewSkillName('');
      await onChanged();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to add skill');
    }
  }

  async function handleRemove(skillId) {
    try {
      await detachSkill(course._id, skillId);
      await onChanged();
    } catch (err) {
      toast.error('Failed to remove skill');
    }
  }

  const attachedIds = new Set(course.skills.map((s) => s._id));
  const suggestions = allSkills.filter((s) => !attachedIds.has(s._id)).slice(0, 8);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {course.skills.length === 0 && <p className="text-sm text-slate-400">No skills added yet.</p>}
        {course.skills.map((skill) => (
          <Badge key={skill._id} variant="secondary" className="flex items-center gap-1 pr-1">
            {skill.name}
            <button onClick={() => handleRemove(skill._id)} className="ml-1 text-slate-500 hover:text-red-600">
              <X size={12} />
            </button>
          </Badge>
        ))}
      </div>

      <div className="flex gap-2">
        <Input
          value={newSkillName}
          onChange={(e) => setNewSkillName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd(newSkillName)}
          placeholder="New or existing skill name"
          className="h-8"
        />
        <Button size="sm" onClick={() => handleAdd(newSkillName)}>
          Add
        </Button>
      </div>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1">
          <span className="text-xs text-slate-400">Reuse:</span>
          {suggestions.map((skill) => (
            <button
              key={skill._id}
              onClick={() => handleAdd(skill.name)}
              className="rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100"
            >
              + {skill.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
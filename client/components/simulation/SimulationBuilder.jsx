'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';
import OperationCard from './OperationCard';
import { fetchCourse } from '@/lib/api/courses';

const OPERATION_TYPES = [
  { value: 'ADD_COURSE', label: 'Add Course' },
  { value: 'REMOVE_COURSE', label: 'Remove Course' },
  { value: 'MOVE_COURSE', label: 'Move Course' },
  { value: 'ADD_PREREQUISITE', label: 'Add Prerequisite' },
  { value: 'REMOVE_PREREQUISITE', label: 'Remove Prerequisite' },
  { value: 'ADD_SKILL', label: 'Add Skill' },
  { value: 'REMOVE_SKILL', label: 'Remove Skill' },
  { value: 'MODIFY_CREDITS', label: 'Modify Credits' }
];

const emptyForm = {
  type: 'ADD_COURSE',
  semesterId: '',
  targetSemesterId: '',
  courseId: '',
  requiredCourseId: '',
  prerequisiteId: '',
  skillId: '',
  code: '',
  title: '',
  credits: '3',
  prerequisiteType: 'hard'
};

function FieldSelect({ label, value, onChange, options, disabled }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger className="h-9">
          <SelectValue placeholder="Select…" />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function buildOperation(form, { courseLabel, semesterLabel, skillLabel, courseDetails }) {
  switch (form.type) {
    case 'ADD_COURSE': {
      if (!form.semesterId) throw new Error('Semester is required');
      if (!form.code.trim()) throw new Error('Course code is required');
      if (!form.title.trim()) throw new Error('Course title is required');
      const credits = Number(form.credits) || 3;
      return {
        operation: {
          type: 'ADD_COURSE',
          payload: { semesterId: form.semesterId, code: form.code.trim(), title: form.title.trim(), credits, skillIds: [] }
        },
        display: [
          { label: 'Course', value: `${form.code.trim()} — ${form.title.trim()}` },
          { label: 'Semester', value: semesterLabel(form.semesterId) },
          { label: 'Credits', value: credits }
        ]
      };
    }
    case 'REMOVE_COURSE': {
      if (!form.courseId) throw new Error('Course is required');
      return {
        operation: { type: 'REMOVE_COURSE', payload: { courseId: form.courseId } },
        display: [{ label: 'Course', value: courseLabel(form.courseId) }]
      };
    }
    case 'MOVE_COURSE': {
      if (!form.courseId) throw new Error('Course is required');
      if (!form.targetSemesterId) throw new Error('Target semester is required');
      return {
        operation: { type: 'MOVE_COURSE', payload: { courseId: form.courseId, targetSemesterId: form.targetSemesterId } },
        display: [
          { label: 'Course', value: courseLabel(form.courseId) },
          { label: 'Target Semester', value: semesterLabel(form.targetSemesterId) }
        ]
      };
    }
    case 'ADD_PREREQUISITE': {
      if (!form.courseId) throw new Error('Course is required');
      if (!form.requiredCourseId) throw new Error('Required course is required');
      return {
        operation: {
          type: 'ADD_PREREQUISITE',
          payload: { courseId: form.courseId, requiredCourseId: form.requiredCourseId, type: form.prerequisiteType }
        },
        display: [
          { label: 'Course', value: courseLabel(form.courseId) },
          { label: 'Requires', value: courseLabel(form.requiredCourseId) },
          { label: 'Type', value: form.prerequisiteType }
        ]
      };
    }
    case 'REMOVE_PREREQUISITE': {
      if (!form.prerequisiteId) throw new Error('Select a prerequisite to remove');
      const prereq = (courseDetails?.prerequisites || []).find((p) => p._id === form.prerequisiteId);
      return {
        operation: { type: 'REMOVE_PREREQUISITE', payload: { prerequisiteId: form.prerequisiteId } },
        display: [
          { label: 'Course', value: courseLabel(form.courseId) },
          { label: 'Removing requirement of', value: prereq ? prereq.requiredCourseId?.code : form.prerequisiteId }
        ]
      };
    }
    case 'ADD_SKILL': {
      if (!form.courseId) throw new Error('Course is required');
      if (!form.skillId) throw new Error('Skill is required');
      return {
        operation: { type: 'ADD_SKILL', payload: { courseId: form.courseId, skillId: form.skillId } },
        display: [
          { label: 'Course', value: courseLabel(form.courseId) },
          { label: 'Skill', value: skillLabel(form.skillId) }
        ]
      };
    }
    case 'REMOVE_SKILL': {
      if (!form.courseId) throw new Error('Course is required');
      if (!form.skillId) throw new Error('Skill is required');
      return {
        operation: { type: 'REMOVE_SKILL', payload: { courseId: form.courseId, skillId: form.skillId } },
        display: [
          { label: 'Course', value: courseLabel(form.courseId) },
          { label: 'Skill', value: skillLabel(form.skillId) }
        ]
      };
    }
    case 'MODIFY_CREDITS': {
      if (!form.courseId) throw new Error('Course is required');
      const credits = Number(form.credits);
      if (!credits || credits <= 0) throw new Error('Valid credits value is required');
      return {
        operation: { type: 'MODIFY_CREDITS', payload: { courseId: form.courseId, credits } },
        display: [
          { label: 'Course', value: courseLabel(form.courseId) },
          { label: 'New Credits', value: credits }
        ]
      };
    }
    default:
      throw new Error('Unknown operation type');
  }
}

export default function SimulationBuilder({ semesters, allCourses, skills, operations, onAddOperation, onRemoveOperation }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [courseDetails, setCourseDetails] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadCourseDetails() {
      if ((form.type === 'REMOVE_PREREQUISITE' || form.type === 'REMOVE_SKILL') && form.courseId) {
        try {
          const details = await fetchCourse(form.courseId);
          setCourseDetails(details);
        } catch {
          setCourseDetails(null);
        }
      } else {
        setCourseDetails(null);
      }
    }
    loadCourseDetails();
  }, [form.type, form.courseId]);

  function resetForm() {
    setForm(emptyForm);
    setCourseDetails(null);
    setError(null);
  }

  function courseLabel(courseId) {
    const course = allCourses.find((c) => c._id === courseId);
    return course ? `${course.code} — ${course.title}` : courseId;
  }
  function semesterLabel(semesterId) {
    const semester = semesters.find((s) => s._id === semesterId);
    return semester ? semester.name : semesterId;
  }
  function skillLabel(skillId) {
    const skill = skills.find((s) => s._id === skillId);
    return skill ? skill.name : skillId;
  }

  function handleSubmit() {
    setError(null);
    try {
      const { operation, display } = buildOperation(form, { courseLabel, semesterLabel, skillLabel, courseDetails });
      onAddOperation({ ...operation, display });
      setOpen(false);
      resetForm();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">Proposed Changes</h2>
        <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus size={14} className="mr-1" /> Add Change
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add a Proposed Change</DialogTitle>
            </DialogHeader>

            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Change Type</Label>
                <Select value={form.type} onValueChange={(val) => setForm({ ...emptyForm, type: val })}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OPERATION_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {form.type === 'ADD_COURSE' && (
                <>
                  <FieldSelect label="Semester" value={form.semesterId} onChange={(v) => setForm((f) => ({ ...f, semesterId: v }))} options={semesters.map((s) => ({ value: s._id, label: s.name }))} />
                  <div className="space-y-1">
                    <Label>Course Code</Label>
                    <Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="CS405" />
                  </div>
                  <div className="space-y-1">
                    <Label>Course Title</Label>
                    <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Distributed Systems" />
                  </div>
                  <div className="space-y-1">
                    <Label>Credits</Label>
                    <Input type="number" min="1" max="10" value={form.credits} onChange={(e) => setForm((f) => ({ ...f, credits: e.target.value }))} />
                  </div>
                </>
              )}

              {form.type === 'REMOVE_COURSE' && (
                <FieldSelect label="Course" value={form.courseId} onChange={(v) => setForm((f) => ({ ...f, courseId: v }))} options={allCourses.map((c) => ({ value: c._id, label: `${c.code} — ${c.title}` }))} />
              )}

              {form.type === 'MOVE_COURSE' && (
                <>
                  <FieldSelect label="Course" value={form.courseId} onChange={(v) => setForm((f) => ({ ...f, courseId: v }))} options={allCourses.map((c) => ({ value: c._id, label: `${c.code} — ${c.title}` }))} />
                  <FieldSelect label="Target Semester" value={form.targetSemesterId} onChange={(v) => setForm((f) => ({ ...f, targetSemesterId: v }))} options={semesters.map((s) => ({ value: s._id, label: s.name }))} />
                </>
              )}

              {form.type === 'ADD_PREREQUISITE' && (
                <>
                  <FieldSelect label="Course" value={form.courseId} onChange={(v) => setForm((f) => ({ ...f, courseId: v }))} options={allCourses.map((c) => ({ value: c._id, label: `${c.code} — ${c.title}` }))} />
                  <FieldSelect label="Requires" value={form.requiredCourseId} onChange={(v) => setForm((f) => ({ ...f, requiredCourseId: v }))} options={allCourses.filter((c) => c._id !== form.courseId).map((c) => ({ value: c._id, label: `${c.code} — ${c.title}` }))} />
                  <FieldSelect label="Type" value={form.prerequisiteType} onChange={(v) => setForm((f) => ({ ...f, prerequisiteType: v }))} options={[{ value: 'hard', label: 'Hard' }, { value: 'recommended', label: 'Recommended' }]} />
                </>
              )}

              {form.type === 'REMOVE_PREREQUISITE' && (
                <>
                  <FieldSelect label="Course" value={form.courseId} onChange={(v) => setForm((f) => ({ ...f, courseId: v, prerequisiteId: '' }))} options={allCourses.map((c) => ({ value: c._id, label: `${c.code} — ${c.title}` }))} />
                  <FieldSelect
                    label="Prerequisite to Remove"
                    value={form.prerequisiteId}
                    onChange={(v) => setForm((f) => ({ ...f, prerequisiteId: v }))}
                    options={(courseDetails?.prerequisites || []).map((p) => ({ value: p._id, label: `${p.requiredCourseId?.code} — ${p.requiredCourseId?.title} (${p.type})` }))}
                    disabled={!form.courseId}
                  />
                </>
              )}

              {form.type === 'ADD_SKILL' && (
                <>
                  <FieldSelect label="Course" value={form.courseId} onChange={(v) => setForm((f) => ({ ...f, courseId: v }))} options={allCourses.map((c) => ({ value: c._id, label: `${c.code} — ${c.title}` }))} />
                  <FieldSelect label="Skill" value={form.skillId} onChange={(v) => setForm((f) => ({ ...f, skillId: v }))} options={skills.map((s) => ({ value: s._id, label: s.name }))} />
                </>
              )}

              {form.type === 'REMOVE_SKILL' && (
                <>
                  <FieldSelect label="Course" value={form.courseId} onChange={(v) => setForm((f) => ({ ...f, courseId: v, skillId: '' }))} options={allCourses.map((c) => ({ value: c._id, label: `${c.code} — ${c.title}` }))} />
                  <FieldSelect
                    label="Skill to Remove"
                    value={form.skillId}
                    onChange={(v) => setForm((f) => ({ ...f, skillId: v }))}
                    options={(courseDetails?.skills || []).map((s) => ({ value: s._id, label: s.name }))}
                    disabled={!form.courseId}
                  />
                </>
              )}

              {form.type === 'MODIFY_CREDITS' && (
                <>
                  <FieldSelect label="Course" value={form.courseId} onChange={(v) => setForm((f) => ({ ...f, courseId: v }))} options={allCourses.map((c) => ({ value: c._id, label: `${c.code} — ${c.title}` }))} />
                  <div className="space-y-1">
                    <Label>New Credits</Label>
                    <Input type="number" min="1" max="10" value={form.credits} onChange={(e) => setForm((f) => ({ ...f, credits: e.target.value }))} />
                  </div>
                </>
              )}

              {error && <p className="text-sm text-red-600">{error}</p>}
            </div>

            <DialogFooter>
              <Button onClick={handleSubmit}>Add to Proposed Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {operations.length === 0 ? (
        <p className="text-sm text-slate-400">No changes proposed yet. Click "Add Change" to start.</p>
      ) : (
        <div className="space-y-2">
          {operations.map((op, idx) => (
            <OperationCard key={idx} index={idx} operation={op} onRemove={onRemoveOperation} />
          ))}
        </div>
      )}
    </div>
  );
}
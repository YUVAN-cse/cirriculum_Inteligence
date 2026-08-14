'use client';

import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus } from 'lucide-react';
import CourseCard from './CourseCard';
import CourseFormDialog from './CourseFormDialog';
import { createCourse, updateCourse, deleteCourse } from '@/lib/api/courses';

export default function CoursePanel({ semester, selectedCourseId, onSelectCourse, onCoursesChanged }) {
  async function handleCreate(payload) {
    try {
      const created = await createCourse(semester._id, payload);
      toast.success(`Course "${created.code}" created`);
      await onCoursesChanged();
      onSelectCourse(created._id);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to create course');
    }
  }

  async function handleUpdate(id, payload) {
    try {
      await updateCourse(id, payload);
      toast.success('Course updated');
      await onCoursesChanged();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to update course');
    }
  }

  async function handleDelete(id) {
    try {
      await deleteCourse(id);
      toast.success('Course deleted');
      if (selectedCourseId === id) onSelectCourse(null);
      await onCoursesChanged();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to delete course');
    }
  }

  if (!semester) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-400">
        Select or create a semester to see its courses.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 p-3">
        <h2 className="text-sm font-semibold text-slate-700">{semester.name} — Courses</h2>
        <CourseFormDialog
          trigger={
            <Button size="sm">
              <Plus size={14} className="mr-1" /> Add Course
            </Button>
          }
          onSubmit={handleCreate}
        />
      </div>
      <ScrollArea className="flex-1 p-3">
        {semester.courses.length === 0 && (
          <p className="text-sm text-slate-400">No courses in this semester yet.</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {semester.courses.map((course) => (
            <CourseCard
              key={course._id}
              course={course}
              isSelected={selectedCourseId === course._id}
              onOpen={onSelectCourse}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
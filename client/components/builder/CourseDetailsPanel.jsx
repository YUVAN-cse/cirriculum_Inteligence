'use client';

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import InlineEditText from './InlineEditText';
import SkillsSection from './SkillsSection';
import LearningOutcomesSection from './LearningOutcomesSection';
import AssessmentsSection from './AssessmentsSection';
import PrerequisitesSection from './PrerequisitesSection';
import ModulesSection from './ModulesSection';
import { fetchCourse, updateCourse } from '@/lib/api/courses';

export default function CourseDetailsPanel({ courseId, allCourses, onCourseMutated }) {
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadCourse = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const data = await fetchCourse(courseId);
      setCourse(data);
    } catch (err) {
      toast.error('Failed to load course details');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  async function handleFieldSave(field, value) {
    try {
      await updateCourse(courseId, { [field]: value });
      await loadCourse();
      await onCourseMutated();
    } catch (err) {
      toast.error('Failed to update course');
    }
  }

  async function handleAnyChange() {
    await loadCourse();
    await onCourseMutated();
  }

  if (!courseId) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-400">
        Select a course to see its details.
      </div>
    );
  }

  if (loading || !course) {
    return <div className="flex h-full items-center justify-center text-sm text-slate-400">Loading course…</div>;
  }

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-slate-200 p-4">
        <InlineEditText
          value={course.title}
          onSave={(val) => handleFieldSave('title', val)}
          textClassName="text-lg font-semibold text-slate-900"
        />
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <InlineEditText value={course.code} onSave={(val) => handleFieldSave('code', val)} />
          <span>·</span>
          <InlineEditText value={String(course.credits)} onSave={(val) => handleFieldSave('credits', Number(val) || course.credits)} />
          <span>credits</span>
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-slate-400">Description</Label>
          <Textarea
            defaultValue={course.description}
            onBlur={(e) => {
              if (e.target.value !== course.description) handleFieldSave('description', e.target.value);
            }}
            className="text-sm"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <Tabs defaultValue="skills" className="p-4">
          <TabsList>
            <TabsTrigger value="skills">Skills</TabsTrigger>
            <TabsTrigger value="outcomes">Learning Outcomes</TabsTrigger>
            <TabsTrigger value="assessments">Assessments</TabsTrigger>
            <TabsTrigger value="prerequisites">Prerequisites</TabsTrigger>
            <TabsTrigger value="modules">Modules</TabsTrigger>
          </TabsList>

          <TabsContent value="skills" className="pt-4">
            <SkillsSection course={course} onChanged={handleAnyChange} />
          </TabsContent>
          <TabsContent value="outcomes" className="pt-4">
            <LearningOutcomesSection course={course} onChanged={handleAnyChange} />
          </TabsContent>
          <TabsContent value="assessments" className="pt-4">
            <AssessmentsSection course={course} onChanged={handleAnyChange} />
          </TabsContent>
          <TabsContent value="prerequisites" className="pt-4">
            <PrerequisitesSection course={course} allCourses={allCourses} onChanged={handleAnyChange} />
          </TabsContent>
          <TabsContent value="modules" className="pt-4">
            <ModulesSection course={course} onChanged={handleAnyChange} />
          </TabsContent>
        </Tabs>
      </ScrollArea>
    </div>
  );
}
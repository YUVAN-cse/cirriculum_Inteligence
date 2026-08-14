'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import SemesterPanel from '@/components/builder/SemesterPanel';
import CoursePanel from '@/components/builder/CoursePanel';
import CourseDetailsPanel from '@/components/builder/CourseDetailsPanel';
import { fetchSemesters } from '@/lib/api/semesters';

export default function CurriculumBuilderPage() {
  const { curriculumId } = useParams();
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSemesterId, setSelectedSemesterId] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState(null);

  const loadSemesters = useCallback(async () => {
    try {
      const data = await fetchSemesters(curriculumId);
      setSemesters(data);
      return data;
    } catch (err) {
      toast.error('Failed to load curriculum data');
      return [];
    } finally {
      setLoading(false);
    }
  }, [curriculumId]);

  useEffect(() => {
    loadSemesters().then((data) => {
      if (data.length > 0) setSelectedSemesterId(data[0]._id);
    });
  }, [loadSemesters]);

  const selectedSemester = semesters.find((s) => s._id === selectedSemesterId) || null;
  const allCourses = semesters.flatMap((s) => s.courses);

  if (loading) {
    return <div className="flex h-screen items-center justify-center text-sm text-slate-400">Loading builder…</div>;
  }

  return (
    <main className="flex h-screen flex-col">
      <header className="border-b border-slate-200 px-6 py-3">
        <h1 className="text-lg font-semibold text-slate-900">Curriculum Builder</h1>
        <p className="text-xs text-slate-500">Build out semesters, courses, modules, topics, skills, outcomes, assessments and prerequisites.</p>
      </header>
      <div className="grid flex-1 grid-cols-[240px_1fr_420px] overflow-hidden">
        <SemesterPanel
          curriculumId={curriculumId}
          semesters={semesters}
          selectedSemesterId={selectedSemesterId}
          onSelectSemester={setSelectedSemesterId}
          onSemestersChanged={loadSemesters}
        />
        <CoursePanel
          semester={selectedSemester}
          selectedCourseId={selectedCourseId}
          onSelectCourse={setSelectedCourseId}
          onCoursesChanged={loadSemesters}
        />
        <div className="border-l border-slate-200">
          <CourseDetailsPanel
            courseId={selectedCourseId}
            allCourses={allCourses}
            onCourseMutated={loadSemesters}
          />
        </div>
      </div>
    </main>
  );
}
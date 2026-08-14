'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2 } from 'lucide-react';
import CourseFormDialog from './CourseFormDialog';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';

export default function CourseCard({ course, isSelected, onOpen, onUpdate, onDelete }) {
  return (
    <Card
      className={`cursor-pointer transition-colors ${
        isSelected ? 'border-slate-900 ring-1 ring-slate-900' : 'hover:border-slate-400'
      }`}
      onClick={() => onOpen(course._id)}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-mono text-slate-500">{course.code}</p>
            <p className="font-medium text-slate-900">{course.title}</p>
            <p className="mt-1 text-xs text-slate-500">{course.credits} credits</p>
          </div>
          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            <CourseFormDialog
              trigger={
                <Button size="icon" variant="ghost" className="h-7 w-7">
                  <Pencil size={13} />
                </Button>
              }
              initialValue={course}
              submitLabel="Save Changes"
              onSubmit={(payload) => onUpdate(course._id, payload)}
            />
            <ConfirmDeleteDialog
              trigger={
                <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600">
                  <Trash2 size={13} />
                </Button>
              }
              title={`Delete ${course.code}?`}
              description="This will delete all modules, topics, skills links, learning outcomes, assessments, and prerequisites for this course."
              onConfirm={() => onDelete(course._id)}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
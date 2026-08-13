import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function CurriculumCard({ curriculum }) {
  const { name, description, programType, durationYears, activeVersion, stats } = curriculum;

  return (
    <Card className="flex flex-col justify-between">
      <CardHeader>
        <CardTitle className="text-lg">{name}</CardTitle>
        <p className="text-sm text-muted-foreground">{programType || 'No program type set'}</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-slate-600 line-clamp-3">{description || 'No description yet.'}</p>
        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-slate-100 px-2 py-1">{durationYears} yrs</span>
          <span className="rounded-full bg-slate-100 px-2 py-1">
            {activeVersion ? activeVersion.label : 'No active version'}
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-1">{stats.semesterCount} semesters</span>
          <span className="rounded-full bg-slate-100 px-2 py-1">{stats.courseCount} courses</span>
        </div>
      </CardContent>
    </Card>
  );
}
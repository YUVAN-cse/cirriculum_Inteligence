import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function CurriculumHeader({ curriculum, curriculumId }) {
  return (
    <header className="mb-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Curriculum Intelligence</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{curriculum.name}</h1>
          <p className="text-sm text-slate-500">
            {curriculum.activeVersion ? curriculum.activeVersion.label : 'No active version'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href={`/curricula/${curriculumId}/builder`}>Open Builder</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href={`/curricula/${curriculumId}/graph`}>View Graph</Link>
          </Button>
          <Button asChild size="sm">
            <Link href={`/curricula/${curriculumId}/simulate`}>Run Simulation</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
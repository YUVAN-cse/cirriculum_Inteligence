import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function SimulationEntryCard({ curriculumId }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <h2 className="mb-2 text-sm font-semibold text-slate-700">What-If Simulation</h2>
      <p className="mb-3 text-sm text-slate-500">Explore curriculum changes before applying them.</p>
      <Button asChild size="sm">
        <Link href={`/curricula/${curriculumId}/simulate`}>Run Simulation</Link>
      </Button>
    </div>
  );
}
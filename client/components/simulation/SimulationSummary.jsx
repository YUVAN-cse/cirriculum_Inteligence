'use client';

import { Button } from '@/components/ui/button';
import BeforeAfterScore from './BeforeAfterScore';
import CurriculumChanges from './CurriculumChanges';

export default function SimulationSummary({ result, onApply, onDiscard, applying, discarding }) {
  return (
    <div className="space-y-6 rounded-lg border border-slate-200 p-5">
      <div>
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Before → After</h2>
        <BeforeAfterScore changes={result.changes} />
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">What Changed?</h2>
        <CurriculumChanges diff={result.diff} />
      </div>

      <div className="flex gap-2 border-t border-slate-100 pt-4">
        <Button onClick={onApply} disabled={applying || discarding}>
          {applying ? 'Applying…' : 'Apply Changes'}
        </Button>
        <Button variant="outline" onClick={onDiscard} disabled={applying || discarding}>
          {discarding ? 'Discarding…' : 'Discard'}
        </Button>
      </div>
    </div>
  );
}
'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buildGraphFocusIds } from '@/lib/graphFocus';

const SEVERITY_STYLES = {
  CRITICAL: 'border-red-400 bg-red-50',
  WARNING: 'border-amber-400 bg-amber-50',
  SUGGESTION: 'border-blue-400 bg-blue-50'
};

const SEVERITY_BADGE_VARIANT = {
  CRITICAL: 'destructive',
  WARNING: 'default',
  SUGGESTION: 'secondary'
};

const CATEGORY_LABELS = {
  PREREQUISITE: 'Prerequisites',
  LEARNING_OUTCOME: 'Learning Outcomes',
  ASSESSMENT: 'Assessments',
  SKILL: 'Skills',
  STRUCTURE: 'Structure',
  WORKLOAD: 'Workload'
};

export default function FindingCard({ finding, curriculumId }) {
  const focusIds = buildGraphFocusIds(finding);

  return (
    <div className={`rounded-lg border-2 p-4 ${SEVERITY_STYLES[finding.severity] || 'border-slate-200'}`}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Badge variant={SEVERITY_BADGE_VARIANT[finding.severity] || 'outline'}>{finding.severity}</Badge>
        <Badge variant="outline">{CATEGORY_LABELS[finding.category] || finding.category}</Badge>
      </div>
      <p className="font-semibold text-slate-900">{finding.title}</p>
      <p className="mt-1 text-sm text-slate-600">{finding.description}</p>

      {finding.evidence && (
        <div className="mt-2 rounded bg-white/60 p-2 text-xs text-slate-600">
          <span className="font-medium">Evidence: </span>
          {finding.evidence}
        </div>
      )}

      {finding.recommendation && (
        <div className="mt-2 text-xs text-slate-600">
          <span className="font-medium">Recommendation: </span>
          {finding.recommendation}
        </div>
      )}

      {focusIds.length > 0 && (
        <div className="mt-3">
          <Button asChild size="sm" variant="outline">
            <Link href={`/curricula/${curriculumId}/graph?focus=${encodeURIComponent(focusIds.join(','))}`}>
              View in Graph
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
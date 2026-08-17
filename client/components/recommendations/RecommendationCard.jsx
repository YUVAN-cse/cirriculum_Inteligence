import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const PRIORITY_STYLES = {
  HIGH: 'border-red-400 bg-red-50',
  MEDIUM: 'border-amber-400 bg-amber-50',
  LOW: 'border-blue-400 bg-blue-50'
};

const PRIORITY_BADGE_VARIANT = {
  HIGH: 'destructive',
  MEDIUM: 'default',
  LOW: 'secondary'
};

export default function RecommendationCard({ recommendation, curriculumId, roleSlug }) {
  const {
    priority,
    title,
    category,
    problem,
    evidence,
    recommendation: action,
    implementation,
    expectedImpact,
    sourceRefs
  } = recommendation;

  const hasLinterRefs = (sourceRefs.linterFindingIds || []).length > 0;
  const hasIndustryRefs = (sourceRefs.industrySkillNames || []).length > 0;
  const hasHealthRefs = (sourceRefs.healthCategories || []).length > 0;

  return (
    <div className={`rounded-lg border-2 p-5 ${PRIORITY_STYLES[priority] || 'border-slate-200'}`}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Badge variant={PRIORITY_BADGE_VARIANT[priority] || 'outline'}>{priority}</Badge>
        <Badge variant="outline">{category}</Badge>
      </div>
      <p className="text-base font-semibold text-slate-900">{title}</p>

      <div className="mt-3 space-y-3 text-sm">
        <div>
          <p className="font-medium text-slate-700">Problem</p>
          <p className="text-slate-600">{problem}</p>
        </div>

        <div>
          <p className="font-medium text-slate-700">Why this matters</p>
          <ul className="mt-1 space-y-1">
            {evidence.map((e, idx) => (
              <li key={idx} className="flex items-start gap-1 text-slate-600">
                <span className="mt-0.5 text-green-600">✓</span>
                <span>{e}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-medium text-slate-700">Recommended Action</p>
          <p className="text-slate-600">{action}</p>
        </div>

        <div>
          <p className="font-medium text-slate-700">Implementation</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-slate-600">
            {implementation.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>

        <div>
          <p className="font-medium text-slate-700">Expected Impact</p>
          <p className="text-slate-600">{expectedImpact}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {hasLinterRefs && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/curricula/${curriculumId}/linter`}>View Linter Findings</Link>
          </Button>
        )}
        {hasHealthRefs && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/curricula/${curriculumId}/health`}>View Health Score</Link>
          </Button>
        )}
        {hasIndustryRefs && roleSlug && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/curricula/${curriculumId}/industry?role=${roleSlug}`}>View Industry Analysis</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { fetchHealthReport } from '@/lib/api/health';
import HealthScoreGauge from '@/components/health/HealthScoreGauge';
import CategoryBreakdown from '@/components/health/CategoryBreakdown';
import HealthIssueSummary from '@/components/health/HealthIssueSummary';
import HealthExplanation from '@/components/health/HealthExplanation';

export default function CurriculumHealthPage() {
  const { curriculumId } = useParams();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const data = await fetchHealthReport(curriculumId);
      setHealth(data);
    } catch (err) {
      if (err?.response?.status === 404) {
        setNotFound(true);
      } else {
        setError('Unable to calculate curriculum health.');
      }
    } finally {
      setLoading(false);
    }
  }, [curriculumId]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-slate-400">
        Calculating curriculum health…
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 text-sm text-slate-500">
        <p>This curriculum could not be found.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 text-sm text-slate-500">
        <p>{error}</p>
        <Button size="sm" variant="outline" onClick={loadHealth}>
          Retry
        </Button>
      </div>
    );
  }

  const isPerfect = health.issues.total === 0;

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Curriculum Health</h1>
          <p className="text-xs text-slate-500">A deterministic score derived from linter findings — no AI involved.</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={`/curricula/${curriculumId}/linter`}>View Linter Findings</Link>
        </Button>
      </header>

      <div className="mb-6 flex justify-center rounded-lg border border-slate-200 p-6">
        <HealthScoreGauge score={health.score} status={health.status} />
      </div>

      {isPerfect && (
        <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-center text-sm text-green-700">
          Excellent — no curriculum health issues were detected.
        </div>
      )}

      <section className="mb-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Category Breakdown</h2>
        <CategoryBreakdown breakdown={health.breakdown} />
      </section>

      <section className="mb-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Issue Summary</h2>
        <HealthIssueSummary issues={health.issues} />
      </section>

      <section>
        <HealthExplanation
          score={health.score}
          issues={health.issues}
          impact={health.impact}
          explanation={health.explanation}
        />
      </section>
    </main>
  );
}
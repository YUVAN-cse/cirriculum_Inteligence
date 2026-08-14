'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { fetchLinterReport } from '@/lib/api/linter';
import LinterSummaryBar from '@/components/linter/LinterSummaryBar';
import LinterFilters from '@/components/linter/LinterFilters';
import FindingCard from '@/components/linter/FindingCard';

export default function CurriculumLinterPage() {
  const { curriculumId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [severityFilter, setSeverityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLinterReport(curriculumId);
      setReport(data);
    } catch (err) {
      if (err?.response?.status === 404) {
        setError('This curriculum could not be found.');
      } else {
        setError('Failed to load lint results. Is the server running?');
      }
    } finally {
      setLoading(false);
    }
  }, [curriculumId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const filteredFindings = useMemo(() => {
    if (!report) return [];
    return report.findings.filter((f) => {
      const severityOk = severityFilter === 'All' || f.severity === severityFilter;
      const categoryOk = categoryFilter === 'All' || f.category === categoryFilter;
      return severityOk && categoryOk;
    });
  }, [report, severityFilter, categoryFilter]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-slate-400">Running lint checks…</div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 text-sm text-slate-500">
        <p>{error}</p>
        <Button size="sm" variant="outline" onClick={loadReport}>
          Try again
        </Button>
      </div>
    );
  }

  const isHealthy = report.summary.total === 0;

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <header className="mb-6">
        <h1 className="text-lg font-semibold text-slate-900">Curriculum Linter</h1>
        <p className="text-xs text-slate-500">
          Deterministic checks over prerequisites, learning outcomes, assessments, skills, structure and workload.
        </p>
      </header>

      <div className="mb-6">
        <LinterSummaryBar summary={report.summary} />
      </div>

      {isHealthy ? (
        <div className="rounded-lg border border-green-200 bg-green-50 p-8 text-center">
          <p className="text-lg font-semibold text-green-800">Curriculum looks healthy</p>
          <p className="mt-1 text-sm text-green-700">No linting issues were detected.</p>
        </div>
      ) : (
        <>
          <div className="mb-4">
            <LinterFilters
              severity={severityFilter}
              category={categoryFilter}
              onSeverityChange={setSeverityFilter}
              onCategoryChange={setCategoryFilter}
            />
          </div>

          {filteredFindings.length === 0 ? (
            <p className="text-sm text-slate-400">No findings match the current filters.</p>
          ) : (
            <div className="space-y-3">
              {filteredFindings.map((finding, idx) => (
                <FindingCard key={`${finding.ruleId}-${finding.entityId}-${idx}`} finding={finding} curriculumId={curriculumId} />
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
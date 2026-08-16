'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { fetchIndustryRoles, fetchIndustryAlignment } from '@/lib/api/industry';
import RoleSelector from '@/components/industry/RoleSelector';
import AlignmentScoreGauge from '@/components/industry/AlignmentScoreGauge';
import CoverageSummary from '@/components/industry/CoverageSummary';
import CategoryScoreList from '@/components/industry/CategoryScoreList';
import SkillCoverageTable from '@/components/industry/SkillCoverageTable';
import GapsSection from '@/components/industry/GapsSection';
import StrengthsSection from '@/components/industry/StrengthsSection';
import AlignmentExplanation from '@/components/industry/AlignmentExplanation';

export default function CurriculumIndustryPage() {
  const { curriculumId } = useParams();

  const [roles, setRoles] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [alignment, setAlignment] = useState(null);

  const [rolesLoading, setRolesLoading] = useState(true);
  const [alignmentLoading, setAlignmentLoading] = useState(false);
  const [curriculumNotFound, setCurriculumNotFound] = useState(false);
  const [roleNotFound, setRoleNotFound] = useState(false);
  const [genericError, setGenericError] = useState(null);

  useEffect(() => {
    async function loadRoles() {
      setRolesLoading(true);
      try {
        const data = await fetchIndustryRoles();
        setRoles(data);
        if (data.length > 0) setSelectedSlug(data[0].slug);
      } catch (err) {
        setGenericError('Unable to load industry roles.');
      } finally {
        setRolesLoading(false);
      }
    }
    loadRoles();
  }, []);

  const loadAlignment = useCallback(
    async (slug) => {
      if (!slug) return;
      setAlignmentLoading(true);
      setCurriculumNotFound(false);
      setRoleNotFound(false);
      setGenericError(null);
      try {
        const data = await fetchIndustryAlignment(curriculumId, slug);
        setAlignment(data);
      } catch (err) {
        const status = err?.response?.status;
        const message = err?.response?.data?.error?.message || '';
        if (status === 404 && message.toLowerCase().includes('role')) {
          setRoleNotFound(true);
        } else if (status === 404) {
          setCurriculumNotFound(true);
        } else {
          setGenericError('Unable to calculate industry alignment.');
        }
      } finally {
        setAlignmentLoading(false);
      }
    },
    [curriculumId]
  );

  useEffect(() => {
    if (selectedSlug) loadAlignment(selectedSlug);
  }, [selectedSlug, loadAlignment]);

  if (rolesLoading) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-slate-400">Loading industry roles…</div>
    );
  }

  if (curriculumNotFound) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 text-sm text-slate-500">
        <p>This curriculum could not be found.</p>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Industry Alignment</h1>
          <p className="text-xs text-slate-500">
            Deterministic comparison against seeded industry role requirements — no AI involved.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/curricula/${curriculumId}/health`}>View Curriculum Health</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/curricula/${curriculumId}/linter`}>View Curriculum Linter</Link>
          </Button>
        </div>
      </header>

      <div className="mb-6">
        <RoleSelector roles={roles} selectedSlug={selectedSlug} onChange={setSelectedSlug} />
      </div>

      {roleNotFound && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          <p className="font-medium">Industry role not found.</p>
          <p className="mt-1">Try selecting a different role from the dropdown above.</p>
        </div>
      )}

      {genericError && !roleNotFound && (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 p-6 text-center text-sm text-slate-500">
          <p>{genericError}</p>
          <Button size="sm" variant="outline" onClick={() => loadAlignment(selectedSlug)}>
            Retry
          </Button>
        </div>
      )}

      {alignmentLoading && !roleNotFound && !genericError && (
        <div className="flex items-center justify-center py-16 text-sm text-slate-400">
          Calculating industry alignment…
        </div>
      )}

      {!alignmentLoading && !roleNotFound && !genericError && alignment && (
        <>
          {alignment.insufficientData && (
            <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-center text-sm text-amber-700">
              <p className="font-medium">Not enough curriculum skill data to calculate industry alignment.</p>
              <p className="mt-1">No curriculum skills have been mapped yet.</p>
            </div>
          )}

          <div className="mb-6 flex justify-center rounded-lg border border-slate-200 p-6">
            <AlignmentScoreGauge score={alignment.score} status={alignment.status} />
          </div>

          <section className="mb-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">Coverage Summary</h2>
            <CoverageSummary summary={alignment.summary} />
          </section>

          <section className="mb-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">Category Breakdown</h2>
            <CategoryScoreList categories={alignment.categories} />
          </section>

          <section className="mb-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">Skill Coverage</h2>
            <SkillCoverageTable coverage={alignment.coverage} />
          </section>

          <section className="mb-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">Industry Skill Gaps</h2>
            <GapsSection gaps={alignment.topGaps} />
          </section>

          <section className="mb-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">Industry Strengths</h2>
            <StrengthsSection strengths={alignment.topStrengths} />
          </section>

          <section>
            <AlignmentExplanation explanation={alignment.explanation} />
          </section>
        </>
      )}
    </main>
  );
}
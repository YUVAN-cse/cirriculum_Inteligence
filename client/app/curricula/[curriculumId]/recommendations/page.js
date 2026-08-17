'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { fetchIndustryRoles } from '@/lib/api/industry';
import { fetchRecommendations } from '@/lib/api/recommendations';
import RoleSelector from '@/components/industry/RoleSelector';
import AnalysisSummaryBar from '@/components/recommendations/AnalysisSummaryBar';
import RecommendationCard from '@/components/recommendations/RecommendationCard';

export default function CurriculumRecommendationsPage() {
  const { curriculumId } = useParams();

  const [roles, setRoles] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [rolesLoading, setRolesLoading] = useState(true);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [curriculumNotFound, setCurriculumNotFound] = useState(false);
  const [roleNotFound, setRoleNotFound] = useState(false);
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const [genericError, setGenericError] = useState(null);

  useEffect(() => {
    async function loadRoles() {
      setRolesLoading(true);
      try {
        const roleData = await fetchIndustryRoles();
        setRoles(roleData);
        if (roleData.length > 0) setSelectedSlug(roleData[0].slug);
      } catch (err) {
        setGenericError('Unable to load industry roles.');
      } finally {
        setRolesLoading(false);
      }
    }
    loadRoles();
  }, []);

  const loadRecommendations = useCallback(
    async (slug) => {
      setLoading(true);
      setCurriculumNotFound(false);
      setRoleNotFound(false);
      setAiUnavailable(false);
      setGenericError(null);
      try {
        const result = await fetchRecommendations(curriculumId, slug);
        setData(result);
      } catch (err) {
        const status = err?.response?.status;
        const message = err?.response?.data?.error?.message || '';
        if (status === 404 && message.toLowerCase().includes('role')) {
          setRoleNotFound(true);
        } else if (status === 404) {
          setCurriculumNotFound(true);
        } else if (status === 502 || status === 503) {
          setAiUnavailable(true);
        } else {
          setGenericError('Something went wrong while generating recommendations.');
        }
      } finally {
        setLoading(false);
      }
    },
    [curriculumId]
  );

  useEffect(() => {
    if (selectedSlug) loadRecommendations(selectedSlug);
  }, [selectedSlug, loadRecommendations]);

  if (rolesLoading) {
    return <div className="flex h-screen items-center justify-center text-sm text-slate-400">Loading…</div>;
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
      <header className="mb-6">
        <h1 className="text-lg font-semibold text-slate-900">AI Curriculum Recommendations</h1>
        <p className="text-xs text-slate-500">Evidence-based recommendations generated from curriculum analysis.</p>
        {data?.role && <p className="mt-1 text-xs text-slate-500">Target Role: {data.role.name}</p>}
      </header>

      <div className="mb-6">
        <RoleSelector roles={roles} selectedSlug={selectedSlug} onChange={setSelectedSlug} />
      </div>

      {roleNotFound && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          <p className="font-medium">Industry role not found.</p>
        </div>
      )}

      {aiUnavailable && (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 p-6 text-center text-sm text-slate-500">
          <p>AI recommendations are temporarily unavailable.</p>
          <Button size="sm" variant="outline" onClick={() => loadRecommendations(selectedSlug)}>
            Retry
          </Button>
        </div>
      )}

      {genericError && !roleNotFound && !aiUnavailable && (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 p-6 text-center text-sm text-slate-500">
          <p>{genericError}</p>
          <Button size="sm" variant="outline" onClick={() => loadRecommendations(selectedSlug)}>
            Retry
          </Button>
        </div>
      )}

      {loading && !roleNotFound && !aiUnavailable && !genericError && (
        <div className="py-16 text-center text-sm text-slate-400">
          Analyzing curriculum with AI — this can take a few seconds…
        </div>
      )}

      {!loading && !roleNotFound && !aiUnavailable && !genericError && data && (
        <>
          <div className="mb-6">
            <AnalysisSummaryBar analysis={data.analysis} />
          </div>

          {data.recommendations.length === 0 ? (
            <div className="rounded-lg border border-green-200 bg-green-50 p-8 text-center">
              <p className="text-lg font-semibold text-green-800">
                Your curriculum is currently healthy and well aligned.
              </p>
              <p className="mt-1 text-sm text-green-700">No major AI recommendations are necessary.</p>
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-slate-600">{data.summary}</p>
              <div className="space-y-4">
                {data.recommendations.map((rec) => (
                  <RecommendationCard
                    key={rec.id}
                    recommendation={rec}
                    curriculumId={curriculumId}
                    roleSlug={data.role ? data.role.slug : null}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}
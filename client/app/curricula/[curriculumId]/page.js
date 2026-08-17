'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { fetchCurriculumById } from '@/lib/api/curricula';
import { fetchGraph } from '@/lib/api/graph';
import { fetchHealthReport } from '@/lib/api/health';
import { fetchLinterReport } from '@/lib/api/linter';
import { fetchIndustryRoles, fetchIndustryAlignment } from '@/lib/api/industry';
import { fetchRecommendations } from '@/lib/api/recommendations';
import { buildPriorityAlerts } from '@/lib/dashboardAlerts';

import DashboardNav from '@/components/dashboard-overview/DashboardNav';
import CurriculumHeader from '@/components/dashboard-overview/CurriculumHeader';
import CurriculumOverviewCard from '@/components/dashboard-overview/CurriculumOverviewCard';
import HealthCard from '@/components/dashboard-overview/HealthCard';
import LinterCard from '@/components/dashboard-overview/LinterCard';
import IndustryCard from '@/components/dashboard-overview/IndustryCard';
import RecommendationsPreviewCard from '@/components/dashboard-overview/RecommendationsPreviewCard';
import SimulationEntryCard from '@/components/dashboard-overview/SimulationEntryCard';
import GraphSummaryCard from '@/components/dashboard-overview/GraphSummaryCard';
import QualityOverviewCard from '@/components/dashboard-overview/QualityOverviewCard';
import PriorityAlertsCard from '@/components/dashboard-overview/PriorityAlertsCard';

function deriveGraphStats(graph) {
  const countByType = (type) => graph.nodes.filter((n) => n.type === type).length;
  return {
    semesters: countByType('semester'),
    courses: countByType('course'),
    modules: countByType('module'),
    topics: countByType('topic'),
    skills: countByType('skill'),
    learningOutcomes: countByType('learningOutcome'),
    assessments: countByType('assessment'),
    relationships: graph.edges.length
  };
}

export default function CurriculumDashboardPage() {
  const { curriculumId } = useParams();

  // Curriculum — gates the whole page
  const [curriculum, setCurriculum] = useState(null);
  const [curriculumLoading, setCurriculumLoading] = useState(true);
  const [curriculumNotFound, setCurriculumNotFound] = useState(false);

  // Graph — shared source for Overview + Graph Summary
  const [graph, setGraph] = useState(null);
  const [graphLoading, setGraphLoading] = useState(true);
  const [graphError, setGraphError] = useState(null);

  // Health
  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState(null);

  // Linter
  const [linter, setLinter] = useState(null);
  const [linterLoading, setLinterLoading] = useState(true);
  const [linterError, setLinterError] = useState(null);

  // Roles — shared by Industry + Recommendations
  const [roles, setRoles] = useState([]);
  const [selectedRoleSlug, setSelectedRoleSlug] = useState(null);

  // Industry
  const [industry, setIndustry] = useState(null);
  const [industryLoading, setIndustryLoading] = useState(true);
  const [industryError, setIndustryError] = useState(null);

  // Recommendations
  const [recommendations, setRecommendations] = useState(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [recommendationsError, setRecommendationsError] = useState(null);

  const loadCurriculum = useCallback(async () => {
    setCurriculumLoading(true);
    setCurriculumNotFound(false);
    try {
      const data = await fetchCurriculumById(curriculumId);
      setCurriculum(data);
    } catch (err) {
      if (err?.response?.status === 404) setCurriculumNotFound(true);
    } finally {
      setCurriculumLoading(false);
    }
  }, [curriculumId]);

  const loadGraph = useCallback(async () => {
    setGraphLoading(true);
    setGraphError(null);
    try {
      const data = await fetchGraph(curriculumId);
      setGraph(data);
    } catch (err) {
      setGraphError('Unable to load knowledge graph summary.');
    } finally {
      setGraphLoading(false);
    }
  }, [curriculumId]);

  const loadHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const data = await fetchHealthReport(curriculumId);
      setHealth(data);
    } catch (err) {
      setHealthError('Unable to load curriculum health.');
    } finally {
      setHealthLoading(false);
    }
  }, [curriculumId]);

  const loadLinter = useCallback(async () => {
    setLinterLoading(true);
    setLinterError(null);
    try {
      const data = await fetchLinterReport(curriculumId);
      setLinter(data);
    } catch (err) {
      setLinterError('Unable to load linter findings.');
    } finally {
      setLinterLoading(false);
    }
  }, [curriculumId]);

  const loadRecommendations = useCallback(
    async (slug) => {
      setRecommendationsLoading(true);
      setRecommendationsError(null);
      try {
        const data = await fetchRecommendations(curriculumId, slug);
        setRecommendations(data);
      } catch (err) {
        setRecommendationsError('AI recommendations are temporarily unavailable.');
      } finally {
        setRecommendationsLoading(false);
      }
    },
    [curriculumId]
  );

  const loadIndustry = useCallback(
    async (slug) => {
      if (!slug) return;
      setIndustryLoading(true);
      setIndustryError(null);
      try {
        const data = await fetchIndustryAlignment(curriculumId, slug);
        setIndustry(data);
      } catch (err) {
        setIndustryError('Unable to load industry alignment.');
      } finally {
        setIndustryLoading(false);
      }
    },
    [curriculumId]
  );

  const loadRoles = useCallback(async () => {
    try {
      const data = await fetchIndustryRoles();
      setRoles(data);
      if (data.length > 0) {
        setSelectedRoleSlug(data[0].slug);
      } else {
        setIndustryLoading(false);
        setIndustryError('No industry roles are configured.');
        loadRecommendations(null);
      }
    } catch (err) {
      setIndustryLoading(false);
      setIndustryError('Unable to load industry roles.');
      loadRecommendations(null);
    }
  }, [loadRecommendations]);

  useEffect(() => {
    loadCurriculum();
  }, [loadCurriculum]);

  useEffect(() => {
    if (!curriculum) return;
    loadGraph();
    loadHealth();
    loadLinter();
    loadRoles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curriculum]);

  useEffect(() => {
    if (selectedRoleSlug) {
      loadIndustry(selectedRoleSlug);
      loadRecommendations(selectedRoleSlug);
    }
  }, [selectedRoleSlug, loadIndustry, loadRecommendations]);

  if (curriculumLoading) {
    return <div className="flex h-screen items-center justify-center text-sm text-slate-400">Loading dashboard…</div>;
  }

  if (curriculumNotFound) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 text-sm text-slate-500">
        <p>This curriculum could not be found.</p>
      </div>
    );
  }

  const graphStats = graph ? deriveGraphStats(graph) : null;
  const hasRelationships = graph ? graph.edges.length > 0 : false;

  const alertsReady = !linterLoading && !healthLoading;
  const alerts = alertsReady
    ? buildPriorityAlerts({
        linterFindings: linter ? linter.findings : [],
        healthBreakdown: health ? health.breakdown : null,
        industryGaps: industry && !industry.insufficientData ? industry.topGaps : [],
        recommendations: recommendations ? recommendations.recommendations : []
      })
    : [];

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <CurriculumHeader curriculum={curriculum} curriculumId={curriculumId} />

      <div className="mb-6">
        <DashboardNav curriculumId={curriculumId} />
      </div>

      <div className="mb-6">
        <QualityOverviewCard
          health={health}
          linter={linter}
          industry={industry}
          recommendationsCount={recommendations ? recommendations.recommendations.length : null}
        />
      </div>

      <div className="mb-6">
        <PriorityAlertsCard alerts={alerts} loading={!alertsReady} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <CurriculumOverviewCard
          curriculum={curriculum}
          graphStats={graphStats}
          loading={graphLoading}
          error={graphError}
          onRetry={loadGraph}
        />
        <GraphSummaryCard
          curriculumId={curriculumId}
          graphStats={graphStats}
          hasRelationships={hasRelationships}
          loading={graphLoading}
          error={graphError}
          onRetry={loadGraph}
        />

        <HealthCard curriculumId={curriculumId} health={health} loading={healthLoading} error={healthError} onRetry={loadHealth} />
        <LinterCard curriculumId={curriculumId} linter={linter} loading={linterLoading} error={linterError} onRetry={loadLinter} />

        <IndustryCard
          curriculumId={curriculumId}
          roles={roles}
          selectedRoleSlug={selectedRoleSlug}
          onRoleChange={setSelectedRoleSlug}
          industry={industry}
          loading={industryLoading}
          error={industryError}
          onRetry={() => loadIndustry(selectedRoleSlug)}
        />
        <RecommendationsPreviewCard
          curriculumId={curriculumId}
          data={recommendations}
          loading={recommendationsLoading}
          error={recommendationsError}
          onRetry={() => loadRecommendations(selectedRoleSlug)}
        />

        <SimulationEntryCard curriculumId={curriculumId} />
      </div>
    </main>
  );
}
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { fetchSemesters } from '@/lib/api/semesters';
import { fetchSkills } from '@/lib/api/skills';
import { fetchIndustryRoles } from '@/lib/api/industry';
import { createSimulation, applySimulation, discardSimulation } from '@/lib/api/simulation';
import RoleSelector from '@/components/industry/RoleSelector';
import SimulationBuilder from '@/components/simulation/SimulationBuilder';
import SimulationSummary from '@/components/simulation/SimulationSummary';
import AnalysisDiff from '@/components/simulation/AnalysisDiff';

export default function CurriculumSimulatePage() {
  const { curriculumId } = useParams();

  const [semesters, setSemesters] = useState([]);
  const [skills, setSkills] = useState([]);
  const [roles, setRoles] = useState([]);
  const [selectedRoleSlug, setSelectedRoleSlug] = useState(null);
  const [loadingContext, setLoadingContext] = useState(true);

  const [operations, setOperations] = useState([]);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [staleError, setStaleError] = useState(false);
  const [applying, setApplying] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [applied, setApplied] = useState(false);

  const loadContext = useCallback(async () => {
    setLoadingContext(true);
    try {
      const [semesterData, skillData, roleData] = await Promise.all([
        fetchSemesters(curriculumId),
        fetchSkills(),
        fetchIndustryRoles()
      ]);
      setSemesters(semesterData);
      setSkills(skillData);
      setRoles(roleData);
    } catch (err) {
      toast.error('Failed to load curriculum context for simulation.');
    } finally {
      setLoadingContext(false);
    }
  }, [curriculumId]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const allCourses = semesters.flatMap((s) => s.courses.map((c) => ({ ...c, semesterId: s._id })));

  function handleAddOperation(op) {
    setOperations((prev) => [...prev, op]);
  }

  function handleRemoveOperation(index) {
    setOperations((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleRunSimulation() {
    if (operations.length === 0) {
      toast.error('Add at least one proposed change first.');
      return;
    }
    setRunning(true);
    setError(null);
    setStaleError(false);
    setResult(null);
    setApplied(false);
    try {
      const payload = operations.map((op) => ({ type: op.type, payload: op.payload }));
      const data = await createSimulation(curriculumId, payload, selectedRoleSlug);
      setResult(data);
    } catch (err) {
      const message = err?.response?.data?.error?.message || 'Failed to run simulation.';
      const details = err?.response?.data?.error?.details;
      setError(details ? `${message} (${details.map((d) => d.message).join('; ')})` : message);
    } finally {
      setRunning(false);
    }
  }

  async function handleApply() {
    if (!result) return;
    setApplying(true);
    try {
      await applySimulation(result.simulationId);
      setApplied(true);
      toast.success('Simulation changes applied to the curriculum.');
    } catch (err) {
      if (err?.response?.status === 409) {
        setStaleError(true);
      } else {
        toast.error(err?.response?.data?.error?.message || 'Failed to apply simulation.');
      }
    } finally {
      setApplying(false);
    }
  }

  async function handleDiscard() {
    if (!result) return;
    setDiscarding(true);
    try {
      await discardSimulation(result.simulationId);
      toast.success('Simulation discarded. The curriculum was not modified.');
      setResult(null);
      setOperations([]);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to discard simulation.');
    } finally {
      setDiscarding(false);
    }
  }

  if (loadingContext) {
    return <div className="flex h-screen items-center justify-center text-sm text-slate-400">Loading simulator…</div>;
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <header className="mb-6">
        <h1 className="text-lg font-semibold text-slate-900">What-If Curriculum Simulator</h1>
        <p className="text-xs text-slate-500">
          Preview proposed changes safely — nothing is saved until you click Apply Changes.
        </p>
      </header>

      <div className="mb-6">
        <RoleSelector roles={roles} selectedSlug={selectedRoleSlug} onChange={setSelectedRoleSlug} />
        <p className="mt-1 text-xs text-slate-400">Optional — select a role to also preview Industry Alignment impact.</p>
      </div>

      <div className="mb-6">
        <SimulationBuilder
          semesters={semesters}
          allCourses={allCourses}
          skills={skills}
          operations={operations}
          onAddOperation={handleAddOperation}
          onRemoveOperation={handleRemoveOperation}
        />
      </div>

      <div className="mb-6">
        <Button onClick={handleRunSimulation} disabled={running || operations.length === 0}>
          {running ? 'Running Simulation…' : 'Run Simulation'}
        </Button>
      </div>

      {error && <p className="mb-6 text-sm text-red-600">{error}</p>}

      {result && !applied && (
        <>
          <div className="mb-6">
            <SimulationSummary result={result} onApply={handleApply} onDiscard={handleDiscard} applying={applying} discarding={discarding} />
          </div>

          {staleError && (
            <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
              The curriculum has changed since this simulation was created. Please run the simulation again before applying.
            </div>
          )}

          <div className="rounded-lg border border-slate-200 p-5">
            <AnalysisDiff changes={result.changes} afterIndustry={result.after.industry} />
          </div>
        </>
      )}

      {applied && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-6 text-center text-sm text-green-700">
          <p className="font-medium">Simulation changes applied successfully.</p>
          <p className="mt-1">Visit the Builder, Linter, Health, or Industry pages to see the updated curriculum.</p>
        </div>
      )}
    </main>
  );
}
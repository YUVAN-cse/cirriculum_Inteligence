'use client';

import { useEffect, useState } from 'react';
import CurriculumCard from '@/components/dashboard/CurriculumCard';
import CreateCurriculumForm from '@/components/dashboard/CreateCurriculumForm';
import { fetchCurricula } from '@/lib/api/curricula';

export default function DashboardPage() {
  const [curricula, setCurricula] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadCurricula();
  }, []);

  async function loadCurricula() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCurricula();
      setCurricula(data);
    } catch (err) {
      setError('Could not reach the backend. Is the server running on port 5000?');
    } finally {
      setLoading(false);
    }
  }

  function handleCreated(newCurriculum) {
    setCurricula((prev) => [newCurriculum, ...prev]);
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Curriculum Intelligence Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Milestone 1 — curricula, versions, and sample data live end-to-end from MongoDB to this page.
        </p>
      </header>

      <section className="mb-10">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-slate-500">Create a curriculum</h2>
        <CreateCurriculumForm onCreated={handleCreated} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-slate-500">
          Curricula ({curricula.length})
        </h2>

        {loading && <p className="text-sm text-slate-500">Loading curricula…</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {!loading && !error && curricula.length === 0 && (
          <p className="text-sm text-slate-500">No curricula yet. Run the seed script or create one above.</p>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {curricula.map((curriculum) => (
            <CurriculumCard key={curriculum._id} curriculum={curriculum} />
          ))}
        </div>
      </section>
    </main>
  );
}
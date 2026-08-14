'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import ReactFlow, { Background, Controls, MiniMap, ReactFlowProvider, useReactFlow } from 'reactflow';
import 'reactflow/dist/style.css';
import { fetchGraph } from '@/lib/api/graph';
import { nodeTypes } from '@/components/graph/nodeTypes';
import GraphFilters from '@/components/graph/GraphFilters';
import GraphSearch from '@/components/graph/GraphSearch';
import NodeDetailsPanel from '@/components/graph/NodeDetailsPanel';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';

const DEFAULT_VISIBLE_TYPES = new Set(['course', 'skill']);

const MINIMAP_COLORS = {
  course: '#60a5fa',
  skill: '#4ade80',
  module: '#c084fc',
  topic: '#94a3b8',
  learningOutcome: '#fbbf24',
  assessment: '#f87171',
  semester: '#94a3b8',
  curriculum: '#0f172a'
};

function GraphInner() {
  const { curriculumId } = useParams();
  const { fitView } = useReactFlow();

  const [rawGraph, setRawGraph] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [visibleTypes, setVisibleTypes] = useState(DEFAULT_VISIBLE_TYPES);
  const [showPrerequisites, setShowPrerequisites] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [positions, setPositions] = useState({});

  const loadGraph = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchGraph(curriculumId);
      setRawGraph(data);
    } catch (err) {
      if (err?.response?.status === 404) {
        setError('This curriculum could not be found.');
      } else {
        setError('Failed to load the knowledge graph. Is the server running?');
      }
    } finally {
      setLoading(false);
    }
  }, [curriculumId]);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  const allNodes = rawGraph?.nodes || [];
  const allEdges = rawGraph?.edges || [];
  const hasAnyRelationships = allEdges.length > 0;

  function toggleType(type) {
    setVisibleTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  function showAll() {
    setVisibleTypes(
      new Set(['curriculum', 'semester', 'course', 'skill', 'module', 'topic', 'learningOutcome', 'assessment'])
    );
    setShowPrerequisites(true);
  }

  function togglePrerequisites() {
    setShowPrerequisites((v) => !v);
  }

  const filteredNodes = useMemo(() => allNodes.filter((n) => visibleTypes.has(n.type)), [allNodes, visibleTypes]);
  const filteredNodeIds = useMemo(() => new Set(filteredNodes.map((n) => n.id)), [filteredNodes]);

  const filteredEdges = useMemo(
    () =>
      allEdges.filter(
        (e) =>
          filteredNodeIds.has(e.source) &&
          filteredNodeIds.has(e.target) &&
          (e.type !== 'PREREQUISITE' || showPrerequisites)
      ),
    [allEdges, filteredNodeIds, showPrerequisites]
  );

  useEffect(() => {
    if (selectedNodeId && !filteredNodeIds.has(selectedNodeId)) {
      setSelectedNodeId(null);
    }
  }, [filteredNodeIds, selectedNodeId]);

  const searchMatchIds = useMemo(() => {
    if (!searchTerm.trim()) return new Set();
    const term = searchTerm.trim().toLowerCase();
    return new Set(filteredNodes.filter((n) => (n.data.label || '').toLowerCase().includes(term)).map((n) => n.id));
  }, [filteredNodes, searchTerm]);

  const highlightSet = useMemo(() => {
    const neighborsOf = (id) => {
      const set = new Set([id]);
      filteredEdges.forEach((e) => {
        if (e.source === id) set.add(e.target);
        if (e.target === id) set.add(e.source);
      });
      return set;
    };

    if (selectedNodeId) return neighborsOf(selectedNodeId);
    if (searchMatchIds.size > 0) {
      const set = new Set();
      searchMatchIds.forEach((id) => neighborsOf(id).forEach((n) => set.add(n)));
      return set;
    }
    return null;
  }, [selectedNodeId, searchMatchIds, filteredEdges]);

  const displayNodes = useMemo(
    () =>
      filteredNodes.map((n) => ({
        ...n,
        position: positions[n.id] || n.position,
        selected: n.id === selectedNodeId,
        data: {
          ...n.data,
          highlighted: highlightSet ? highlightSet.has(n.id) && n.id !== selectedNodeId : false,
          dimmed: highlightSet ? !highlightSet.has(n.id) : false
        }
      })),
    [filteredNodes, positions, selectedNodeId, highlightSet]
  );

  const displayEdges = useMemo(
    () =>
      filteredEdges.map((e) => {
        const active = !highlightSet || (highlightSet.has(e.source) && highlightSet.has(e.target));
        return {
          ...e,
          type: 'default',
          data: { relationship: e.type },
          animated: e.type === 'PREREQUISITE' && active,
          style: {
            stroke: active ? '#334155' : '#e2e8f0',
            strokeWidth: active ? 2 : 1,
            opacity: active ? 1 : 0.4
          },
          labelStyle: { fontSize: 10, fill: '#64748b' }
        };
      }),
    [filteredEdges, highlightSet]
  );

  const selectedNode = filteredNodes.find((n) => n.id === selectedNodeId) || null;

  function handleNodeClick(event, node) {
    setSelectedNodeId(node.id);
  }

  function handlePaneClick() {
    setSelectedNodeId(null);
  }

  function handleNodeDragStop(event, node) {
    setPositions((prev) => ({ ...prev, [node.id]: node.position }));
  }

  function handleReset() {
    setVisibleTypes(DEFAULT_VISIBLE_TYPES);
    setShowPrerequisites(true);
    setSearchTerm('');
    setSelectedNodeId(null);
    setPositions({});
    setTimeout(() => fitView({ padding: 0.2 }), 50);
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-400">Loading knowledge graph…</div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-slate-500">
        <p>{error}</p>
        <Button size="sm" variant="outline" onClick={loadGraph}>
          Try again
        </Button>
      </div>
    );
  }

  if (!hasAnyRelationships) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-sm text-slate-500">
        <p className="font-medium text-slate-700">No relationships have been defined yet.</p>
        <p>Add courses, skills or prerequisites in the Curriculum Builder to see them here.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2">
        <GraphSearch value={searchTerm} onChange={setSearchTerm} />
        <Button size="sm" variant="ghost" onClick={handleReset}>
          <RotateCcw size={14} className="mr-1" /> Reset View
        </Button>
      </div>
      <GraphFilters
        visibleTypes={visibleTypes}
        showPrerequisites={showPrerequisites}
        onToggleType={toggleType}
        onTogglePrereq={togglePrerequisites}
        onShowAll={showAll}
      />
      <div className="grid flex-1 grid-cols-[1fr_320px] overflow-hidden">
        <ReactFlow
          nodes={displayNodes}
          edges={displayEdges}
          nodeTypes={nodeTypes}
          onNodeClick={handleNodeClick}
          onPaneClick={handlePaneClick}
          onNodeDragStop={handleNodeDragStop}
          fitView
          minZoom={0.1}
          maxZoom={2}
        >
          <Background gap={20} />
          <Controls />
          <MiniMap nodeColor={(n) => MINIMAP_COLORS[n.type] || '#cbd5e1'} />
        </ReactFlow>
        <div className="border-l border-slate-200">
          <NodeDetailsPanel node={selectedNode} onClose={() => setSelectedNodeId(null)} />
        </div>
      </div>
    </div>
  );
}

export default function CurriculumGraphPage() {
  return (
    <main className="flex h-screen flex-col">
      <header className="border-b border-slate-200 px-6 py-3">
        <h1 className="text-lg font-semibold text-slate-900">Curriculum Knowledge Graph</h1>
        <p className="text-xs text-slate-500">
          Derived live from your curriculum data — nothing here is stored separately. Refresh after editing in the
          Builder to see changes.
        </p>
      </header>
      <div className="flex-1 overflow-hidden">
        <ReactFlowProvider>
          <GraphInner />
        </ReactFlowProvider>
      </div>
    </main>
  );
}
'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import ReactFlow, { Background, Controls, MiniMap, ReactFlowProvider, useReactFlow } from 'reactflow';
import 'reactflow/dist/style.css';
import { fetchGraph } from '@/lib/api/graph';
import { nodeTypes } from '@/components/graph/nodeTypes';
import GraphFilters from '@/components/graph/GraphFilters';
import GraphSearch from '@/components/graph/GraphSearch';
import NodeDetailsPanel from '@/components/graph/NodeDetailsPanel';
import { Button } from '@/components/ui/button';
import { RotateCcw, X } from 'lucide-react';

const DEFAULT_VISIBLE_TYPES = new Set(['course', 'skill']);
const ALL_TYPES = new Set(['curriculum', 'semester', 'course', 'skill', 'module', 'topic', 'learningOutcome', 'assessment']);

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
  const searchParams = useSearchParams();
  const { fitView } = useReactFlow();

  const initialFocusIds = useMemo(() => {
    const raw = searchParams.get('focus');
    return raw ? raw.split(',').filter(Boolean) : [];
  }, [searchParams]);

  const [rawGraph, setRawGraph] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [visibleTypes, setVisibleTypes] = useState(DEFAULT_VISIBLE_TYPES);
  const [showPrerequisites, setShowPrerequisites] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [positions, setPositions] = useState({});
  const [focusIds, setFocusIds] = useState(initialFocusIds);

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

  // If we arrived with a focus (e.g. from "View in Graph" on a linter
  // finding), make sure every relevant node type is visible so the focused
  // entities actually render, regardless of the default filter set.
  useEffect(() => {
    if (initialFocusIds.length > 0) {
      setVisibleTypes(new Set(ALL_TYPES));
      setShowPrerequisites(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    setVisibleTypes(new Set(ALL_TYPES));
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
    const neighborsOfMany = (ids) => {
      const set = new Set(ids);
      filteredEdges.forEach((e) => {
        if (set.has(e.source)) set.add(e.target);
        if (set.has(e.target)) set.add(e.source);
      });
      return set;
    };

    if (selectedNodeId) return neighborsOfMany([selectedNodeId]);
    if (searchMatchIds.size > 0) return neighborsOfMany(Array.from(searchMatchIds));

    if (focusIds.length > 0) {
      const validFocusIds = focusIds.filter((id) => filteredNodeIds.has(id));
      if (validFocusIds.length > 0) return neighborsOfMany(validFocusIds);
    }

    return null;
  }, [selectedNodeId, searchMatchIds, focusIds, filteredEdges, filteredNodeIds]);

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
  const activeFocusCount = focusIds.filter((id) => filteredNodeIds.has(id)).length;

  // Once the graph has loaded and the focused nodes are on screen, frame
  // them so the user doesn't have to hunt for what the linter pointed at.
  useEffect(() => {
    if (!loading && focusIds.length > 0 && filteredNodes.length > 0) {
      const focusedNodes = filteredNodes.filter((n) => focusIds.includes(n.id));
      if (focusedNodes.length > 0) {
        setTimeout(() => fitView({ padding: 0.3, nodes: focusedNodes }), 50);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, filteredNodes.length]);

  function handleNodeClick(event, node) {
    setSelectedNodeId(node.id);
  }

  function handlePaneClick() {
    setSelectedNodeId(null);
    setFocusIds([]);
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
    setFocusIds([]);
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
      {activeFocusCount > 0 && (
        <div className="flex items-center justify-between border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
          <span>Highlighting {activeFocusCount} entit{activeFocusCount === 1 ? 'y' : 'ies'} from the linter.</span>
          <button
            onClick={() => setFocusIds([])}
            className="flex items-center gap-1 rounded px-2 py-0.5 hover:bg-amber-100"
          >
            <X size={12} /> Clear
          </button>
        </div>
      )}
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
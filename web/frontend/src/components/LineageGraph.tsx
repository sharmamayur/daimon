import { useCallback, useEffect, useMemo, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  type Node,
  type Edge,
  type Connection,
} from "reactflow";
import dagre from "@dagrejs/dagre";
import "reactflow/dist/style.css";

import { TableNode, type TableNodeData } from "./TableNode";
import { ImpactPanel } from "./ImpactPanel";
import { fetchLineage } from "../lib/api";

const nodeTypes = { table: TableNode };

const NODE_WIDTH = 220;
const NODE_HEIGHT = 90;

function layoutGraph(nodes: Node[], edges: Edge[]): { nodes: Node[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "LR", nodesep: 60, ranksep: 100 });

  nodes.forEach((n) => g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT }));
  edges.forEach((e) => g.setEdge(e.source, e.target));

  dagre.layout(g);

  return {
    nodes: nodes.map((n) => {
      const pos = g.node(n.id);
      return { ...n, position: { x: pos.x - NODE_WIDTH / 2, y: pos.y - NODE_HEIGHT / 2 } };
    }),
    edges,
  };
}

type Props = {
  search: string;
};

export function LineageGraph({ search }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (table?: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLineage(table);
      const rawNodes: Node<TableNodeData>[] = data.nodes.map((n: TableNodeData & { id: number }) => ({
        id: String(n.id),
        type: "table",
        position: { x: 0, y: 0 },
        data: n,
        selected: false,
      }));
      const rawEdges: Edge[] = data.edges.map((e: { id: number; upstream_id: number; downstream_id: number }) => ({
        id: String(e.id),
        source: String(e.upstream_id),
        target: String(e.downstream_id),
        animated: false,
        style: { stroke: "#94a3b8" },
      }));

      const laid = layoutGraph(rawNodes, rawEdges);
      setNodes(laid.nodes);
      setEdges(laid.edges);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load lineage");
    } finally {
      setLoading(false);
    }
  }, [setNodes, setEdges]);

  useEffect(() => {
    load(search || undefined);
  }, [search, load]);

  const onConnect = useCallback((c: Connection) => setEdges((eds) => addEdge(c, eds)), [setEdges]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId) ?? null,
    [nodes, selectedId]
  );

  return (
    <div className="flex h-full">
      <div className="flex-1 relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-10 bg-white/60">
            <span className="text-sm text-slate-500">Loading...</span>
          </div>
        )}
        {error && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-50 text-red-700 text-sm px-4 py-2 rounded shadow z-10">
            {error}
          </div>
        )}
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          onNodeClick={(_, node) => setSelectedId(node.id)}
          onPaneClick={() => setSelectedId(null)}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap nodeColor={() => "#6366f1"} />
        </ReactFlow>
      </div>

      {selectedNode && (
        <ImpactPanel
          table={`${selectedNode.data.database_name}.${selectedNode.data.schema_name}.${selectedNode.data.table_name}`}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

import { Handle, Position, type NodeProps } from "reactflow";

export type TableNodeData = {
  database_name: string;
  schema_name: string;
  table_name: string;
  total_queries: number;
  total_users: number;
  users: Array<{
    user_name: string;
    access_type: "read" | "write";
    query_count: number;
    team: string | null;
  }>;
};

export function TableNode({ data, selected }: NodeProps<TableNodeData>) {
  const readers = data.users.filter((u) => u.access_type === "read");
  const writers = data.users.filter((u) => u.access_type === "write");

  const uniqueReaders = new Set(readers.map((u) => u.user_name)).size;
  const uniqueWriters = new Set(writers.map((u) => u.user_name)).size;

  const intensity = Math.min(data.total_queries / 100, 1);
  const bg = selected
    ? "bg-indigo-50 border-indigo-500"
    : "bg-white border-slate-200 hover:border-slate-400";

  return (
    <>
      <Handle type="target" position={Position.Left} className="!bg-slate-400" />

      <div
        className={`rounded-lg border-2 shadow-sm px-4 py-3 min-w-[200px] transition-colors ${bg}`}
        style={{ borderLeftWidth: 4, borderLeftColor: `rgba(99,102,241,${0.3 + intensity * 0.7})` }}
      >
        <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">
          {data.database_name}.{data.schema_name}
        </p>
        <p className="text-sm font-semibold text-slate-800 mt-0.5">{data.table_name}</p>

        <div className="flex gap-2 mt-2">
          {uniqueReaders > 0 && (
            <span className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-700 rounded px-1.5 py-0.5">
              <span className="font-medium">{uniqueReaders}</span> readers
            </span>
          )}
          {uniqueWriters > 0 && (
            <span className="inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-700 rounded px-1.5 py-0.5">
              <span className="font-medium">{uniqueWriters}</span> writers
            </span>
          )}
        </div>

        {data.total_queries > 0 && (
          <p className="text-[10px] text-slate-400 mt-1">{data.total_queries.toLocaleString()} queries</p>
        )}
      </div>

      <Handle type="source" position={Position.Right} className="!bg-slate-400" />
    </>
  );
}

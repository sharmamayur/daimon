import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { fetchImpact } from "../lib/api";

type User = {
  user_name: string;
  access_type: "read" | "write";
  query_count: number;
  team: string | null;
};

type AffectedTable = {
  id: number;
  database_name: string;
  schema_name: string;
  table_name: string;
  depth: number;
  reader_count: number;
  writer_count: number;
  total_queries: number;
  users: User[];
};

type ImpactResult = {
  source: string;
  summary: { total_tables: number; total_users: number; total_teams: number };
  affected_tables: AffectedTable[];
};

type Props = {
  table: string;
  onClose: () => void;
};

export function ImpactPanel({ table, onClose }: Props) {
  const [result, setResult] = useState<ImpactResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchImpact(table)
      .then(setResult)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [table]);

  return (
    <div className="w-96 border-l border-slate-200 bg-white flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Impact analysis</p>
          <p className="text-sm font-semibold text-slate-800 mt-0.5 truncate">{table}</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 ml-2">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading && <p className="text-sm text-slate-400">Loading impact...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {result && (
          <>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { label: "Tables", value: result.summary.total_tables },
                { label: "Users", value: result.summary.total_users },
                { label: "Teams", value: result.summary.total_teams },
              ].map(({ label, value }) => (
                <div key={label} className="bg-slate-50 rounded-lg px-3 py-2 text-center">
                  <p className="text-xl font-bold text-indigo-600">{value}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            {result.affected_tables.length === 0 ? (
              <p className="text-sm text-slate-400">No downstream tables found.</p>
            ) : (
              <div className="space-y-3">
                {result.affected_tables.map((t) => (
                  <div key={t.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-[10px] text-slate-400">{t.database_name}.{t.schema_name}</p>
                        <p className="text-sm font-semibold text-slate-800">{t.table_name}</p>
                      </div>
                      <span className="text-[10px] bg-slate-100 text-slate-500 rounded px-1.5 py-0.5">
                        depth {t.depth}
                      </span>
                    </div>

                    <div className="flex gap-2 mt-2">
                      {t.reader_count > 0 && (
                        <span className="text-xs bg-blue-50 text-blue-700 rounded px-1.5 py-0.5">
                          {t.reader_count} readers
                        </span>
                      )}
                      {t.writer_count > 0 && (
                        <span className="text-xs bg-amber-50 text-amber-700 rounded px-1.5 py-0.5">
                          {t.writer_count} writers
                        </span>
                      )}
                    </div>

                    {t.users.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {t.users.slice(0, 5).map((u, i) => (
                          <li key={i} className="flex items-center justify-between text-xs text-slate-600">
                            <span className="truncate">{u.user_name}</span>
                            <div className="flex items-center gap-1 ml-2 shrink-0">
                              {u.team && (
                                <span className="bg-indigo-50 text-indigo-600 rounded px-1">{u.team}</span>
                              )}
                              <span className={u.access_type === "write" ? "text-amber-600" : "text-blue-600"}>
                                {u.access_type}
                              </span>
                            </div>
                          </li>
                        ))}
                        {t.users.length > 5 && (
                          <li className="text-xs text-slate-400">+{t.users.length - 5} more</li>
                        )}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

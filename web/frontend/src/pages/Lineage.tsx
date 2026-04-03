import { useState } from "react";
import { LineageGraph } from "../components/LineageGraph";
import { Search } from "lucide-react";

export function LineagePage() {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3">
        <h1 className="text-sm font-semibold text-slate-700 shrink-0">Lineage Explorer</h1>
        <form
          className="flex items-center gap-2 flex-1 max-w-md"
          onSubmit={(e) => { e.preventDefault(); setSearch(query.trim()); }}
        >
          <div className="relative flex-1">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-400"
              placeholder="DB.SCHEMA.TABLE"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            Search
          </button>
          {search && (
            <button
              type="button"
              className="text-xs text-slate-400 hover:text-slate-600"
              onClick={() => { setQuery(""); setSearch(""); }}
            >
              Clear
            </button>
          )}
        </form>
      </div>
      <div className="flex-1 overflow-hidden">
        <LineageGraph search={search} />
      </div>
    </div>
  );
}

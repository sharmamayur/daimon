import { useState } from "react";
import { GitBranch, Users } from "lucide-react";
import { LineagePage } from "./pages/Lineage";
import { TeamsPage } from "./pages/Teams";

type Page = "lineage" | "teams";

const NAV: { id: Page; label: string; icon: React.ReactNode }[] = [
  { id: "lineage", label: "Lineage", icon: <GitBranch size={16} /> },
  { id: "teams",   label: "Teams",   icon: <Users size={16} /> },
];

export default function App() {
  const [page, setPage] = useState<Page>("lineage");

  return (
    <div className="flex h-screen bg-white text-slate-900">
      {/* Sidebar */}
      <nav className="w-48 border-r border-slate-200 flex flex-col py-4 px-3 shrink-0">
        <div className="flex items-center gap-2 px-2 mb-6">
          <span className="text-indigo-600 font-bold text-lg">Daimon</span>
        </div>
        <div className="space-y-1">
          {NAV.map(({ id, label, icon }) => (
            <button
              key={id}
              onClick={() => setPage(id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                page === id
                  ? "bg-indigo-50 text-indigo-700 font-medium"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
      </nav>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {page === "lineage" && <LineagePage />}
        {page === "teams"   && <TeamsPage />}
      </main>
    </div>
  );
}

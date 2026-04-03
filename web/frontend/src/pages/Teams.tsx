import { useEffect, useState } from "react";
import { Trash2, Plus } from "lucide-react";
import { fetchTeams, createTeam, deleteTeam } from "../lib/api";

type Team = {
  id: number;
  name: string;
  users: string[];
};

export function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [name, setName] = useState("");
  const [usersRaw, setUsersRaw] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    fetchTeams().then(setTeams).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const users = usersRaw.split(",").map((u) => u.trim()).filter(Boolean);
    await createTeam(name.trim(), users);
    setName("");
    setUsersRaw("");
    load();
  };

  const handleDelete = async (id: number) => {
    await deleteTeam(id);
    load();
  };

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <h1 className="text-lg font-semibold text-slate-800 mb-6">Teams</h1>

      <form onSubmit={handleCreate} className="flex gap-2 mb-8">
        <input
          className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-400"
          placeholder="Team name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-400"
          placeholder="Users (comma-separated)"
          value={usersRaw}
          onChange={(e) => setUsersRaw(e.target.value)}
        />
        <button
          type="submit"
          className="px-3 py-2 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700 flex items-center gap-1"
        >
          <Plus size={14} /> Add
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-400">Loading...</p>
      ) : teams.length === 0 ? (
        <p className="text-sm text-slate-400">No teams yet. Add one above or run <code>daimon seed-teams teams.yml</code>.</p>
      ) : (
        <div className="space-y-3">
          {teams.map((t) => (
            <div key={t.id} className="flex items-start justify-between rounded-lg border border-slate-200 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">{t.name}</p>
                {t.users.length > 0 ? (
                  <p className="text-xs text-slate-500 mt-1">{t.users.join(", ")}</p>
                ) : (
                  <p className="text-xs text-slate-400 mt-1">No users</p>
                )}
              </div>
              <button
                onClick={() => handleDelete(t.id)}
                className="text-slate-400 hover:text-red-500 ml-4 mt-0.5"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

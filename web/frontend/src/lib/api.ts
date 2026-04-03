const BASE = "";

export async function fetchLineage(table?: string, depth = 3) {
  const params = new URLSearchParams();
  if (table) params.set("table", table);
  params.set("depth", String(depth));
  const res = await fetch(`${BASE}/api/lineage?${params}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchImpact(table: string, depth = 5) {
  const params = new URLSearchParams({ table, depth: String(depth) });
  const res = await fetch(`${BASE}/api/impact?${params}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchTeams() {
  const res = await fetch(`${BASE}/api/teams`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function createTeam(name: string, users: string[]) {
  const res = await fetch(`${BASE}/api/teams`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, users }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function deleteTeam(id: number) {
  const res = await fetch(`${BASE}/api/teams/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(await res.text());
}

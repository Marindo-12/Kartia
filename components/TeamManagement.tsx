"use client";

import { useState, useEffect } from "react";

type Team = {
  id: string;
  name: string;
  description: string | null;
  type: string;
  leaderId: string;
  leader: { id: string; name: string; email: string };
  members: Array<{ userId: string; role: string; user: { id: string; name: string; email: string; role: string } }>;
  points: number;
  createdAt: string;
};

type User = { id: string; name: string; email: string; role: string };

export function TeamManagement() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "", type: "CLUB", leaderId: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const teamTypes = ["CLUB", "CLASS", "PROJECT_GROUP", "HOUSE"];

  const fetchData = async () => {
    setLoading(true);
    try {
      const [teamsRes, usersRes] = await Promise.all([
        fetch("/api/admin/teams"),
        fetch("/api/admin/users"),
      ]);
      const teamsData = await teamsRes.json();
      const usersData = await usersRes.json();
      setTeams(teamsData.teams || []);
      setUsers(usersData.users || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const url = editingId ? `/api/admin/teams/${editingId}` : "/api/admin/teams";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setMessage(editingId ? "Team updated." : "Team created.");
      setShowCreate(false);
      setEditingId(null);
      setFormData({ name: "", description: "", type: "CLUB", leaderId: "" });
      fetchData();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (team: Team) => {
    setFormData({ name: team.name, description: team.description || "", type: team.type, leaderId: team.leaderId });
    setEditingId(team.id);
    setShowCreate(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setShowCreate(false);
    setFormData({ name: "", description: "", type: "CLUB", leaderId: "" });
  };

  const deleteTeam = async (id: string) => {
    if (!confirm("Delete this team?")) return;
    try {
      const res = await fetch(`/api/admin/teams/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const addMember = async (teamId: string, userId: string) => {
    try {
      const res = await fetch(`/api/admin/teams/${teamId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error("Failed");
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const removeMember = async (teamId: string, userId: string) => {
    try {
      const res = await fetch(`/api/admin/teams/${teamId}/members`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error("Failed");
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-700 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Teams / Clubs</h2>
        <button
          onClick={() => { setShowCreate(true); setEditingId(null); setFormData({ name: "", description: "", type: "CLUB", leaderId: "" }); }}
          className="px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700"
        >
          + Add Team
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleSubmit} className="p-4 border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-700/50 space-y-4">
          <h3 className="font-medium text-zinc-900 dark:text-white">{editingId ? "Edit Team" : "Create Team"}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <input
              name="name" required maxLength={120} placeholder="Team name"
              value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
            />
            <select
              name="type" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}
              className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
            >
              {teamTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select
              name="leaderId" required value={formData.leaderId} onChange={e => setFormData({ ...formData, leaderId: e.target.value })}
              className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
            >
              <option value="">Select Leader</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
            </select>
          </div>
          <textarea
            name="description" placeholder="Description (optional)"
            value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })}
            className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
            rows={2}
          />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50">
              {busy ? "Saving…" : editingId ? "Update" : "Create"}
            </button>
            <button type="button" onClick={cancelEdit} className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700">Cancel</button>
          </div>
          {message && <p className="text-sm text-zinc-600 dark:text-zinc-400">{message}</p>}
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-700/50 border-b border-zinc-200 dark:border-zinc-700">
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Team</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Type</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Leader</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Members</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Points</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
            {teams.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400">No teams yet</td></tr>
            ) : (
              teams.map(team => (
                <tr key={team.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900 dark:text-white">{team.name}</p>
                    {team.description && <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-xs">{team.description}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-full text-xs bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">{team.type}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{team.leader.name}</td>
                  <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{team.members.length}</td>
                  <td className="px-4 py-3 text-sm font-medium text-zinc-900 dark:text-white">{team.points}</td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex items-center gap-1">
                      <button onClick={() => startEdit(team)} className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">Edit</button>
                      <button onClick={() => deleteTeam(team.id)} className="text-red-600 hover:text-red-700 dark:text-red-400">Delete</button>
                    </div>
                    {team.members.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {team.members.map(m => (
                          <span key={m.userId} className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-700 rounded text-xs flex items-center gap-1">
                            {m.user.name} <span className="text-zinc-500 dark:text-zinc-400">({m.role})</span>
                            {m.role !== "LEADER" && <button onClick={() => removeMember(team.id, m.userId)} className="text-red-500 hover:text-red-600 text-[10px]">×</button>}
                          </span>
                        ))}
                        <select
                          onChange={e => e.target.value && addMember(team.id, e.target.value)}
                          className="px-2 py-0.5 border border-zinc-300 dark:border-zinc-600 rounded bg-white dark:bg-zinc-700 text-xs"
                        >
                          <option value="">+ Add member</option>
                          {users.filter(u => !team.members.some(m => m.userId === u.id)).map(u => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
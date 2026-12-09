"use client";

import { useState, useEffect } from "react";

type UserLevelConfig = {
  level: "BRONZE" | "SILVER" | "GOLD";
  minMeritScore: number;
  maxMeritScore: number | null;
  perks: Record<string, unknown> | null;
  badgeUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export function UserLevelConfigManagement() {
  const [configs, setConfigs] = useState<UserLevelConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingLevel, setEditingLevel] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    level: "BRONZE" as "BRONZE" | "SILVER" | "GOLD",
    minMeritScore: 0,
    maxMeritScore: "",
    perks: "",
    badgeUrl: "",
  });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const levels = ["BRONZE", "SILVER", "GOLD"] as const;

  const fetchConfigs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/user-level-config");
      const data = await res.json();
      setConfigs(data.configs || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchConfigs(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const isEdit = editingLevel !== null;
      const url = isEdit ? `/api/admin/user-level-config/${editingLevel}` : "/api/admin/user-level-config";
      const method = isEdit ? "PATCH" : "POST";

      const body = {
        ...formData,
        maxMeritScore: formData.maxMeritScore ? parseInt(formData.maxMeritScore) : null,
        perks: formData.perks ? JSON.parse(formData.perks) : null,
      };

      if (!isEdit) body.level = formData.level;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setMessage(isEdit ? "Level updated." : "Level created.");
      setEditingLevel(null);
      setFormData({ level: "BRONZE", minMeritScore: 0, maxMeritScore: "", perks: "", badgeUrl: "" });
      fetchConfigs();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (config: UserLevelConfig) => {
    setFormData({
      level: config.level,
      minMeritScore: config.minMeritScore,
      maxMeritScore: config.maxMeritScore?.toString() || "",
      perks: config.perks ? JSON.stringify(config.perks, null, 2) : "",
      badgeUrl: config.badgeUrl || "",
    });
    setEditingLevel(config.level);
  };

  const cancelEdit = () => {
    setEditingLevel(null);
    setFormData({ level: "BRONZE", minMeritScore: 0, maxMeritScore: "", perks: "", badgeUrl: "" });
  };

  const deleteConfig = async (level: string) => {
    if (!confirm(`Delete ${level} level config?`)) return;
    try {
      const res = await fetch(`/api/admin/user-level-config/${level}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      fetchConfigs();
    } catch (e) {
      console.error(e);
    }
  };

  const levelColors: Record<string, string> = {
    BRONZE: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    SILVER: "bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300",
    GOLD: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  };

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-700 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">User Level Configuration</h2>
        <button
          onClick={() => { setEditingLevel(null); setFormData({ level: "BRONZE", minMeritScore: 0, maxMeritScore: "", perks: "", badgeUrl: "" }); }}
          className="px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700"
        >
          + Add Level Config
        </button>
      </div>

      {editingLevel && (
        <form onSubmit={handleSubmit} className="p-4 border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-700/50 space-y-4">
          <h3 className="font-medium text-zinc-900 dark:text-white">{editingLevel ? "Edit" : "Create"} Level Config</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {!editingLevel && (
              <select
                value={formData.level}
                onChange={e => setFormData({ ...formData, level: e.target.value as "BRONZE" | "SILVER" | "GOLD" })}
                className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
              >
                {levels.filter(l => !configs.some(c => c.level === l)).map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            )}
            <input
              type="number" min={0} required
              value={formData.minMeritScore}
              onChange={e => setFormData({ ...formData, minMeritScore: parseInt(e.target.value) })}
              placeholder="Min merit score"
              className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
            />
            <input
              type="number" min={0}
              value={formData.maxMeritScore}
              onChange={e => setFormData({ ...formData, maxMeritScore: e.target.value })}
              placeholder="Max merit score (optional)"
              className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
            />
            <input
              value={formData.badgeUrl}
              onChange={e => setFormData({ ...formData, badgeUrl: e.target.value })}
              placeholder="Badge URL (optional)"
              className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
            />
          </div>
          <textarea
            value={formData.perks}
            onChange={e => setFormData({ ...formData, perks: e.target.value })}
            placeholder='Perks JSON (e.g., {"storeDiscount": 0.1, "prioritySupport": true})'
            className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 font-mono text-sm"
            rows={3}
          />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50">
              {busy ? "Saving…" : editingLevel ? "Update" : "Create"}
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
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Level</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Min Merit</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Max Merit</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Perks</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Badge</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
            {configs.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400">No level configs yet</td></tr>
            ) : (
              configs.map(config => (
                <tr key={config.level} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${levelColors[config.level]}`}>{config.level}</span>
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-zinc-900 dark:text-white">{config.minMeritScore.toLocaleString()}</td>
                  <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400 font-mono">
                    {config.maxMeritScore ? config.maxMeritScore.toLocaleString() : "∞"}
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400 max-w-xs">
                    <pre className="font-mono text-xs whitespace-pre-wrap">{config.perks ? JSON.stringify(config.perks) : "—"}</pre>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {config.badgeUrl ? (
                      <a href={config.badgeUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">View</a>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex items-center gap-1">
                      <button onClick={() => startEdit(config)} className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">Edit</button>
                      <button onClick={() => deleteConfig(config.level)} className="text-red-600 hover:text-red-700 dark:text-red-400">Delete</button>
                    </div>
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
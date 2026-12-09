"use client";

import { useState, useEffect } from "react";

interface AuditLog {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  reason: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  actor: { id: string; name: string; email: string; role: string } | null;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function AuditLogsManagement() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, pageSize: 50, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ entityType: "", actorId: "", action: "" });
  const [entityTypes, setEntityTypes] = useState<string[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [actors, setActors] = useState<{ id: string; name: string; role: string }[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        pageSize: pagination.pageSize.toString(),
      });
      if (filters.entityType) params.set("entityType", filters.entityType);
      if (filters.actorId) params.set("actorId", filters.actorId);
      if (filters.action) params.set("action", filters.action);

      const res = await fetch(`/api/admin/audit-logs?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load logs");
      setLogs(data.logs as AuditLog[]);
      setPagination(data.pagination);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchFilterOptions = async () => {
    try {
      const res = await fetch("/api/admin/audit-logs?page=1&pageSize=1000");
      const data = await res.json();
      if (data.logs) {
        const logs = data.logs as AuditLog[];
        const types = [...new Set(logs.map((l) => l.entityType))].sort();
        const acts = [...new Set(logs.map((l) => l.action))].sort();
        const actrs = [...new Map(logs.map((l) => [l.actor?.id, l.actor])).values()].filter(Boolean) as { id: string; name: string; role: string }[];
        setEntityTypes(types);
        setActions(acts);
        setActors(actrs);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchLogs();
    fetchFilterOptions();
  }, [pagination.page, filters.entityType, filters.actorId, filters.action]);

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const getActionBadge = (action: string) => {
    const colors: Record<string, string> = {
      CREATE: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
      UPDATE: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
      DELETE: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
      BLOCK: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
      UNBLOCK: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
      APPROVE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
      REJECT: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
      REPLACE: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
      VERIFY: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    };
    const color = colors[action] || "bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300";
    return <span className={`inline-flex px-2 py-1 rounded-full text-xs ${color}`}>{action}</span>;
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleString();

  const formatJson = (obj: Record<string, unknown> | null) => {
    if (!obj) return "—";
    return JSON.stringify(obj, null, 2);
  };

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-700">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Audit Logs</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          View all administrative actions and system changes
        </p>
      </div>

      <div className="p-4 border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-700/50">
        <div className="grid gap-4 md:grid-cols-4">
          <select
            value={filters.entityType}
            onChange={(e) => handleFilterChange("entityType", e.target.value)}
            className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white text-sm"
          >
            <option value="">All Entity Types</option>
            {entityTypes.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          <select
            value={filters.action}
            onChange={(e) => handleFilterChange("action", e.target.value)}
            className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white text-sm"
          >
            <option value="">All Actions</option>
            {actions.map((action) => (
              <option key={action} value={action}>{action}</option>
            ))}
          </select>
          <select
            value={filters.actorId}
            onChange={(e) => handleFilterChange("actorId", e.target.value)}
            className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white text-sm"
          >
            <option value="">All Actors</option>
            {actors.map((actor) => (
              <option key={actor.id} value={actor.id}>{actor.name} ({actor.role})</option>
            ))}
          </select>
          <button
            onClick={() => {
              setFilters({ entityType: "", actorId: "", action: "" });
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            className="px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-600 text-sm"
          >
            Clear Filters
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-700/50 border-b border-zinc-200 dark:border-zinc-700">
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Time</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Actor</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Action</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Entity</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Reason</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400">
                  No audit logs found
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className={`hover:bg-zinc-50 dark:hover:bg-zinc-700/50 ${expandedId === log.id ? "bg-zinc-50 dark:bg-zinc-700/50" : ""}`}>
                  <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400 whitespace-nowrap">{formatDate(log.createdAt)}</td>
                  <td className="px-4 py-3 text-sm text-zinc-900 dark:text-white">
                    {log.actor ? (
                      <span className="flex items-center gap-1">
                        <span className="font-medium">{log.actor.name}</span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">({log.actor.role})</span>
                      </span>
                    ) : (
                      <span className="text-zinc-500 dark:text-zinc-400">System</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm">{getActionBadge(log.action)}</td>
                  <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                    <span className="font-medium">{log.entityType}</span>
                    <br />
                    <span className="text-xs font-mono text-zinc-400">{log.entityId.slice(0, 12)}…</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400 max-w-xs truncate" title={log.reason || "No reason provided"}>
                    {log.reason || "—"}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <button
                      onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                      className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 text-xs font-medium"
                    >
                      {expandedId === log.id ? "Hide" : "Show"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {logs.map((log) => (
        expandedId === log.id && (
          <tr key={`expanded-${log.id}`} className="bg-zinc-50 dark:bg-zinc-700/50 border-t border-zinc-200 dark:border-zinc-700">
            <td colSpan={6} className="p-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h4 className="font-medium text-zinc-900 dark:text-white mb-2">Old Values</h4>
                  <pre className="bg-zinc-100 dark:bg-zinc-900 p-3 rounded-lg text-xs overflow-auto max-h-64 text-zinc-700 dark:text-zinc-300">{formatJson(log.oldValues)}</pre>
                </div>
                <div>
                  <h4 className="font-medium text-zinc-900 dark:text-white mb-2">New Values</h4>
                  <pre className="bg-zinc-100 dark:bg-zinc-900 p-3 rounded-lg text-xs overflow-auto max-h-64 text-zinc-700 dark:text-zinc-300">{formatJson(log.newValues)}</pre>
                </div>
                <div className="md:col-span-2">
                  <h4 className="font-medium text-zinc-900 dark:text-white mb-2">Metadata</h4>
                  <div className="grid gap-2 md:grid-cols-4 text-sm">
                    <div><span className="text-zinc-500 dark:text-zinc-400">IP: </span><span className="font-mono">{log.ipAddress || "—"}</span></div>
                    <div><span className="text-zinc-500 dark:text-zinc-400">User Agent: </span><span className="font-mono truncate block">{log.userAgent || "—"}</span></div>
                    <div><span className="text-zinc-500 dark:text-zinc-400">Actor ID: </span><span className="font-mono">{log.actorId}</span></div>
                    <div><span className="text-zinc-500 dark:text-zinc-400">Log ID: </span><span className="font-mono">{log.id}</span></div>
                  </div>
                </div>
              </div>
            </td>
          </tr>
        )
      ))}

      <div className="p-4 border-t border-zinc-200 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Showing {(pagination.page - 1) * pagination.pageSize + 1} to {Math.min(pagination.page * pagination.pageSize, pagination.total)} of {pagination.total} logs
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page <= 1 || loading}
            className="px-3 py-1.5 border border-zinc-300 dark:border-zinc-600 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <button
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.totalPages || loading}
            className="px-3 py-1.5 border border-zinc-300 dark:border-zinc-600 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
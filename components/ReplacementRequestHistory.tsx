"use client";

import { useState } from "react";

interface ReplacementRequest {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reason: string | null;
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
  card: { id: string; uid: string };
  replacementCard: { id: string; uid: string } | null;
}

interface ReplacementRequestHistoryProps {
  requests: ReplacementRequest[];
}

export function ReplacementRequestHistory({ requests }: ReplacementRequestHistoryProps) {
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");

  const filteredRequests = filter === "ALL" ? requests : requests.filter((r) => r.status === filter);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <span className="inline-flex px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">Pending</span>;
      case "APPROVED":
        return <span className="inline-flex px-2 py-1 rounded-full text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">Approved</span>;
      case "REJECTED":
        return <span className="inline-flex px-2 py-1 rounded-full text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">Rejected</span>;
      default:
        return <span className="inline-flex px-2 py-1 rounded-full text-xs bg-zinc-100 text-zinc-700">{status}</span>;
    }
  };

  const formatDate = (dateStr: string | null) => dateStr ? new Date(dateStr).toLocaleString() : "—";

  if (requests.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-8 text-center">
        <p className="text-zinc-500 dark:text-zinc-400">No replacement requests found</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-700 flex flex-wrap items-center justify-between gap-4">
        <h3 className="font-semibold text-zinc-900 dark:text-white">Replacement Request History</h3>
        <div className="flex gap-2">
          {["ALL", "PENDING", "APPROVED", "REJECTED"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as typeof filter)}
              className={`px-3 py-1 text-xs rounded-full transition-colors ${
                filter === f
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-700/50 border-b border-zinc-200 dark:border-zinc-700">
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Card UID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Reason</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Requested</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Reviewed</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Replacement Card</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
            {filteredRequests.map((request) => (
              <tr key={request.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                <td className="px-4 py-3 text-sm font-mono text-zinc-600 dark:text-zinc-400">{request.card.uid}</td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400 max-w-xs truncate" title={request.reason || "No reason provided"}>
                  {request.reason || "—"}
                </td>
                <td className="px-4 py-3 text-sm">{getStatusBadge(request.status)}</td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{formatDate(request.createdAt)}</td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{formatDate(request.reviewedAt)}</td>
                <td className="px-4 py-3 text-sm">
                  {request.status === "APPROVED" && request.replacementCard ? (
                    <span className="font-mono text-green-700 dark:text-green-400">{request.replacementCard.uid}</span>
                  ) : request.status === "REJECTED" ? (
                    <span className="text-red-700 dark:text-red-400">Request rejected</span>
                  ) : (
                    <span className="text-zinc-500 dark:text-zinc-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredRequests.length === 0 && requests.length > 0 && (
        <div className="p-8 text-center text-zinc-500 dark:text-zinc-400">
          No {filter.toLowerCase()} requests
        </div>
      )}
    </div>
  );
}
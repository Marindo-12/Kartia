"use client";

import { useState } from "react";

interface ReplacementRequest {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reason: string | null;
  reviewNote: string | null;
  createdAt: string;
  card: {
    id: string;
    uid: string;
    user: { id: string; name: string; email: string };
  };
  requestedBy: { id: string; name: string; email: string; role: string };
  reviewedBy: { id: string; name: string } | null;
  replacementCard: { id: string; uid: string } | null;
}

interface ReplacementRequestsManagementProps {
  requests: ReplacementRequest[];
}

export function ReplacementRequestsManagement({ requests }: ReplacementRequestsManagementProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewAction, setReviewAction] = useState<"APPROVE" | "REJECT" | null>(null);
  const [replacementUid, setReplacementUid] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleReview = async (request: ReplacementRequest, action: "APPROVE" | "REJECT") => {
    setReviewingId(request.id);
    setReviewAction(action);
    setReplacementUid("");
    setReviewNote("");
    setError("");
  };

  const handleSubmit = async (request: ReplacementRequest) => {
    if (!reviewAction) return;
    if (reviewAction === "APPROVE" && !replacementUid.trim()) {
      setError("Replacement card UID is required");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/card-replacement-requests/${request.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: reviewAction,
          replacementCardUid: replacementUid.trim(),
          reviewNote: reviewNote.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not process request");
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not process request");
      setBusy(false);
    }
  };

  const pendingRequests = requests.filter((r) => r.status === "PENDING");
  const reviewedRequests = requests.filter((r) => r.status !== "PENDING");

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

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleString();

  if (requests.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-8 text-center">
        <p className="text-zinc-500 dark:text-zinc-400">No replacement requests found</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-700">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Card Replacement Requests</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          {pendingRequests.length} pending, {reviewedRequests.length} reviewed
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-700/50 border-b border-zinc-200 dark:border-zinc-700">
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Card UID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Student</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Requested By</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Reason</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Created</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
            {requests.map((request) => (
              <tr key={request.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                <td className="px-4 py-3 text-sm font-mono text-zinc-600 dark:text-zinc-400">{request.card.uid}</td>
                <td className="px-4 py-3 text-sm text-zinc-900 dark:text-white">{request.card.user.name}</td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                  {request.requestedBy.name} ({request.requestedBy.role})
                </td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400 max-w-xs truncate" title={request.reason || "No reason provided"}>
                  {request.reason || "—"}
                </td>
                <td className="px-4 py-3 text-sm">{getStatusBadge(request.status)}</td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{formatDate(request.createdAt)}</td>
                <td className="px-4 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    {request.status === "PENDING" && (
                      <>
                        <button
                          onClick={() => handleReview(request, "APPROVE")}
                          className="px-2 py-1 text-xs bg-green-100 text-green-700 hover:bg-green-200 rounded"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReview(request, "REJECT")}
                          className="px-2 py-1 text-xs bg-red-100 text-red-700 hover:bg-red-200 rounded"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {request.status === "APPROVED" && request.replacementCard && (
                      <span className="text-xs font-mono text-green-700 dark:text-green-400">Replaced: {request.replacementCard.uid}</span>
                    )}
                    {request.status === "REJECTED" && request.reviewNote && (
                      <span className="text-xs text-red-700 dark:text-red-400" title={request.reviewNote}>Rejected</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {reviewingId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">
              {reviewAction === "APPROVE" ? "Approve Replacement Request" : "Reject Replacement Request"}
            </h3>
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit(requests.find(r => r.id === reviewingId)!); }} className="space-y-4">
              {reviewAction === "APPROVE" && (
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Replacement Card UID *</label>
                  <input
                    type="text"
                    required
                    value={replacementUid}
                    onChange={(e) => setReplacementUid(e.target.value)}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                    placeholder="NFC card UID for replacement"
                    autoFocus
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Review Note</label>
                <textarea
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                  placeholder={reviewAction === "APPROVE" ? "Optional note about the approval" : "Reason for rejection (optional)"}
                />
              </div>
              {error && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
              <div className="flex gap-2 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => { setReviewingId(null); setReviewAction(null); setError(""); }}
                  className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className={`px-4 py-2 rounded-lg font-semibold ${
                    reviewAction === "APPROVE"
                      ? "bg-green-600 text-white hover:bg-green-700"
                      : "bg-red-600 text-white hover:bg-red-700"
                  } disabled:opacity-50`}
                >
                  {busy ? "Processing…" : reviewAction === "APPROVE" ? "Approve & Issue Card" : "Reject Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
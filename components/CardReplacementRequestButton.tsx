"use client";

import { useState } from "react";

export function CardReplacementRequestButton({ cardId, blocked, hasPendingRequest }: { cardId: string; blocked: boolean; hasPendingRequest?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [reason, setReason] = useState("");

  if (!blocked) return null;
  const pending = hasPendingRequest ?? false;

  async function requestReplacement() {
    if (busy) return;
    if (!reason.trim()) {
      setError("Please enter a reason for the replacement request");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/cards/${cardId}/replacement-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not request replacement");
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not request replacement");
      setBusy(false);
    }
  }

  if (pending) {
    return <span className="text-xs font-medium text-yellow-700 dark:text-yellow-300">Request pending review</span>;
  }

  return (
    <span className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() => setShowModal(true)}
        className="rounded-md border border-indigo-300 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 dark:border-indigo-900 dark:text-indigo-300 dark:hover:bg-indigo-950"
      >
        {busy ? "Requesting…" : "Request replacement"}
      </button>
      {error && <span role="alert" className="text-xs text-red-600">{error}</span>}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">Request Card Replacement</h3>
            <form onSubmit={(e) => { e.preventDefault(); requestReplacement(); }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Reason for replacement *</label>
                <textarea
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={4}
                  maxLength={500}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                  placeholder="Explain why you need a replacement card (e.g., lost, damaged, stolen)..."
                />
                <p className="mt-1 text-xs text-zinc-500">{reason.length}/500 characters</p>
              </div>
              {error && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
              <div className="flex gap-2 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setError(""); }}
                  className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                >
                  {busy ? "Submitting…" : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </span>
  );
}
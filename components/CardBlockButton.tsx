"use client";

import { useState } from "react";

export function CardBlockButton({ cardId, blocked }: { cardId: string; blocked: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function blockCard() {
    if (busy || blocked) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/cards/${cardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocked: true }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not block card");
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not block card");
      setBusy(false);
    }
  }

  if (blocked) return <span className="text-xs font-medium text-red-700 dark:text-red-300">Blocked · contact school admin to replace</span>;
  return <span className="flex flex-col items-end gap-1"><button type="button" disabled={busy} onClick={blockCard} className="rounded-md border border-red-300 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950">{busy ? "Blocking…" : "Report lost & block"}</button>{error && <span role="alert" className="text-xs text-red-600">{error}</span>}</span>;
}

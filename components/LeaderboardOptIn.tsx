"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LeaderboardOptIn({ enabled, canOptIn = true }: { enabled: boolean; canOptIn?: boolean }) {
  const [optedIn, setOptedIn] = useState(enabled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function toggle() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/student/leaderboard", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !optedIn }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update preference");
      setOptedIn(result.preference.leaderboardOptIn);
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update preference"); }
    finally { setBusy(false); }
  }

  return <div className="flex flex-wrap items-center gap-3">
    {canOptIn && <button onClick={toggle} disabled={busy} aria-pressed={optedIn} className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${optedIn ? "border border-zinc-300 text-zinc-700 dark:border-zinc-600 dark:text-zinc-200" : "bg-indigo-600 text-white"}`}>
      {busy ? "Saving…" : optedIn ? "Leave leaderboard" : "Opt in to ranking"}
    </button>}
    {canOptIn && <span className="text-xs text-zinc-500">{optedIn ? "Your name and merit score are visible to signed-in students, teachers, and admins." : "Your ranking stays hidden until you opt in."}</span>}
    {error && <p role="status" className="w-full text-xs text-red-600">{error}</p>}
  </div>;
}

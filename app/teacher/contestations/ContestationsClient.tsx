"use client";

import { useState } from "react";

type ContestationRow = {
  id: string;
  reason: string;
  createdAt: Date;
  user: { name: string };
  transaction: { id: string; amount: number; type: string; note: string | null; source: string; createdAt: Date };
};

export function ContestationsClient({ contestations }: { contestations: ContestationRow[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function review(contestation: ContestationRow, decision: "ACCEPTED" | "REJECTED") {
    const reviewNote = window.prompt(`Add a review note to ${decision.toLowerCase()} this contestation:`)?.trim();
    if (!reviewNote) return;
    setBusyId(contestation.id);
    setError("");
    try {
      const response = await fetch(`/api/teacher/contestations/${contestation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, reviewNote }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not review contestation");
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not review contestation");
      setBusyId(null);
    }
  }

  return <main className="mx-auto min-h-screen max-w-5xl bg-zinc-50 px-4 py-8 dark:bg-zinc-900">
    <div className="mb-6 flex items-center justify-between"><div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Point review</p><h1 className="text-3xl font-bold">Student contestations</h1><p className="mt-1 text-sm text-zinc-500">Review challenges to point transactions and add a short decision note.</p></div><a href="/teacher" className="rounded-lg border px-4 py-2 text-sm dark:border-zinc-600">Teacher dashboard</a></div>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}
    {contestations.length === 0 ? <section className="rounded-xl border border-dashed p-10 text-center text-zinc-500">No pending contestations.</section> : <div className="space-y-4">{contestations.map((item) => <article key={item.id} className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"><div className="flex flex-wrap justify-between gap-4"><div><h2 className="font-semibold">{item.user.name}</h2><p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{item.transaction.type} · {item.transaction.amount > 0 ? "+" : ""}{item.transaction.amount} points</p><p className="text-sm text-zinc-500">{item.transaction.note || item.transaction.source} · {new Date(item.transaction.createdAt).toLocaleString()}</p><p className="mt-3 text-sm"><span className="font-medium">Student’s reason: </span>{item.reason}</p></div><time className="text-xs text-zinc-500">Filed {new Date(item.createdAt).toLocaleString()}</time></div><div className="mt-4 flex flex-wrap gap-2 border-t pt-4 dark:border-zinc-700"><button disabled={busyId === item.id} onClick={() => review(item, "ACCEPTED")} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Accept contestation</button><button disabled={busyId === item.id} onClick={() => review(item, "REJECTED")} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Reject contestation</button></div></article>)}</div>}
  </main>;
}

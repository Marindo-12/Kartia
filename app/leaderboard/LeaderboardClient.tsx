"use client";

import { LeaderboardOptIn } from "@/components/LeaderboardOptIn";

type Row = { id: string; name: string; meritScore: number; rank: number; level: string };

export function LeaderboardClient({ rows, optIn, canOptIn }: { rows: Row[]; optIn: boolean; canOptIn: boolean }) {
  return <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Opt-in rankings</p><h1 className="mt-1 text-3xl font-bold">Student leaderboard</h1><p className="mt-2 max-w-2xl text-sm text-zinc-500">Rankings use earned merit score. Only students who opt in are listed; points spent in the store do not affect rank.</p></div><a href="/dashboard" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Dashboard</a></div>
    {canOptIn && <section className="mb-6 rounded-2xl border border-indigo-200 bg-white p-5 dark:border-indigo-900 dark:bg-zinc-800"><h2 className="mb-3 font-semibold">Your visibility</h2><LeaderboardOptIn enabled={optIn} /></section>}
    {rows.length === 0 ? <div className="rounded-2xl border border-dashed border-zinc-300 py-16 text-center text-zinc-500 dark:border-zinc-700">No students have opted in yet.</div> : <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800"><table className="w-full text-left"><thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900"><tr><th className="px-5 py-3">Rank</th><th className="px-5 py-3">Student</th><th className="px-5 py-3">Level</th><th className="px-5 py-3 text-right">Merit score</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id} className="border-t border-zinc-100 dark:border-zinc-700"><td className="px-5 py-4 font-semibold">#{row.rank}</td><td className="px-5 py-4">{row.name}</td><td className="px-5 py-4">{row.level}</td><td className="px-5 py-4 text-right tabular-nums">{row.meritScore.toLocaleString()}</td></tr>)}</tbody></table></div>}
    <p className="mt-4 text-xs text-zinc-500">Showing up to 100 opted-in students. Students can leave the leaderboard at any time from this page.</p>
  </main>;
}

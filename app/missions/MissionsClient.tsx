"use client";

import { useState } from "react";

type Mission = {
  id: string; title: string; description: string | null; type: string;
  rewardPoints: number; rewardMerit: number; claimed: boolean; completed: boolean;
  season: { name: string; startDate: string | Date; endDate: string | Date } | null;
  progress: { current: number; target: number; complete: boolean };
};

export function MissionsClient({ initialMissions }: { initialMissions: Mission[] }) {
  const [missions, setMissions] = useState(initialMissions);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function claim(mission: Mission) {
    setBusy(mission.id); setMessage("");
    try {
      const response = await fetch(`/api/student/missions/${mission.id}/claim`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not claim reward");
      setMissions((current) => current.map((item) => item.id === mission.id ? { ...item, claimed: true } : item));
      setMessage(`Claimed ${result.rewardPoints} points and ${result.rewardMerit} merit from ${mission.title}.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not claim reward"); }
    finally { setBusy(null); }
  }

  return <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Kartia gamification</p><h1 className="mt-1 text-3xl font-bold">Missions</h1><p className="mt-2 max-w-2xl text-sm text-zinc-500">Complete school activities to earn points and merit. Each mission reward can be claimed once.</p></div><a href="/dashboard" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Dashboard</a></div>
    {message && <p role="status" className="mb-5 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">{message}</p>}
    {missions.length === 0 ? <div className="rounded-2xl border border-dashed border-zinc-300 py-16 text-center text-zinc-500 dark:border-zinc-700">No active missions right now. Check back when your school publishes the next season.</div> : <section className="grid gap-4 md:grid-cols-2">{missions.map((mission) => {
      const percent = Math.min(100, Math.round((mission.progress.current / mission.progress.target) * 100));
      return <article key={mission.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"><div className="flex items-start justify-between gap-4"><div><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">{mission.type}</span><h2 className="mt-3 text-xl font-bold">{mission.title}</h2></div>{mission.claimed && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200">Claimed</span>}</div>{mission.description && <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{mission.description}</p>}{mission.season && <p className="mt-2 text-xs text-zinc-500">{mission.season.name}</p>}<div className="mt-5"><div className="mb-2 flex justify-between text-sm"><span className="text-zinc-600 dark:text-zinc-300">Progress</span><span className="font-medium">{mission.progress.current} / {mission.progress.target}</span></div><div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-700"><div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${percent}%` }} /></div></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-medium text-amber-700 dark:text-amber-300">+{mission.rewardPoints} points · +{mission.rewardMerit} merit</p>{mission.completed && !mission.claimed ? <button disabled={busy === mission.id} onClick={() => claim(mission)} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy === mission.id ? "Claiming…" : "Claim reward"}</button> : mission.claimed ? <span className="text-sm text-emerald-700 dark:text-emerald-300">Reward received</span> : <span className="text-sm text-zinc-500">Keep going</span>}</div></article>;
    })}</section>}
  </main>;
}

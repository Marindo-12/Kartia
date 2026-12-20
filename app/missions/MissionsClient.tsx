"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Flame,
  Gift,
  Loader2,
  Sparkles,
  Swords,
  Target,
  Trophy,
  X,
  type LucideIcon,
} from "lucide-react";
import { StudentCard, StudentPageHeading, StudentShell } from "@/components/student/StudentShell";

/* -------------------------------------------------------------------------- */
/*  Types & helpers                                                           */
/* -------------------------------------------------------------------------- */

type Mission = {
  id: string; title: string; description: string | null; type: string;
  rewardPoints: number; rewardMerit: number; claimed: boolean; completed: boolean;
  season: { name: string; startDate: string | Date; endDate: string | Date } | null;
  progress: { current: number; target: number; complete: boolean };
};

type Filter = "all" | "ready" | "progress" | "done";
type Toast = { tone: "success" | "error"; text: string } | null;

const nf = new Intl.NumberFormat("fr-FR");

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Toutes" },
  { id: "ready", label: "À réclamer" },
  { id: "progress", label: "En cours" },
  { id: "done", label: "Terminées" },
];

/** Icône et couleur selon le type de mission (tolérant : tout type inconnu a un style par défaut). */
function typeMeta(type: string): { icon: LucideIcon; label: string; tile: string } {
  const t = type.toUpperCase();
  const label = type.replaceAll("_", " ").toLowerCase();
  if (t.includes("DAIL")) return { icon: Flame, label, tile: "bg-orange-50 text-orange-600" };
  if (t.includes("WEEK")) return { icon: CalendarDays, label, tile: "bg-sky-50 text-sky-600" };
  if (t.includes("SEASON")) return { icon: Trophy, label, tile: "bg-amber-50 text-amber-600" };
  if (t.includes("EVENT") || t.includes("CHALL")) return { icon: Swords, label, tile: "bg-violet-50 text-violet-600" };
  return { icon: Target, label, tile: "bg-teal-50 text-teal-700" };
}

const percentOf = (m: Mission) =>
  m.progress.target > 0 ? Math.min(100, Math.round((m.progress.current / m.progress.target) * 100)) : m.completed ? 100 : 0;

const isReady = (m: Mission) => m.completed && !m.claimed;

function daysLeft(end: string | Date, now: number | null) {
  if (now === null) return null;
  return Math.ceil((new Date(end).getTime() - now) / 86_400_000);
}

/* -------------------------------------------------------------------------- */
/*  Composant principal                                                       */
/* -------------------------------------------------------------------------- */

export function MissionsClient({ initialMissions, name, email }: { initialMissions: Mission[]; name: string; email: string }) {
  const [missions, setMissions] = useState(initialMissions);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => setNow(Date.now()), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!celebrate) return;
    const t = setTimeout(() => setCelebrate(null), 2200);
    return () => clearTimeout(t);
  }, [celebrate]);

  async function claim(mission: Mission) {
    setBusy(mission.id);
    setToast(null);
    try {
      const response = await fetch(`/api/student/missions/${mission.id}/claim`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Impossible de réclamer cette récompense.");
      setMissions((current) => current.map((item) => (item.id === mission.id ? { ...item, claimed: true } : item)));
      setCelebrate(mission.id);
      setToast({
        tone: "success",
        text: `${result.rewardPoints} points et ${result.rewardMerit} points de mérite ajoutés pour « ${mission.title} ».`,
      });
    } catch (error) {
      setToast({ tone: "error", text: error instanceof Error ? error.message : "Une erreur est survenue." });
    } finally {
      setBusy(null);
    }
  }

  const stats = useMemo(() => {
    const ready = missions.filter(isReady);
    const done = missions.filter((m) => m.claimed);
    return {
      ready,
      readyPoints: ready.reduce((s, m) => s + m.rewardPoints, 0),
      readyMerit: ready.reduce((s, m) => s + m.rewardMerit, 0),
      doneCount: done.length,
      earnedPoints: done.reduce((s, m) => s + m.rewardPoints, 0),
      inProgress: missions.filter((m) => !m.completed).length,
      overall: missions.length ? Math.round((done.length / missions.length) * 100) : 0,
    };
  }, [missions]);

  const counts: Record<Filter, number> = {
    all: missions.length,
    ready: stats.ready.length,
    progress: stats.inProgress,
    done: stats.doneCount,
  };

  const visible = useMemo(() => {
    const filtered = missions.filter((m) =>
      filter === "all" ? true : filter === "ready" ? isReady(m) : filter === "progress" ? !m.completed : m.claimed,
    );
    // À réclamer d'abord, puis en cours (plus avancées en premier), puis terminées
    const rank = (m: Mission) => (isReady(m) ? 0 : m.claimed ? 2 : 1);
    return [...filtered].sort((a, b) => rank(a) - rank(b) || percentOf(b) - percentOf(a));
  }, [missions, filter]);

  return (
    <StudentShell active="/missions" name={name} email={email}>
      <StudentPageHeading
        eyebrow="Votre progression"
        title="Challenges & missions"
        description="Les défis proposés par votre établissement, avec votre progression et vos récompenses réelles."
      />

      {missions.length === 0 ? (
        <StudentCard>
          <div className="grid place-items-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-14 text-center">
            <Target size={32} className="text-slate-300" strokeWidth={1.5} />
            <p className="mt-3 max-w-md text-sm text-slate-500">
              Aucune mission active pour le moment. Les nouveaux défis publiés par votre établissement apparaîtront ici.
            </p>
          </div>
        </StudentCard>
      ) : (
        <div className="space-y-6">
          {/* Bandeau récompenses à réclamer */}
          {stats.ready.length > 0 && (
            <section
              aria-label="Récompenses à réclamer"
              className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-700 via-teal-800 to-slate-900 p-6 text-white shadow-lg sm:p-8"
            >
              <div className="pointer-events-none absolute -right-8 -top-12 size-56 rounded-full bg-amber-300/20 blur-3xl" aria-hidden />
              <div className="relative flex flex-wrap items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
                    <Gift size={28} className="motion-safe:animate-bounce" />
                  </span>
                  <div>
                    <p className="font-display text-xl font-bold tracking-tight sm:text-2xl">
                      {stats.ready.length} récompense{stats.ready.length > 1 ? "s" : ""} vous attend{stats.ready.length > 1 ? "ent" : ""} !
                    </p>
                    <p className="mt-1 text-sm text-teal-100">
                      +{nf.format(stats.readyPoints)} points et +{nf.format(stats.readyMerit)} mérite à récupérer.
                    </p>
                  </div>
                </div>
                {filter !== "ready" && (
                  <button
                    type="button"
                    onClick={() => setFilter("ready")}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-teal-900 outline-none transition-colors hover:bg-teal-50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-teal-800"
                  >
                    Voir mes récompenses <ArrowUpRight size={15} />
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Stats */}
          <section aria-label="Résumé des missions" className="grid gap-4 sm:grid-cols-3">
            <Stat icon={Target} label="En cours" value={String(stats.inProgress)} foot="Missions à accomplir" />
            <Stat icon={CheckCircle2} label="Terminées" value={`${stats.doneCount} / ${missions.length}`} foot="Récompenses reçues" tone="emerald" />
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-slate-500">Progression globale</h3>
                <span className="font-display text-lg font-bold tabular-nums text-slate-900">{stats.overall}%</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={stats.overall} aria-valuemin={0} aria-valuemax={100} aria-label="Progression globale">
                <div className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-700" style={{ width: `${stats.overall}%` }} />
              </div>
              <p className="mt-2 text-sm text-slate-500">+{nf.format(stats.earnedPoints)} points déjà gagnés</p>
            </article>
          </section>

          {/* Filtres */}
          <div role="tablist" aria-label="Filtrer les missions" className="flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  filter === f.id ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-100"
                }`}
              >
                {f.label}
                <span className={`rounded-full px-1.5 text-xs font-semibold tabular-nums ${filter === f.id ? "bg-white/20" : "bg-slate-100 text-slate-500"}`}>
                  {counts[f.id]}
                </span>
              </button>
            ))}
          </div>

          {/* Grille de missions */}
          {visible.length ? (
            <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((mission) => (
                <MissionCard
                  key={mission.id}
                  mission={mission}
                  busy={busy === mission.id}
                  disabled={busy !== null}
                  celebrating={celebrate === mission.id}
                  now={now}
                  onClaim={() => claim(mission)}
                />
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-12 text-center text-sm text-slate-500">
              Aucune mission dans cette catégorie.
            </p>
          )}
        </div>
      )}

      {/* Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl ${
            toast.tone === "success" ? "bg-emerald-700 text-white" : "bg-rose-700 text-white"
          }`}
        >
          {toast.tone === "success" ? <Sparkles size={18} className="mt-0.5 shrink-0" /> : <AlertCircle size={18} className="mt-0.5 shrink-0" />}
          <p className="flex-1 leading-snug">{toast.text}</p>
          <button type="button" onClick={() => setToast(null)} aria-label="Fermer" className="shrink-0 opacity-80 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      )}
    </StudentShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  Éléments                                                                  */
/* -------------------------------------------------------------------------- */

function Stat({ icon: Icon, label, value, foot, tone = "teal" }: { icon: LucideIcon; label: string; value: string; foot: string; tone?: "teal" | "emerald" }) {
  const tones = { teal: "bg-teal-50 text-teal-700", emerald: "bg-emerald-50 text-emerald-700" };
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-500">{label}</h3>
        <span className={`grid size-8 place-items-center rounded-lg ${tones[tone]}`}>
          <Icon size={16} strokeWidth={1.9} />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-bold tabular-nums tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{foot}</p>
    </article>
  );
}

function ProgressRing({ percent, done }: { percent: number; done: boolean }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative size-[72px] shrink-0">
      <svg viewBox="0 0 72 72" className="size-full -rotate-90" aria-hidden>
        <circle cx="36" cy="36" r={radius} fill="none" strokeWidth="7" className="stroke-slate-100" />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          className={`transition-[stroke-dashoffset] duration-700 ${done ? "stroke-emerald-500" : "stroke-teal-600"}`}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-sm font-bold tabular-nums text-slate-900">
        {done ? <Check size={20} className="text-emerald-600" strokeWidth={3} /> : `${percent}%`}
      </span>
    </div>
  );
}

function MissionCard({
  mission,
  busy,
  disabled,
  celebrating,
  now,
  onClaim,
}: {
  mission: Mission;
  busy: boolean;
  disabled: boolean;
  celebrating: boolean;
  now: number | null;
  onClaim: () => void;
}) {
  const meta = typeMeta(mission.type);
  const Icon = meta.icon;
  const percent = percentOf(mission);
  const ready = isReady(mission);
  const remaining = mission.season ? daysLeft(mission.season.endDate, now) : null;
  const urgent = remaining !== null && remaining >= 0 && remaining <= 3 && !mission.completed;

  return (
    <li
      className={`relative flex flex-col rounded-2xl border p-5 transition-all duration-300 ${
        ready
          ? "border-teal-300 bg-gradient-to-br from-teal-50 via-white to-white shadow-md ring-1 ring-teal-200"
          : mission.claimed
            ? "border-slate-200 bg-slate-50/70"
            : "border-slate-200 bg-white shadow-sm hover:shadow-md"
      } ${celebrating ? "scale-[1.02] ring-2 ring-emerald-400" : ""}`}
    >
      {ready && (
        <span className="absolute -top-2.5 left-5 inline-flex items-center gap-1 rounded-full bg-teal-700 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
          <Sparkles size={11} /> Prête à réclamer
        </span>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className={`grid size-9 place-items-center rounded-xl ${meta.tile}`}>
            <Icon size={18} strokeWidth={1.9} />
          </span>
          <span className="text-xs font-semibold capitalize text-slate-500">{meta.label}</span>
        </div>
        {mission.claimed && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
            <Check size={12} strokeWidth={3} /> Récompense reçue
          </span>
        )}
      </div>

      <h2 className={`mt-4 text-base font-semibold leading-snug ${mission.claimed ? "text-slate-500" : "text-slate-900"}`}>{mission.title}</h2>
      {mission.description && <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-500">{mission.description}</p>}

      {mission.season && (
        <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Clock3 size={12} /> {mission.season.name}
          </span>
          {remaining !== null && (
            <span
              className={`rounded-full px-2 py-0.5 font-semibold ${
                remaining < 0 ? "bg-slate-100 text-slate-500" : urgent ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
              }`}
            >
              {remaining < 0 ? "Saison terminée" : remaining === 0 ? "Se termine aujourd’hui" : `J-${remaining}`}
            </span>
          )}
        </p>
      )}

      {/* Progression */}
      <div className="my-5 flex items-center gap-4">
        <ProgressRing percent={percent} done={mission.completed} />
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">Progression</p>
          <p className="font-display text-xl font-bold tabular-nums text-slate-900">
            {mission.progress.current} <span className="text-sm font-medium text-slate-400">/ {mission.progress.target}</span>
          </p>
        </div>
      </div>

      {/* Pied : récompenses + action */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-amber-800">
            <Sparkles size={12} /> +{nf.format(mission.rewardPoints)} pts
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-violet-800">
            <Trophy size={12} /> +{nf.format(mission.rewardMerit)} mérite
          </span>
        </div>

        {ready ? (
          <button
            type="button"
            disabled={disabled}
            onClick={onClaim}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm outline-none transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : null}
            {busy ? "Validation…" : "Réclamer"}
            {!busy && <ArrowUpRight size={14} />}
          </button>
        ) : mission.claimed ? (
          <span className="text-xs font-semibold text-emerald-700">Terminé</span>
        ) : (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">En cours</span>
        )}
      </div>
    </li>
  );
}
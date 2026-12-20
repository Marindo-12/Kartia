"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Crown, Eye, EyeOff, Trophy, Users, type LucideIcon } from "lucide-react";
import { LeaderboardOptIn } from "@/components/LeaderboardOptIn";
import { StudentCard, StudentPageHeading, StudentSectionTitle, StudentShell } from "@/components/student/StudentShell";

type Row = { id: string; name: string; meritScore: number; rank: number; level: string };
type LevelFilter = "all" | "GOLD" | "SILVER" | "BRONZE";

const nf = new Intl.NumberFormat("fr-FR");

const LEVELS: Record<string, { label: string; className: string }> = {
  GOLD: { label: "Or", className: "bg-amber-50 text-amber-800 ring-amber-200" },
  SILVER: { label: "Argent", className: "bg-slate-100 text-slate-700 ring-slate-300" },
  BRONZE: { label: "Bronze", className: "bg-orange-50 text-orange-800 ring-orange-200" },
};

const FILTERS: { id: LevelFilter; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "GOLD", label: "Or" },
  { id: "SILVER", label: "Argent" },
  { id: "BRONZE", label: "Bronze" },
];

const initials = (name: string) =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";

/* -------------------------------------------------------------------------- */
/*  Composant principal                                                       */
/* -------------------------------------------------------------------------- */

export function LeaderboardClient({
  rows,
  optIn,
  canOptIn,
  name,
  email,
  currentUserId,
}: {
  rows: Row[];
  optIn: boolean;
  canOptIn: boolean;
  name: string;
  email: string;
  /** Optionnel : met en évidence la ligne de l'étudiant connecté */
  currentUserId?: string;
}) {
  const board = <Board rows={rows} currentUserId={currentUserId} />;

  // Vue sans opt-in (ex. administration) : page simple hors StudentShell
  if (!canOptIn) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-5xl bg-slate-50 px-4 py-8 text-slate-900">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-teal-700">Classement</p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Leaderboard</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Le classement est basé sur le mérite des étudiants qui ont choisi d’y apparaître.
            </p>
          </div>
          <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50">
            <ArrowLeft size={15} /> Dashboard
          </Link>
        </div>
        {board}
      </main>
    );
  }

  return (
    <StudentShell active="/leaderboard" name={name} email={email}>
      <StudentPageHeading
        eyebrow="Classement du campus"
        title="Leaderboard du mérite"
        description="Le rang repose sur le mérite acquis. Les points dépensés en boutique n’affectent pas le classement."
      />
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">{board}</div>

        <StudentCard className="lg:sticky lg:top-24">
          <StudentSectionTitle title="Votre visibilité" />
          <span
            className={`mb-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
              optIn ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-100 text-slate-600 ring-slate-200"
            }`}
          >
            {optIn ? <Eye size={13} /> : <EyeOff size={13} />}
            {optIn ? "Visible dans le classement" : "Masqué du classement"}
          </span>
          <p className="text-sm leading-relaxed text-slate-600">
            Vous pouvez choisir d’apparaître dans le classement. Votre score de mérite et votre prénom seront visibles par
            les étudiants participants.
          </p>
          <div className="mt-4">
            <LeaderboardOptIn enabled={optIn} />
          </div>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Votre choix est enregistré sur votre compte et peut être modifié à tout moment.
          </p>
        </StudentCard>
      </div>
    </StudentShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  Classement : stats + podium + liste                                       */
/* -------------------------------------------------------------------------- */

function Board({ rows, currentUserId }: { rows: Row[]; currentUserId?: string }) {
  const [level, setLevel] = useState<LevelFilter>("all");

  const top3 = rows.slice(0, 3);
  const list = useMemo(
    () => (level === "all" ? rows.slice(3) : rows.filter((r) => r.level === level)),
    [rows, level],
  );

  const best = rows[0]?.meritScore ?? 0;
  const average = rows.length ? Math.round(rows.reduce((sum, r) => sum + r.meritScore, 0) / rows.length) : 0;
  const mine = currentUserId ? rows.find((r) => r.id === currentUserId) : undefined;

  if (!rows.length) {
    return (
      <StudentCard>
        <div className="grid place-items-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-14 text-center">
          <Trophy size={30} className="text-slate-300" strokeWidth={1.5} />
          <p className="mt-3 text-sm text-slate-500">Aucun étudiant n’a choisi d’apparaître dans le classement.</p>
        </div>
      </StudentCard>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <section aria-label="Statistiques du classement" className="grid gap-4 sm:grid-cols-3">
        <Stat icon={Users} label="Participants" value={nf.format(rows.length)} />
        <Stat icon={Crown} label="Meilleur score" value={nf.format(best)} tone="amber" />
        <Stat
          icon={Trophy}
          label={mine ? "Votre rang" : "Score moyen"}
          value={mine ? `#${mine.rank}` : nf.format(average)}
          tone="teal"
        />
      </section>

      {/* Podium */}
      <Podium top={top3} currentUserId={currentUserId} />

      {/* Reste du classement */}
      <StudentCard>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{level === "all" ? "Suite du classement" : "Classement par niveau"}</h2>
            <p className="text-sm text-slate-500">Jusqu’à 100 étudiants participants sont affichés.</p>
          </div>
          <div role="tablist" aria-label="Filtrer par niveau" className="inline-flex gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={level === f.id}
                onClick={() => setLevel(f.id)}
                className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
                  level === f.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {list.length ? (
          <div className="-mx-5 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="px-5 py-2.5 sm:px-6">Rang</th>
                  <th className="px-3 py-2.5">Étudiant</th>
                  <th className="px-3 py-2.5">Niveau</th>
                  <th className="px-5 py-2.5 text-right sm:px-6">Mérite</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((row) => {
                  const isMe = row.id === currentUserId;
                  const lv = LEVELS[row.level] ?? LEVELS.BRONZE;
                  return (
                    <tr key={row.id} className={isMe ? "bg-teal-50/60" : "transition-colors hover:bg-slate-50/70"}>
                      <td className="px-5 py-3 font-mono text-sm font-semibold tabular-nums text-slate-400 sm:px-6">
                        {String(row.rank).padStart(2, "0")}
                      </td>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-3">
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                            {initials(row.name)}
                          </span>
                          <span className="truncate font-medium text-slate-900">{row.name}</span>
                          {isMe && <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[11px] font-semibold text-white">Vous</span>}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${lv.className}`}>{lv.label}</span>
                      </td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums text-slate-900 sm:px-6">
                        {nf.format(row.meritScore)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            {level === "all" ? "Le podium réunit tous les participants pour le moment." : "Aucun étudiant à ce niveau."}
          </p>
        )}
      </StudentCard>
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone = "slate" }: { icon: LucideIcon; label: string; value: string; tone?: "slate" | "amber" | "teal" }) {
  const tones = { slate: "bg-slate-100 text-slate-700", amber: "bg-amber-50 text-amber-700", teal: "bg-teal-50 text-teal-700" };
  return (
    <article className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
        <Icon size={20} strokeWidth={1.9} />
      </span>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="font-display text-2xl font-bold tabular-nums tracking-tight text-slate-900">{value}</p>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Podium top 3                                                              */
/* -------------------------------------------------------------------------- */

const PODIUM = {
  1: {
    block: "h-36 from-amber-300 via-amber-400 to-amber-500",
    ring: "ring-amber-400 shadow-amber-200",
    avatar: "from-amber-300 to-amber-500 text-amber-950",
    label: "text-amber-700",
  },
  2: {
    block: "h-24 from-slate-200 via-slate-300 to-slate-400",
    ring: "ring-slate-300 shadow-slate-200",
    avatar: "from-slate-200 to-slate-400 text-slate-800",
    label: "text-slate-600",
  },
  3: {
    block: "h-20 from-orange-300 via-orange-400 to-orange-600",
    ring: "ring-orange-300 shadow-orange-100",
    avatar: "from-orange-300 to-orange-500 text-orange-950",
    label: "text-orange-700",
  },
} as const;

function Podium({ top, currentUserId }: { top: Row[]; currentUserId?: string }) {
  // Ordre visuel : 2e – 1er – 3e
  const ordered = [top[1], top[0], top[2]].filter(Boolean) as Row[];

  return (
    <section
      aria-label="Podium"
      className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-b from-teal-50 via-white to-white px-4 pb-0 pt-8 shadow-sm sm:px-8"
    >
      <div className="pointer-events-none absolute -top-24 left-1/2 size-64 -translate-x-1/2 rounded-full bg-amber-200/30 blur-3xl" aria-hidden />
      <div className="relative mx-auto grid max-w-xl grid-cols-3 items-end gap-2 sm:gap-4">
        {ordered.map((row) => {
          const place = Math.min(3, Math.max(1, row.rank)) as 1 | 2 | 3;
          const s = PODIUM[place];
          const isFirst = place === 1;
          const isMe = row.id === currentUserId;
          return (
            <div key={row.id} className="flex flex-col items-center text-center">
              {isFirst && <Crown size={26} className="mb-1 text-amber-500 drop-shadow-sm" fill="currentColor" aria-hidden />}
              <div
                className={`grid place-items-center rounded-full bg-gradient-to-br font-display font-bold shadow-lg ring-4 ring-offset-2 ${s.avatar} ${s.ring} ${
                  isFirst ? "size-20 text-2xl sm:size-24" : "size-14 text-lg sm:size-16"
                }`}
              >
                {initials(row.name)}
              </div>
              <p className="mt-3 max-w-full truncate text-sm font-semibold text-slate-900">
                {row.name}
                {isMe && <span className="ml-1 text-teal-700">(vous)</span>}
              </p>
              <p className={`text-xs font-semibold ${s.label}`}>{LEVELS[row.level]?.label ?? "Bronze"}</p>
              <p className="mt-0.5 font-display text-lg font-bold tabular-nums text-slate-900">{nf.format(row.meritScore)}</p>

              <div
                className={`mt-3 flex w-full items-start justify-center rounded-t-2xl bg-gradient-to-b pt-3 shadow-inner ${s.block}`}
              >
                <span className="font-display text-3xl font-extrabold text-white/90 drop-shadow-sm sm:text-4xl">{place}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
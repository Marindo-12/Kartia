import Link from "next/link";
import { redirect } from "next/navigation";
import Image from "next/image";
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  ChevronRight,
  CreditCard,
  Flame,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wallet,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getUserBalance } from "@/lib/meritScore";
import { getStudentMissions } from "@/lib/missions";
import { StudentCard, StudentPageHeading, StudentSectionTitle, StudentShell } from "./StudentShell";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

const nf = new Intl.NumberFormat("fr-FR");
const compact = new Intl.NumberFormat("fr-FR", { notation: "compact" });
const pts = (amount: number) => `${nf.format(amount)} pts`;
const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(date);

const LEVELS = {
  GOLD: { label: "Or", className: "bg-amber-100 text-amber-800 ring-amber-200" },
  SILVER: { label: "Argent", className: "bg-slate-100 text-slate-700 ring-slate-300" },
  BRONZE: { label: "Bronze", className: "bg-orange-100 text-orange-800 ring-orange-200" },
} as const;

/* -------------------------------------------------------------------------- */
/*  UI blocks                                                                 */
/* -------------------------------------------------------------------------- */

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
      {children}
    </p>
  );
}

function MetricCard({
  label,
  icon: Icon,
  value,
  unit,
  foot,
  tone = "teal",
}: {
  label: string;
  icon: LucideIcon;
  value: React.ReactNode;
  unit?: string;
  foot: React.ReactNode;
  tone?: "teal" | "amber" | "rose" | "slate";
}) {
  const tones = {
    teal: "bg-teal-50 text-teal-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-500">{label}</h3>
        <span className={`grid size-8 place-items-center rounded-lg ${tones[tone]}`}>
          <Icon size={16} strokeWidth={1.9} />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-bold tracking-tight tabular-nums text-slate-900">
        {value}
        {unit && <span className="ml-1.5 text-sm font-medium text-slate-400">{unit}</span>}
      </p>
      <p className="mt-1.5 text-sm text-slate-500">{foot}</p>
    </article>
  );
}

function PointsChart({ rows }: { rows: { label: string; earned: number; spent: number }[] }) {
  const max = Math.max(100, ...rows.flatMap((row) => [row.earned, row.spent]));
  const chartHeight = 150;
  const base = 170;
  const barWidth = 14;
  const groupWidth = 56;
  const left = 34;
  const width = rows.length * groupWidth + left + 8;

  return (
    <svg
      viewBox={`0 0 ${width} 196`}
      className="h-auto w-full"
      role="img"
      aria-label="Points reçus et dépensés par mois"
    >
      {[0, 1, 2, 3].map((line) => {
        const y = base - (line * chartHeight) / 3;
        return (
          <g key={line}>
            <line x1={left} x2={width} y1={y} y2={y} className="stroke-slate-100" strokeDasharray={line ? "3 4" : undefined} />
            <text x={left - 6} y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px]">
              {compact.format((max * line) / 3)}
            </text>
          </g>
        );
      })}
      {rows.map((row, index) => {
        const center = left + index * groupWidth + groupWidth / 2;
        const earnedH = (row.earned / max) * chartHeight;
        const spentH = (row.spent / max) * chartHeight;
        return (
          <g key={row.label}>
            <rect x={center - barWidth - 2} y={base - Math.max(2, earnedH)} width={barWidth} height={Math.max(2, earnedH)} rx="4" className="fill-teal-600" />
            <rect x={center + 2} y={base - Math.max(2, spentH)} width={barWidth} height={Math.max(2, spentH)} rx="4" className="fill-amber-400" />
            <text x={center} y={base + 18} textAnchor="middle" className="fill-slate-500 text-[10px]">
              {row.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function CampusPass({ name, uid, blocked }: { name: string; uid: string; blocked: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-800 via-teal-900 to-slate-900 p-5 text-white shadow-lg">
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-white/5" aria-hidden />
      <div className="pointer-events-none absolute -bottom-16 -left-8 size-44 rounded-full bg-teal-400/10" aria-hidden />
      <div className="relative flex items-center justify-between text-sm font-medium text-teal-100">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck size={16} /> Kartati Campus
        </span>
        <Wifi size={16} className="rotate-90" aria-hidden />
      </div>
      <div className="relative mt-8 h-8 w-11 rounded-md bg-gradient-to-br from-amber-200 to-amber-400" aria-hidden />
      <p className="relative mt-5 font-mono text-base tracking-[0.2em] text-teal-50">•••• {uid.slice(-4).toUpperCase()}</p>
      <div className="relative mt-4 flex items-end justify-between gap-3">
        <p className="truncate text-sm font-semibold">{name}</p>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            blocked ? "bg-rose-500/20 text-rose-100" : "bg-emerald-400/20 text-emerald-100"
          }`}
        >
          <span className={`size-1.5 rounded-full ${blocked ? "bg-rose-300" : "bg-emerald-300"}`} />
          {blocked ? "Carte bloquée" : "Carte active"}
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default async function StudentDashboard({ userId }: { userId: string }) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [user, balance, streak, transactions, transactions30d, attendance, missions, products] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, cards: { select: { id: true, uid: true, blocked: true, design: true }, orderBy: { createdAt: "desc" } } },
    }),
    getUserBalance(userId),
    prisma.streak.findUnique({ where: { userId }, select: { currentStreak: true, longestStreak: true } }),
    prisma.transaction.findMany({
      where: { userId, createdAt: { gte: monthStart }, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] },
      orderBy: { createdAt: "desc" },
      take: 1000,
      select: { id: true, amount: true, type: true, note: true, source: true, createdAt: true },
    }),
    prisma.transaction.aggregate({
      where: { userId, createdAt: { gte: thirtyDaysAgo }, amount: { lt: 0 }, source: { in: ["PRESENCE", "PUNCTUALITY"] }, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] },
      _sum: { amount: true },
    }),
    prisma.attendance.findMany({ where: { userId, createdAt: { gte: thirtyDaysAgo } }, select: { status: true } }),
    getStudentMissions(userId),
    prisma.product.findMany({
      where: { stock: { gt: 0 }, moderationStatus: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { id: true, name: true, price: true, category: true, images: true },
    }),
  ]);

  if (!user) redirect("/login");

  const chartRows = Array.from({ length: 6 }, (_, index) => {
    const month = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const inMonth = transactions.filter(
      (tx) => tx.createdAt.getFullYear() === month.getFullYear() && tx.createdAt.getMonth() === month.getMonth(),
    );
    return {
      label: new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(month).replace(".", ""),
      earned: inMonth.reduce((sum, tx) => sum + Math.max(0, tx.amount), 0),
      spent: inMonth.reduce((sum, tx) => sum + Math.abs(Math.min(0, tx.amount)), 0),
    };
  });

  const penalties = Math.abs(transactions30d._sum.amount ?? 0);
  const presentCount = attendance.filter((row) => row.status === "PRESENT").length;
  const attendanceRate = attendance.length ? Math.round((presentCount / attendance.length) * 100) : null;
  const activeMissions = missions.filter((mission) => !mission.claimed).slice(0, 3);
  const recent = transactions.slice(0, 6);
  const card = user.cards.find((item) => !item.blocked) ?? user.cards[0];
  const level = LEVELS[balance.level as keyof typeof LEVELS] ?? LEVELS.BRONZE;
  const pointsToNext = balance.levelProgress.nextThreshold ? balance.levelProgress.nextThreshold - balance.meritScore : null;
  const supports = user.cards.length;

  return (
    <StudentShell active="/dashboard" name={user.name} email={user.email} points={balance.points}>
      <StudentPageHeading
        eyebrow="Votre espace campus"
        title={`Bonjour, ${user.name.split(" ")[0]}`}
        description="Vos points, votre parcours et les nouveautés du campus réunis au même endroit."
        action={
          <Link
            href="/student/card"
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm outline-none transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <CreditCard size={16} /> Ma carte
          </Link>
        }
      />

      {/* Indicateurs */}
      <section aria-label="Indicateurs clés" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Points disponibles" icon={Wallet} value={nf.format(balance.points)} foot="Solde utilisable sur le campus" />
        <MetricCard
          label="Score de mérite"
          icon={Award}
          tone="amber"
          value={nf.format(balance.meritScore)}
          foot={
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${level.className}`}>{level.label}</span>
              <span>{pointsToNext !== null ? `${nf.format(pointsToNext)} pts avant le prochain` : "Niveau maximal"}</span>
            </span>
          }
        />
        <MetricCard
          label="Série de présence"
          icon={Flame}
          tone="rose"
          value={streak?.currentStreak ?? 0}
          unit="jours"
          foot={`Record personnel : ${streak?.longestStreak ?? 0} jours`}
        />
        <MetricCard
          label="Pénalités sur 30 jours"
          icon={ArrowDownRight}
          tone="slate"
          value={nf.format(penalties)}
          unit="pts"
          foot={
            attendanceRate === null
              ? "Aucune présence enregistrée sur la période"
              : `${attendanceRate}% de présences à l’heure sur ${attendance.length} enregistrements`
          }
        />
      </section>

      {/* Graphique + carte */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <StudentCard className="lg:col-span-2">
          <StudentSectionTitle title="Mouvement de vos points" detail="Crédits et dépenses sur les 6 derniers mois" />
          {transactions.length ? (
            <>
              <PointsChart rows={chartRows} />
              <div className="mt-3 flex items-center gap-5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-2"><i className="size-2.5 rounded-sm bg-teal-600" />Points reçus</span>
                <span className="inline-flex items-center gap-2"><i className="size-2.5 rounded-sm bg-amber-400" />Points dépensés</span>
              </div>
            </>
          ) : (
            <EmptyState>Votre activité de points apparaîtra ici.</EmptyState>
          )}
        </StudentCard>

        <StudentCard>
          <StudentSectionTitle title="Carte digitale & NFC" href="/student/card" linkLabel="Voir" />
          {card ? <CampusPass name={user.name} uid={card.uid} blocked={card.blocked} /> : <EmptyState>Aucune carte n’est associée à votre compte.</EmptyState>}
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-slate-500">
              {supports} support{supports === 1 ? "" : "s"} lié{supports === 1 ? "" : "s"}
            </span>
            <Link href="/student/card" className="inline-flex items-center gap-1 font-medium text-teal-700 hover:text-teal-900">
              Gérer mes supports <ArrowUpRight size={14} />
            </Link>
          </div>
        </StudentCard>
      </div>

      {/* Relevé + missions */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <StudentCard id="ledger" className="lg:col-span-2">
          <StudentSectionTitle title="Derniers mouvements" detail="Les opérations récentes de votre compte" />
          {recent.length ? (
            <div className="-mx-5 overflow-x-auto sm:-mx-6">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="px-5 py-2.5 sm:px-6">Activité</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Source</th>
                    <th className="px-5 py-2.5 text-right sm:px-6">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map((tx) => (
                    <tr key={tx.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3 sm:px-6">
                        <span className="flex items-center gap-2.5 font-medium text-slate-800">
                          <span className={`size-2 shrink-0 rounded-full ${tx.amount < 0 ? "bg-amber-400" : "bg-teal-600"}`} />
                          <span className="truncate">{tx.note || tx.type}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-500">{formatDate(tx.createdAt)}</td>
                      <td className="px-3 py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
                          {tx.source.replaceAll("_", " ").toLowerCase()}
                        </span>
                      </td>
                      <td className={`px-5 py-3 text-right font-semibold tabular-nums sm:px-6 ${tx.amount >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                        {tx.amount > 0 ? "+" : "−"}{pts(Math.abs(tx.amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState>Aucun mouvement à afficher pour le moment.</EmptyState>
          )}
        </StudentCard>

        <StudentCard>
          <StudentSectionTitle title="Défis en cours" detail="Vos missions actives" href="/missions" linkLabel="Tout voir" />
          {activeMissions.length ? (
            <ul className="space-y-3">
              {activeMissions.map((mission) => {
                const percent = Math.min(100, Math.round((mission.progress.current / mission.progress.target) * 100));
                return (
                  <li key={mission.id} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{mission.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {mission.progress.current} / {mission.progress.target} · récompense {pts(mission.rewardPoints)}
                        </p>
                      </div>
                      <Sparkles size={16} className="mt-0.5 shrink-0 text-amber-500" aria-hidden />
                    </div>
                    <div
                      className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"
                      role="progressbar"
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progression : ${mission.title}`}
                    >
                      <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${percent}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState>Aucune mission active pour le moment.</EmptyState>
          )}
        </StudentCard>
      </div>

      {/* Boutique */}
      <StudentCard className="mt-6">
        <StudentSectionTitle title="À découvrir au campus" detail="Sélection disponible dans la boutique" href="/store" linkLabel="Ouvrir la boutique" />
        {products.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Link
                href="/store"
                key={product.id}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <div className="grid aspect-[3/2] place-items-center overflow-hidden bg-slate-100 text-slate-400">
                  {product.images[0] ? (
                    <Image
                      src={product.images[0]}
                      alt=""
                      width={360}
                      height={240}
                      unoptimized
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  ) : (
                    <ShoppingBag size={28} />
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{product.name}</p>
                    <p className="mt-0.5 text-sm text-slate-500">
                      <span className="font-medium tabular-nums text-teal-700">{pts(product.price)}</span>
                      {product.category ? <span className="capitalize"> · {product.category.toLowerCase()}</span> : null}
                    </p>
                  </div>
                  <ChevronRight size={16} className="shrink-0 text-slate-300 transition-colors group-hover:text-teal-600" aria-hidden />
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState>Aucun produit approuvé n’est disponible pour le moment.</EmptyState>
        )}
      </StudentCard>
    </StudentShell>
  );
}
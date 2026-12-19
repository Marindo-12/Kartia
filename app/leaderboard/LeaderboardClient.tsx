"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { LeaderboardOptIn } from "@/components/LeaderboardOptIn";
import { StudentCard, StudentPageHeading, StudentSectionTitle, StudentShell } from "@/components/student/StudentShell";

type Row = { id: string; name: string; meritScore: number; rank: number; level: string };

export function LeaderboardClient({ rows, optIn, canOptIn, name, email }: { rows: Row[]; optIn: boolean; canOptIn: boolean; name: string; email: string }) {
  if (!canOptIn) return <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Classement</p><h1 className="mt-1 text-3xl font-bold">Leaderboard</h1><p className="mt-2 max-w-2xl text-sm text-zinc-500">Le classement est basé sur le mérite des étudiants qui ont choisi d’y apparaître.</p></div><Link href="/dashboard" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm">Dashboard</Link></div>
    <RankTable rows={rows} />
  </main>;

  return <StudentShell active="/leaderboard" name={name} email={email}>
    <StudentPageHeading eyebrow="Classement du campus" title="Merit leaderboard" description="Le rang repose sur le mérite acquis. Les points dépensés en boutique n’affectent pas le classement." />
    <div className="student-rank-layout">
      <StudentCard>
        <StudentSectionTitle title="Classement des étudiants" detail="Seuls les étudiants ayant activé leur visibilité apparaissent ici." />
        {rows.length ? <RankTable rows={rows} /> : <p className="student-empty">Aucun étudiant n’a choisi d’apparaître dans le classement.</p>}
        <p className="student-footnote">Jusqu’à 100 étudiants participants sont affichés. Le rang est calculé sur les données de mérite disponibles.</p>
      </StudentCard>
      <StudentCard>
        <StudentSectionTitle title="Votre visibilité" />
        <p className="student-privacy-copy">Vous pouvez choisir d’apparaître dans le classement. Votre score de mérite et votre prénom seront visibles par les étudiants participants.</p>
        <LeaderboardOptIn enabled={optIn} />
        <p className="student-footnote">Votre choix est enregistré sur votre compte et peut être modifié à tout moment.</p>
      </StudentCard>
    </div>
  </StudentShell>;
}

function RankTable({ rows }: { rows: Row[] }) {
  return <div className="student-rank-scroll"><table className="student-rank-table"><thead><tr><th>Rang</th><th>Étudiant</th><th>Niveau</th><th className="student-rank-score">Mérite</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td className="student-rank-number">{String(row.rank).padStart(2, "0")}</td><td>{row.name}</td><td><span className="student-pill gray">{row.level === "GOLD" ? "Or" : row.level === "SILVER" ? "Argent" : "Bronze"}</span></td><td className="student-rank-score">{new Intl.NumberFormat("fr-FR").format(row.meritScore)} <Trophy size={12} /></td></tr>)}</tbody></table></div>;
}

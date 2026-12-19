import Link from "next/link";
import { redirect } from "next/navigation";
import Image from "next/image";
import { ArrowDownRight, ArrowUpRight, Award, CreditCard, Flame, ShieldCheck, ShoppingBag, Sparkles, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getUserBalance } from "@/lib/meritScore";
import { getStudentMissions } from "@/lib/missions";
import { StudentCard, StudentPageHeading, StudentSectionTitle, StudentShell } from "./StudentShell";

const currency = (amount: number) => `${new Intl.NumberFormat("fr-FR").format(amount)} pts`;
const formatDate = (date: Date) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(date);

function PointsChart({ rows }: { rows: { label: string; earned: number; spent: number }[] }) {
  const max = Math.max(100, ...rows.flatMap((row) => [row.earned, row.spent]));
  const chartHeight = 150;
  const base = 166;
  const barWidth = 14;
  const groupWidth = 55;
  return (
    <svg className="student-chart" viewBox={`0 0 ${rows.length * groupWidth + 32} 205`} role="img" aria-label="Points crédités et dépensés par mois">
      {[0, 1, 2, 3].map((line) => {
        const y = 12 + line * 48;
        return <g key={line}><line className="student-chart-grid" x1="0" x2={rows.length * groupWidth + 25} y1={y} y2={y} /><text className="student-chart-label" x="2" y={y - 4}>{new Intl.NumberFormat("fr-FR", { notation: "compact" }).format(max * (3 - line) / 3)}</text></g>;
      })}
      {rows.map((row, index) => {
        const center = index * groupWidth + 37;
        const earnedHeight = (row.earned / max) * chartHeight;
        const spentHeight = (row.spent / max) * chartHeight;
        return <g key={row.label}>
          <rect className="student-chart-bar-in" x={center - barWidth - 2} y={base - earnedHeight} width={barWidth} height={Math.max(1, earnedHeight)} rx="3" />
          <rect className="student-chart-bar-out" x={center + 2} y={base - spentHeight} width={barWidth} height={Math.max(1, spentHeight)} rx="3" />
          <text className="student-chart-label" x={center} y="188" textAnchor="middle">{row.label}</text>
        </g>;
      })}
    </svg>
  );
}

export default async function StudentDashboard({ userId }: { userId: string }) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const [user, balance, streak, transactions, transactions30d, attendance, missions, products] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, cards: { select: { id: true, uid: true, blocked: true, design: true }, orderBy: { createdAt: "desc" } } } }),
    getUserBalance(userId),
    prisma.streak.findUnique({ where: { userId }, select: { currentStreak: true, longestStreak: true } }),
    prisma.transaction.findMany({
      where: { userId, createdAt: { gte: monthStart }, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] },
      orderBy: { createdAt: "desc" }, take: 1000,
      select: { id: true, amount: true, type: true, note: true, source: true, createdAt: true },
    }),
    prisma.transaction.aggregate({ where: { userId, createdAt: { gte: thirtyDaysAgo }, amount: { lt: 0 }, source: { in: ["PRESENCE", "PUNCTUALITY"] }, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] }, _sum: { amount: true } }),
    prisma.attendance.findMany({ where: { userId, createdAt: { gte: thirtyDaysAgo } }, select: { status: true } }),
    getStudentMissions(userId),
    prisma.product.findMany({ where: { stock: { gt: 0 }, moderationStatus: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 3, select: { id: true, name: true, price: true, category: true, images: true } }),
  ]);

  if (!user) redirect("/login");
  const chartRows = Array.from({ length: 6 }, (_, index) => {
    const month = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const monthTransactions = transactions.filter((tx) => tx.createdAt.getFullYear() === month.getFullYear() && tx.createdAt.getMonth() === month.getMonth());
    return {
      label: new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(month).replace(".", ""),
      earned: monthTransactions.reduce((sum, tx) => sum + Math.max(0, tx.amount), 0),
      spent: monthTransactions.reduce((sum, tx) => sum + Math.abs(Math.min(0, tx.amount)), 0),
    };
  });
  const penalties = Math.abs(transactions30d._sum.amount ?? 0);
  const onTimeCount = attendance.filter((row) => row.status === "PRESENT").length;
  const attendanceRate = attendance.length ? Math.round((onTimeCount / attendance.length) * 100) : null;
  const activeMissions = missions.filter((mission) => !mission.claimed).slice(0, 3);
  const recent = transactions.slice(0, 6);
  const card = user.cards.find((item) => !item.blocked) ?? user.cards[0];
  const level = balance.level === "GOLD" ? "Or" : balance.level === "SILVER" ? "Argent" : "Bronze";

  return (
    <StudentShell active="/dashboard" name={user.name} email={user.email} points={balance.points}>
      <StudentPageHeading eyebrow="Votre espace campus" title={`Bonjour, ${user.name.split(" ")[0]}`} description="Vos points, votre parcours et les nouveautés du campus réunis au même endroit." action={<Link className="student-button" href="/student/card"><CreditCard size={15} />Ma carte</Link>} />

      <section className="student-metric-grid" aria-label="Indicateurs clés">
        <article className="student-metric"><div className="student-metric-top"><span>Points disponibles</span><span className="student-metric-icon"><Wallet size={14} /></span></div><div className="student-metric-value">{new Intl.NumberFormat("fr-FR").format(balance.points)}</div><p className="student-metric-foot">Solde utilisable sur le campus</p></article>
        <article className="student-metric"><div className="student-metric-top"><span>Score de mérite</span><span className="student-metric-icon"><Award size={14} /></span></div><div className="student-metric-value">{new Intl.NumberFormat("fr-FR").format(balance.meritScore)}</div><p className="student-metric-foot">Niveau <strong>{level}</strong>{balance.levelProgress.nextThreshold ? ` · ${new Intl.NumberFormat("fr-FR").format(balance.levelProgress.nextThreshold - balance.meritScore)} pts avant le prochain` : " · niveau maximal"}</p></article>
        <article className="student-metric"><div className="student-metric-top"><span>Série de présence</span><span className="student-metric-icon"><Flame size={14} /></span></div><div className="student-metric-value">{streak?.currentStreak ?? 0}<span style={{ fontSize: 12, marginLeft: 5, fontWeight: 500 }}>jours</span></div><p className="student-metric-foot">Record personnel : {streak?.longestStreak ?? 0} jours</p></article>
        <article className="student-metric"><div className="student-metric-top"><span>Pénalités · 30 jours</span><span className="student-metric-icon"><ArrowDownRight size={14} /></span></div><div className="student-metric-value">{currency(penalties)}</div><p className="student-metric-foot">{attendanceRate === null ? "Aucune présence enregistrée sur la période" : `${attendanceRate}% de présences à l’heure sur ${attendance.length} enregistrements`}</p></article>
      </section>

      <div className="student-grid-main">
        <StudentCard>
          <StudentSectionTitle title="Mouvement de vos points" detail="Crédits et dépenses issus de votre activité réelle" />
          {transactions.length ? <><PointsChart rows={chartRows} /><div className="student-chart-legend"><span><i className="earned" />Points reçus</span><span><i className="spent" />Points dépensés</span></div></> : <p className="student-empty">Votre activité de points apparaîtra ici.</p>}
        </StudentCard>
        <StudentCard>
          <StudentSectionTitle title="Carte digitale & NFC" href="/student/card" linkLabel="Voir la carte" />
          {card ? <div className="student-pass"><div className="student-pass-header"><span>Kartia · Campus</span><ShieldCheck size={15} /></div><div className="student-pass-name">{user.name}</div><div className="student-pass-id">•••• {card.uid.slice(-4).toUpperCase()}</div><div className="student-pass-footer"><div className="student-pass-chip" /><span className={`student-pass-state${card.blocked ? " blocked" : ""}`}><i />{card.blocked ? "Carte bloquée" : "Carte active"}</span></div></div> : <div className="student-empty">Aucune carte n’est associée à votre compte.</div>}
          <div className="student-card-foot"><span>{user.cards.length} support{user.cards.length === 1 ? "" : "s"} lié{user.cards.length === 1 ? "" : "s"}</span><Link href="/student/card">Gérer mes supports <ArrowUpRight size={13} /></Link></div>
        </StudentCard>
      </div>

      <div className="student-grid-main">
        <StudentCard id="ledger" className="student-ledger-card">
          <StudentSectionTitle title="Derniers mouvements" detail="Les opérations récentes de votre compte" href="/dashboard#ledger" linkLabel="Tout le relevé" />
          {recent.length ? <div className="student-table-scroll"><table className="student-ledger"><thead><tr><th>Activité</th><th>Date</th><th>Source</th><th>Montant</th></tr></thead><tbody>{recent.map((tx) => <tr key={tx.id}><td><span className="student-ledger-type"><i className={`student-ledger-dot${tx.amount < 0 ? " spent" : ""}`} />{tx.note || tx.type}</span></td><td>{formatDate(tx.createdAt)}</td><td><span className="student-pill gray">{tx.source.replaceAll("_", " ").toLowerCase()}</span></td><td className={tx.amount >= 0 ? "student-positive" : "student-negative"}>{tx.amount > 0 ? "+" : "−"}{currency(Math.abs(tx.amount))}</td></tr>)}</tbody></table></div> : <p className="student-empty">Aucun mouvement à afficher pour le moment.</p>}
        </StudentCard>
        <StudentCard>
          <StudentSectionTitle title="Défis en cours" detail="Vos missions actives" href="/missions" linkLabel="Toutes les missions" />
          {activeMissions.length ? <div className="student-list">{activeMissions.map((mission) => <div className="student-mission-row" key={mission.id}><div className="student-list-row"><div className="student-list-copy"><strong>{mission.title}</strong><span>{mission.progress.current} / {mission.progress.target} · récompense {currency(mission.rewardPoints)}</span></div><Sparkles size={15} className="student-mission-icon" /></div><div className="student-progress"><span style={{ width: `${Math.min(100, Math.round((mission.progress.current / mission.progress.target) * 100))}%` }} /></div></div>)}</div> : <p className="student-empty">Aucune mission active pour le moment.</p>}
        </StudentCard>
      </div>

      <StudentCard>
        <StudentSectionTitle title="À découvrir au campus" detail="Sélection disponible dans la boutique" href="/store" linkLabel="Ouvrir la boutique" />
        {products.length ? <div className="student-product-grid">{products.map((product) => <Link href="/store" className="student-product" key={product.id}><div className="student-product-image">{product.images[0] ? <Image src={product.images[0]} alt="" width={360} height={240} unoptimized /> : <ShoppingBag size={24} />}</div><div className="student-product-body"><strong>{product.name}</strong><span>{currency(product.price)}{product.category ? ` · ${product.category.toLowerCase()}` : ""}</span></div></Link>)}</div> : <p className="student-empty">Aucun produit approuvé n’est disponible pour le moment.</p>}
      </StudentCard>
    </StudentShell>
  );
}

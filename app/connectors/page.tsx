import { redirect } from "next/navigation";
import { Activity, Award, BriefcaseBusiness, Code2, Plug, ShieldAlert, Trophy } from "lucide-react";
import { StudentCard, StudentPageHeading, StudentSectionTitle, StudentShell } from "@/components/student/StudentShell";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ConnectorsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role: string };
  if (actor.role !== "STUDENT") redirect("/dashboard");

  const [user, applications, participations, certificates, recentActivity] = await Promise.all([
    prisma.user.findUnique({ where: { id: actor.id }, select: { name: true, email: true } }),
    prisma.jobApplication.count({ where: { studentId: actor.id } }),
    prisma.eventParticipation.count({ where: { userId: actor.id } }),
    prisma.certificate.count({ where: { userId: actor.id, verified: true } }),
    prisma.transaction.findMany({ where: { userId: actor.id }, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, type: true, source: true, amount: true, createdAt: true } }),
  ]);
  if (!user) redirect("/login");

  return <StudentShell active="/connectors" name={user.name} email={user.email}>
    <StudentPageHeading eyebrow="Applications & données" title="Connectors" description="Voyez quelles activités Kartia conserve sur votre compte et quelles connexions externes sont réellement disponibles." />
    <StudentCard className="student-connector-notice"><div><ShieldAlert size={19} /><div><strong>Aucune connexion externe n’est activée</strong><p>Kartia ne stocke pas actuellement de connexions OAuth à GitHub, LeetCode, LinkedIn ou Notion. Ces services ne sont pas connectés à votre compte et aucune synchronisation externe ne tourne en arrière-plan.</p></div></div></StudentCard>

    <section className="student-metric-grid student-metric-grid-three student-connector-metrics">
      <article className="student-metric"><div className="student-metric-top"><span>Candidatures Kartia</span><BriefcaseBusiness size={15} /></div><div className="student-metric-value">{applications}</div><p className="student-metric-foot">Enregistrées depuis la page des offres</p></article>
      <article className="student-metric"><div className="student-metric-top"><span>Participations aux défis</span><Trophy size={15} /></div><div className="student-metric-value">{participations}</div><p className="student-metric-foot">Défis et événements du campus</p></article>
      <article className="student-metric"><div className="student-metric-top"><span>Certificats vérifiés</span><Award size={15} /></div><div className="student-metric-value">{certificates}</div><p className="student-metric-foot">Documents validés par l’établissement</p></article>
    </section>

    <div className="student-grid-main student-connectors-grid">
      <StudentCard>
        <StudentSectionTitle title="Activité Kartia récente" detail="Données enregistrées dans votre compte, sans service tiers." />
        {recentActivity.length ? <div className="student-list">{recentActivity.map((item) => <div className="student-list-row" key={item.id}><div className="student-connector-activity-icon"><Activity size={14} /></div><div className="student-list-copy"><strong>{item.type.replaceAll("_", " ").toLowerCase()}</strong><span>{item.source.replaceAll("_", " ").toLowerCase()} · {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(item.createdAt)}</span></div><span className={`student-activity-amount${item.amount < 0 ? " negative" : ""}`}>{item.amount > 0 ? "+" : "−"}{new Intl.NumberFormat("fr-FR").format(Math.abs(item.amount))} pts</span></div>)}</div> : <p className="student-empty">Aucune activité de points enregistrée pour le moment.</p>}
      </StudentCard>
      <StudentCard>
        <StudentSectionTitle title="Services internes disponibles" detail="Ces modules utilisent vos données Kartia." />
        <div className="student-list">
          <div className="student-list-row"><div className="student-connector-icon"><Code2 size={15} /></div><div className="student-list-copy"><strong>Défis & missions</strong><span>Votre compte et les activités du campus</span></div><span className="student-pill green">Actif</span></div>
          <div className="student-list-row"><div className="student-connector-icon"><BriefcaseBusiness size={15} /></div><div className="student-list-copy"><strong>Offres & candidatures</strong><span>Suivi des candidatures envoyées sur Kartia</span></div><span className="student-pill green">Actif</span></div>
          <div className="student-list-row"><div className="student-connector-icon"><Award size={15} /></div><div className="student-list-copy"><strong>Portfolio</strong><span>Certificats déposés et validations</span></div><span className="student-pill green">Actif</span></div>
        </div>
        <p className="student-footnote"><Plug size={12} /> Les connexions tierces nécessiteraient une autorisation distincte avant toute synchronisation.</p>
      </StudentCard>
    </div>
  </StudentShell>;
}

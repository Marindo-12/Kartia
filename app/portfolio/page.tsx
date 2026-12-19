import { redirect } from "next/navigation";
import { Award, BriefcaseBusiness, FileCheck2, FolderKanban } from "lucide-react";
import { CertificateUpload } from "@/components/CertificateUpload";
import { StudentCard, StudentPageHeading, StudentSectionTitle, StudentShell } from "@/components/student/StudentShell";
import { auth } from "@/lib/auth";
import { getUserBalance } from "@/lib/meritScore";
import { prisma } from "@/lib/prisma";

export default async function PortfolioPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role: string };
  if (actor.role !== "STUDENT") redirect("/dashboard");

  const [user, balance, certificates, projects, projectCount, applicationCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: actor.id }, select: { name: true, email: true } }),
    getUserBalance(actor.id),
    prisma.certificate.findMany({ where: { userId: actor.id }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, fileUrl: true, points: true, verified: true, issuedBy: true, createdAt: true } }),
    prisma.eventParticipation.findMany({ where: { userId: actor.id, status: { in: ["SUBMITTED", "EVALUATED", "AWARDED"] } }, orderBy: { updatedAt: "desc" }, take: 12, include: { event: { select: { title: true, status: true, endDate: true } } } }),
    prisma.eventParticipation.count({ where: { userId: actor.id, status: { in: ["SUBMITTED", "EVALUATED", "AWARDED"] } } }),
    prisma.jobApplication.count({ where: { studentId: actor.id } }),
  ]);
  if (!user) redirect("/login");
  return <StudentShell active="/portfolio" name={user.name} email={user.email}>
    <StudentPageHeading eyebrow="Vos réalisations" title="Portfolio & certificats" description="Rassemblez les certificats vérifiés et les participations aux défis enregistrées sur votre compte." />
    <section className="student-metric-grid">
      <article className="student-metric"><div className="student-metric-top"><span>Score de mérite</span><Award size={15} /></div><div className="student-metric-value">{new Intl.NumberFormat("fr-FR").format(balance.meritScore)}</div><p className="student-metric-foot">Score calculé depuis vos activités éligibles</p></article>
      <article className="student-metric"><div className="student-metric-top"><span>Certificats signés</span><FileCheck2 size={15} /></div><div className="student-metric-value">{certificates.filter((certificate) => certificate.verified).length}<span style={{ fontSize: 13, marginLeft: 5, color: "#898b92" }}>/ {certificates.length}</span></div><p className="student-metric-foot">Certificats vérifiés par l’établissement</p></article>
      <article className="student-metric"><div className="student-metric-top"><span>Défis présentés</span><FolderKanban size={15} /></div><div className="student-metric-value">{projectCount}</div><p className="student-metric-foot">Soumis, évalués ou récompensés</p></article>
      <article className="student-metric"><div className="student-metric-top"><span>Candidatures</span><BriefcaseBusiness size={15} /></div><div className="student-metric-value">{applicationCount}</div><p className="student-metric-foot">Candidatures envoyées depuis Kartia</p></article>
    </section>

    <div className="student-grid-main student-portfolio-grid">
      <StudentCard>
        <StudentSectionTitle title="Certificats vérifiés" detail="Les documents apparaissent comme vérifiés après validation par l’établissement." />
        {certificates.length ? <div className="student-certificate-grid">{certificates.map((certificate) => <article className="student-certificate" key={certificate.id}>
          <div className="student-certificate-top"><span className={`student-pill ${certificate.verified ? "green" : "gray"}`}>{certificate.verified ? "Vérifié" : "En attente"}</span><span className="student-certificate-points">{certificate.points} pts</span></div>
          <h3>{certificate.title}</h3><p>{certificate.issuedBy || "Établissement"} · {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(certificate.createdAt)}</p>
          <a className="student-certificate-link" href={certificate.fileUrl} target="_blank" rel="noreferrer">Ouvrir le document <FileCheck2 size={13} /></a>
        </article>)}</div> : <p className="student-empty">Aucun certificat n’est encore associé à votre compte.</p>}
      </StudentCard>
      <StudentCard>
        <StudentSectionTitle title="Ajouter un certificat" detail="Soumettez une URL de document pour validation." />
        <CertificateUpload users={[]} isAdmin={false} currentUserId={actor.id} />
      </StudentCard>
    </div>

    <StudentCard>
      <StudentSectionTitle title="Défis et projets réalisés" detail="Les 12 participations récentes dont le statut est soumis, évalué ou récompensé." />
      {projects.length ? <div className="student-project-grid">{projects.map((entry) => <article className="student-project" key={entry.id}><span className={`student-pill ${entry.status === "AWARDED" ? "green" : "gray"}`}>{entry.status === "AWARDED" ? "Récompensé" : entry.status === "EVALUATED" ? "Évalué" : "Soumis"}</span><h3>{entry.event.title}</h3><p>{new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(entry.updatedAt)}{entry.rank ? ` · Rang ${entry.rank}` : ""}</p>{entry.submissionUrl && <a href={entry.submissionUrl} target="_blank" rel="noreferrer">Voir ma soumission</a>}</article>)}</div> : <p className="student-empty">Aucune participation de projet n’est encore enregistrée.</p>}
    </StudentCard>
  </StudentShell>;
}

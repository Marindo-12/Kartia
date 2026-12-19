import { redirect } from "next/navigation";
import { CreditCard, Radio, ShieldCheck } from "lucide-react";
import { CardBlockButton } from "@/components/CardBlockButton";
import { CardReplacementRequestButton } from "@/components/CardReplacementRequestButton";
import { StudentCard as CardPanel, StudentPageHeading, StudentSectionTitle, StudentShell } from "@/components/student/StudentShell";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function StudentCardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; name: string; email: string; role: string };
  if (actor.role !== "STUDENT") redirect("/dashboard");

  const since = new Date();
  since.setDate(since.getDate() - 30);
  const [user, scans, recentScans, pending] = await Promise.all([
    prisma.user.findUnique({ where: { id: actor.id }, select: { name: true, email: true, cards: { orderBy: { createdAt: "desc" }, select: { id: true, uid: true, blocked: true, createdAt: true } } } }),
    prisma.accessLog.count({ where: { userId: actor.id, createdAt: { gte: since } } }),
    prisma.accessLog.findMany({ where: { userId: actor.id }, orderBy: { createdAt: "desc" }, take: 6, include: { accessPoint: { select: { name: true, location: true } } } }),
    prisma.cardReplacementRequest.findMany({ where: { requestedById: actor.id, status: "PENDING" }, select: { cardId: true } }),
  ]);
  if (!user) redirect("/login");

  return (
    <StudentShell active="/student/card" name={user.name} email={user.email}>
      <StudentPageHeading eyebrow="Votre identité campus" title="Carte digitale & NFC" description="Retrouvez les cartes liées à votre compte et consultez l’activité d’accès enregistrée." />

      <section className="student-metric-grid student-metric-grid-three">
        <article className="student-metric"><div className="student-metric-top"><span>Supports liés</span><CreditCard size={15} /></div><div className="student-metric-value">{user.cards.length}</div><p className="student-metric-foot">Cartes associées à votre compte</p></article>
        <article className="student-metric"><div className="student-metric-top"><span>Scans d’accès · 30 jours</span><Radio size={15} /></div><div className="student-metric-value">{scans}</div><p className="student-metric-foot">Événements enregistrés par les lecteurs du campus</p></article>
        <article className="student-metric"><div className="student-metric-top"><span>Sécurité</span><ShieldCheck size={15} /></div><div className="student-metric-value" style={{ fontSize: 20 }}>{user.cards.some((card) => !card.blocked) ? "Protégée" : "À vérifier"}</div><p className="student-metric-foot">État calculé à partir du statut de vos cartes</p></article>
      </section>

      <div className="student-grid-main student-card-page-grid">
        <CardPanel>
          <StudentSectionTitle title="Vos cartes" detail="Le statut affiché correspond à l’état enregistré dans Kartia." />
          {user.cards.length ? <div className="student-card-list">{user.cards.map((card, index) => <article className="student-nfc-card" key={card.id}>
            <div className="student-nfc-visual">
              <div className="student-pass-header"><span>Kartia · Student</span><ShieldCheck size={15} /></div>
              <div className="student-pass-name">{user.name}</div>
              <div className="student-pass-id">UID · {card.uid}</div>
              <div className="student-pass-footer"><div className="student-pass-chip" /><span className={`student-pass-state${card.blocked ? " blocked" : ""}`}><i />{card.blocked ? "Bloquée" : "Active"}</span></div>
            </div>
            <div className="student-nfc-details">
              <div><strong>{index === 0 ? "Carte principale" : `Carte liée ${index + 1}`}</strong><span>Ajoutée le {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(card.createdAt)}</span></div>
              <div className="student-nfc-actions"><CardBlockButton cardId={card.id} blocked={card.blocked} /><CardReplacementRequestButton cardId={card.id} blocked={card.blocked} hasPendingRequest={pending.some((request) => request.cardId === card.id)} /></div>
            </div>
          </article>)}</div> : <p className="student-empty">Aucune carte n’est encore associée à votre compte. Contactez l’administration de votre établissement pour en obtenir une.</p>}
        </CardPanel>
        <CardPanel>
          <StudentSectionTitle title="Derniers scans enregistrés" detail="Accès physiques associés à votre compte" />
          {recentScans.length ? <div className="student-list">{recentScans.map((scan) => <div className="student-list-row" key={scan.id}><div className="student-list-copy"><strong>{scan.accessPoint.name}</strong><span>{scan.accessPoint.location || "Lieu non renseigné"} · {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(scan.createdAt)}</span></div><span className={`student-pill ${scan.granted ? "green" : "gray"}`}>{scan.granted ? "Autorisé" : "Refusé"}</span></div>)}</div> : <p className="student-empty">Aucun scan d’accès enregistré.</p>}
        </CardPanel>
      </div>

      <CardPanel>
        <StudentSectionTitle title="Protection de vos supports" />
        <div className="student-security-grid"><div><ShieldCheck size={18} /><strong>Gérez immédiatement une carte perdue</strong><p>Le bouton de blocage désactive la carte dans le compte. Les demandes de remplacement restent soumises à validation par l’établissement.</p></div><div><Radio size={18} /><strong>Utilisez les données de scan comme historique</strong><p>L’historique reflète les décisions enregistrées par les lecteurs du campus. Il ne contient pas de scans NFC non transmis à Kartia.</p></div></div>
      </CardPanel>
    </StudentShell>
  );
}

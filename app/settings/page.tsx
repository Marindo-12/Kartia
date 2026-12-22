import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, KeyRound, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { CompanyProfileConsent } from "@/components/CompanyProfileConsent";
import { StudentCard, StudentPageHeading, StudentSectionTitle, StudentShell } from "@/components/student/StudentShell";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function StudentSettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role: string };
  if (actor.role !== "STUDENT") redirect("/dashboard");

  const [user, notifications, unreadCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: actor.id }, select: { name: true, email: true, schoolLevel: true, birthDate: true, parentId: true, companyProfileConsent: true, parentCompanyProfileConsent: true } }),
    prisma.notification.findMany({ where: { userId: actor.id }, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, title: true, message: true, readAt: true, createdAt: true } }),
    prisma.notification.count({ where: { userId: actor.id, readAt: null } }),
  ]);
  if (!user) redirect("/login");
  const adultCutoff = new Date(); adultCutoff.setFullYear(adultCutoff.getFullYear() - 18);
  const needsParentApproval = !user.birthDate || user.birthDate > adultCutoff;

  return <StudentShell active="/settings" name={user.name} email={user.email}>
    <StudentPageHeading eyebrow="Compte & confidentialité" title="Settings & security" description="Consultez les informations enregistrées et gérez les options de partage qui sont disponibles sur votre compte." />

    <div className="student-settings-grid">
      <div className="student-settings-column">
        <StudentCard>
          <StudentSectionTitle title="Informations personnelles et scolaires" />
          <div className="student-form-grid">
            <div className="student-field"><label htmlFor="student-name">Nom affiché</label><input id="student-name" value={user.name} disabled readOnly /></div>
            <div className="student-field"><label htmlFor="student-email">Adresse e-mail</label><input id="student-email" value={user.email} disabled readOnly /></div>
            <div className="student-field"><label htmlFor="student-level">Niveau scolaire</label><input id="student-level" value={user.schoolLevel || "Non renseigné"} disabled readOnly /></div>
            <div className="student-field"><label htmlFor="student-birthdate">Date de naissance</label><input id="student-birthdate" value={user.birthDate ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(user.birthDate) : "Non renseignée"} disabled readOnly /></div>
          </div>
          <p className="student-note" style={{ marginTop: 14 }}>Ces informations sont affichées en lecture seule ici. Leur modification n’est pas encore proposée dans l’espace étudiant.</p>
        </StudentCard>

        <StudentCard>
          <StudentSectionTitle title="Partage du profil avec les entreprises" />
          <CompanyProfileConsent initialConsent={user.companyProfileConsent} parentApproved={user.parentCompanyProfileConsent} needsParentApproval={needsParentApproval} parentLinked={Boolean(user.parentId)} />
        </StudentCard>

        <StudentCard>
          <StudentSectionTitle title="Notifications" detail={`${unreadCount} non lue${unreadCount === 1 ? "" : "s"} · préférences de notification non configurables`} />
          {notifications.length ? <div className="student-list">{notifications.map((notification) => <div className="student-list-row" key={notification.id}><div className="student-list-copy"><strong>{notification.title}</strong><span>{notification.message} · {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(notification.createdAt)}</span></div><span className={`student-pill ${notification.readAt ? "gray" : "green"}`}>{notification.readAt ? "Lue" : "Non lue"}</span></div>)}</div> : <p className="student-empty">Aucune notification n’est enregistrée sur votre compte.</p>}
        </StudentCard>
      </div>

      <aside className="student-settings-column">
        <StudentCard>
          <StudentSectionTitle title="Authentification" />
          <div className="student-setting-status"><KeyRound size={16} /><div><strong>Connexion par e-mail et mot de passe</strong><span>Méthode active sur ce compte.</span></div></div>
          <div className="student-setting-status unavailable"><ShieldCheck size={16} /><div><strong>Double authentification</strong><span>Non disponible : Kartati ne propose pas encore l’activation 2FA.</span></div></div>
          <p className="student-note">Le changement de mot de passe n’est pas encore disponible depuis cette page.</p>
        </StudentCard>

        <StudentCard>
          <StudentSectionTitle title="Session actuelle" />
          <p className="student-session-copy">Connecté en tant que <strong>{user.email}</strong>. Kartati ne fournit pas encore de liste de sessions actives à gérer.</p>
          <Link href="/api/auth/signout" className="student-button student-signout"><LogOut size={14} />Se déconnecter</Link>
        </StudentCard>

        <StudentCard>
          <StudentSectionTitle title="Confidentialité" />
          <div className="student-setting-status"><UserRound size={16} /><div><strong>Profil entreprise</strong><span>Le consentement ci-contre contrôle la visibilité de votre profil selon les règles d’âge et d’accord parental.</span></div></div>
          <div className="student-setting-status"><Bell size={16} /><div><strong>Historique des notifications</strong><span>Les notifications récentes proviennent des activités enregistrées sur votre compte.</span></div></div>
        </StudentCard>
      </aside>
    </div>
  </StudentShell>;
}

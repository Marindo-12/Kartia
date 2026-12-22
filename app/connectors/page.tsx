import { redirect } from "next/navigation";
import { type LucideIcon } from "lucide-react";
import { StudentCard, StudentPageHeading, StudentSectionTitle, StudentShell } from "@/components/student/StudentShell";
import { ConnectorsClient} from "@/components/student/ConnectorsClient";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const nf = new Intl.NumberFormat("fr-FR");
const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" });

/**
 * ⚠️ POINT D'INTÉGRATION : renvoyez ici les connexions réelles de l'étudiant.
 * Tant qu'aucun modèle n'existe, la liste est vide et la page affiche honnêtement « aucune connexion ».
 *
 * Exemple une fois le modèle `ExternalConnection` créé :
 *   const rows = await prisma.externalConnection.findMany({ where: { userId } });
 *   return rows.map((r) => ({
 *     providerId: r.provider, status: r.status, detail: r.detail,
 *     points: r.pointsLast30d, lastSyncedAt: r.lastSyncedAt?.toISOString() ?? null,
 *   }));
 */
async function getStudentConnections(userId: string): Promise<Connection[]> {
  void userId;
  return [];
}

function StatTile({ label, foot, value, icon: Icon }: { label: string; foot: string; value: number; icon: LucideIcon }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-500">{label}</h3>
        <span className="grid size-8 place-items-center rounded-lg bg-teal-50 text-teal-700">
          <Icon size={16} strokeWidth={1.9} />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-bold tabular-nums tracking-tight text-slate-900">{value}</p>
      <p className="mt-1.5 text-sm text-slate-500">{foot}</p>
    </article>
  );
}

export default async function ConnectorsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role: string };
  if (actor.role !== "STUDENT") redirect("/dashboard");

  const [user, applications, participations, certificates, recentActivity, connections] = await Promise.all([
    prisma.user.findUnique({ where: { id: actor.id }, select: { name: true, email: true } }),
    prisma.jobApplication.count({ where: { studentId: actor.id } }),
    prisma.eventParticipation.count({ where: { userId: actor.id } }),
    prisma.certificate.count({ where: { userId: actor.id, verified: true } }),
    prisma.transaction.findMany({
      where: { userId: actor.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, type: true, source: true, amount: true, createdAt: true },
    }),
    getStudentConnections(actor.id),
  ]);
  if (!user) redirect("/login");

  return (
    <StudentShell active="/connectors" name={user.name} email={user.email}>
      <StudentPageHeading
        eyebrow="Applications & données"
        title="Connecteurs & intégrations"
        description="Reliez vos plateformes de code, outils IA et profils de carrière pour vérifier votre travail et gagner automatiquement des points Kartati."
      />

      <ConnectorsClient connections={connections} />
    </StudentShell>
  );
}
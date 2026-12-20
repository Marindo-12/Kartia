import { redirect } from "next/navigation";
import { Activity, Award, BriefcaseBusiness, Code2, Plug, Trophy, type LucideIcon } from "lucide-react";
import { StudentCard, StudentPageHeading, StudentSectionTitle, StudentShell } from "@/components/student/StudentShell";
import { ConnectorsClient, type Connection } from "@/components/student/ConnectorsClient";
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
        description="Reliez vos plateformes de code, outils IA et profils de carrière pour vérifier votre travail et gagner automatiquement des points Kartia."
      />

      <ConnectorsClient connections={connections} />

      {/* Activité réelle sur Kartia */}
      <h2 className="mb-4 mt-10 font-display text-xl font-bold tracking-tight text-slate-900">Votre activité sur Kartia</h2>
      <section aria-label="Activité Kartia" className="grid gap-4 md:grid-cols-3">
        <StatTile label="Candidatures Kartia" icon={BriefcaseBusiness} value={applications} foot="Enregistrées depuis la page des offres" />
        <StatTile label="Participations aux défis" icon={Trophy} value={participations} foot="Défis et événements du campus" />
        <StatTile label="Certificats vérifiés" icon={Award} value={certificates} foot="Documents validés par l’établissement" />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <StudentCard className="lg:col-span-2">
          <StudentSectionTitle title="Activité récente" detail="Données enregistrées dans votre compte, sans service tiers." />
          {recentActivity.length ? (
            <ul className="divide-y divide-slate-100">
              {recentActivity.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
                    <Activity size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold capitalize text-slate-900">{item.type.replaceAll("_", " ").toLowerCase()}</p>
                    <p className="truncate text-xs capitalize text-slate-500">
                      {item.source.replaceAll("_", " ").toLowerCase()} · {dateFmt.format(item.createdAt)}
                    </p>
                  </div>
                  <span className={`shrink-0 text-sm font-semibold tabular-nums ${item.amount < 0 ? "text-rose-600" : "text-emerald-700"}`}>
                    {item.amount > 0 ? "+" : "−"}
                    {nf.format(Math.abs(item.amount))} pts
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              Aucune activité de points enregistrée pour le moment.
            </p>
          )}
        </StudentCard>

        <StudentCard>
          <StudentSectionTitle title="Services internes" detail="Ces modules utilisent vos données Kartia." />
          <ul className="space-y-3">
            {[
              { icon: Code2, title: "Défis & missions", text: "Votre compte et les activités du campus" },
              { icon: BriefcaseBusiness, title: "Offres & candidatures", text: "Suivi des candidatures envoyées sur Kartia" },
              { icon: Award, title: "Portfolio", text: "Certificats déposés et validations" },
            ].map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700">
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{title}</p>
                  <p className="truncate text-xs text-slate-500">{text}</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">Actif</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
            <Plug size={13} className="mt-0.5 shrink-0" aria-hidden />
            Les connexions tierces nécessitent une autorisation distincte avant toute synchronisation.
          </p>
        </StudentCard>
      </div>
    </StudentShell>
  );
}
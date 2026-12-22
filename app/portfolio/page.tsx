import { redirect } from "next/navigation";
import {
  Award,
  BadgeCheck,
  BriefcaseBusiness,
  Clock3,
  ExternalLink,
  FileCheck2,
  FolderKanban,
  Medal,
  type LucideIcon,
} from "lucide-react";
import { CertificateUpload } from "@/components/CertificateUpload";
import { StudentCard, StudentPageHeading, StudentSectionTitle, StudentShell } from "@/components/student/StudentShell";
import { auth } from "@/lib/auth";
import { getUserBalance } from "@/lib/meritScore";
import { prisma } from "@/lib/prisma";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

const nf = new Intl.NumberFormat("fr-FR");
const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" });

/** Les URL viennent des étudiants : on n'autorise que http(s) pour éviter les liens `javascript:`. */
function safeUrl(url: string | null | undefined) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

const PROJECT_STATUS = {
  AWARDED: { label: "Récompensé", className: "bg-amber-50 text-amber-800 ring-amber-200" },
  EVALUATED: { label: "Évalué", className: "bg-teal-50 text-teal-800 ring-teal-200" },
  SUBMITTED: { label: "Soumis", className: "bg-slate-100 text-slate-600 ring-slate-200" },
} as const;

function MetricCard({
  label,
  icon: Icon,
  value,
  suffix,
  foot,
  tone = "teal",
}: {
  label: string;
  icon: LucideIcon;
  value: string | number;
  suffix?: string;
  foot: string;
  tone?: "teal" | "emerald" | "amber" | "slate";
}) {
  const tones = {
    teal: "bg-teal-50 text-teal-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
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
        {suffix && <span className="ml-1.5 text-base font-medium text-slate-400">{suffix}</span>}
      </p>
      <p className="mt-1.5 text-sm text-slate-500">{foot}</p>
    </article>
  );
}

function EmptyState({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="grid place-items-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
      <Icon size={28} className="text-slate-300" strokeWidth={1.5} />
      <p className="mt-3 max-w-sm text-sm text-slate-500">{children}</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default async function PortfolioPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role: string };
  if (actor.role !== "STUDENT") redirect("/dashboard");

  const [user, balance, certificates, projects, projectCount, applicationCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: actor.id }, select: { name: true, email: true } }),
    getUserBalance(actor.id),
    prisma.certificate.findMany({
      where: { userId: actor.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, fileUrl: true, points: true, verified: true, issuedBy: true, createdAt: true },
    }),
    prisma.eventParticipation.findMany({
      where: { userId: actor.id, status: { in: ["SUBMITTED", "EVALUATED", "AWARDED"] } },
      orderBy: { updatedAt: "desc" },
      take: 12,
      include: { event: { select: { title: true, status: true, endDate: true } } },
    }),
    prisma.eventParticipation.count({
      where: { userId: actor.id, status: { in: ["SUBMITTED", "EVALUATED", "AWARDED"] } },
    }),
    prisma.jobApplication.count({ where: { studentId: actor.id } }),
  ]);
  if (!user) redirect("/login");

  const verifiedCount = certificates.filter((c) => c.verified).length;

  return (
    <StudentShell active="/portfolio" name={user.name} email={user.email}>
      <StudentPageHeading
        eyebrow="Vos réalisations"
        title="Portfolio & certificats"
        description="Rassemblez les certificats vérifiés et les participations aux défis enregistrées sur votre compte."
      />

      {/* Indicateurs */}
      <section aria-label="Indicateurs du portfolio" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Score de mérite" icon={Award} tone="amber" value={nf.format(balance.meritScore)} foot="Calculé depuis vos activités éligibles" />
        <MetricCard label="Certificats vérifiés" icon={FileCheck2} tone="emerald" value={verifiedCount} suffix={`/ ${certificates.length}`} foot="Validés par l’établissement" />
        <MetricCard label="Défis présentés" icon={FolderKanban} value={projectCount} foot="Soumis, évalués ou récompensés" />
        <MetricCard label="Candidatures" icon={BriefcaseBusiness} tone="slate" value={applicationCount} foot="Envoyées depuis Kartati" />
      </section>

      {/* Certificats + ajout */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <StudentCard className="lg:col-span-2">
          <StudentSectionTitle
            title="Certificats"
            detail="Un document apparaît comme vérifié après validation par l’établissement."
          />
          {certificates.length ? (
            <ul className="grid gap-4 sm:grid-cols-2">
              {certificates.map((certificate) => {
                const href = safeUrl(certificate.fileUrl);
                return (
                  <li
                    key={certificate.id}
                    className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`grid size-10 shrink-0 place-items-center rounded-xl ${
                          certificate.verified ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {certificate.verified ? <BadgeCheck size={20} /> : <Clock3 size={20} />}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
                        +{nf.format(certificate.points)} pts
                      </span>
                    </div>

                    <h3 className="mt-3 line-clamp-2 text-sm font-semibold text-slate-900">{certificate.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {certificate.issuedBy || "Établissement"} · {dateFmt.format(certificate.createdAt)}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                          certificate.verified
                            ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                            : "bg-amber-50 text-amber-800 ring-amber-200"
                        }`}
                      >
                        {certificate.verified ? "Vérifié" : "En attente"}
                      </span>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-teal-700 outline-none hover:text-teal-900 focus-visible:ring-2 focus-visible:ring-teal-600"
                        >
                          Ouvrir <ExternalLink size={13} aria-hidden />
                          <span className="sr-only"> le document {certificate.title}</span>
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">Lien indisponible</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={FileCheck2}>Aucun certificat n’est encore associé à votre compte. Ajoutez-en un pour le faire valider.</EmptyState>
          )}
        </StudentCard>

        <StudentCard className="self-start">
          <StudentSectionTitle title="Ajouter un certificat" detail="Soumettez l’URL d’un document pour validation." />
          <CertificateUpload users={[]} isAdmin={false} currentUserId={actor.id} />
        </StudentCard>
      </div>

      {/* Défis et projets */}
      <StudentCard className="mt-6">
        <StudentSectionTitle
          title="Défis et projets réalisés"
          detail="Vos 12 participations les plus récentes (soumises, évaluées ou récompensées)."
        />
        {projects.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((entry) => {
              const status = PROJECT_STATUS[entry.status as keyof typeof PROJECT_STATUS] ?? PROJECT_STATUS.SUBMITTED;
              const href = safeUrl(entry.submissionUrl);
              return (
                <li key={entry.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${status.className}`}>
                      {status.label}
                    </span>
                    {entry.rank ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <Medal size={14} aria-hidden /> Rang {entry.rank}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-3 line-clamp-2 text-sm font-semibold text-slate-900">{entry.event.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">Mis à jour le {dateFmt.format(entry.updatedAt)}</p>
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-1 self-start rounded-md text-sm font-medium text-teal-700 outline-none hover:text-teal-900 focus-visible:ring-2 focus-visible:ring-teal-600"
                    >
                      Voir ma soumission <ExternalLink size={13} aria-hidden />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={FolderKanban}>Aucune participation de projet n’est encore enregistrée. Rejoignez un défi pour le voir apparaître ici.</EmptyState>
        )}
      </StudentCard>
    </StudentShell>
  );
}
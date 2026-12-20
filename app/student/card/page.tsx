import { redirect } from "next/navigation";
import { CreditCard, MapPin, Radio, ShieldAlert, ShieldCheck, Wifi, type LucideIcon } from "lucide-react";
import { CardBlockButton } from "@/components/CardBlockButton";
import { CardReplacementRequestButton } from "@/components/CardReplacementRequestButton";
import {
  StudentCard as CardPanel,
  StudentPageHeading,
  StudentSectionTitle,
  StudentShell,
} from "@/components/student/StudentShell";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" });
const dateTimeFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });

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
  foot,
  tone = "teal",
}: {
  label: string;
  icon: LucideIcon;
  value: React.ReactNode;
  foot: string;
  tone?: "teal" | "emerald" | "amber";
}) {
  const tones = {
    teal: "bg-teal-50 text-teal-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-500">{label}</h3>
        <span className={`grid size-8 place-items-center rounded-lg ${tones[tone]}`}>
          <Icon size={16} strokeWidth={1.9} />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-bold tracking-tight tabular-nums text-slate-900">{value}</p>
      <p className="mt-1.5 text-sm text-slate-500">{foot}</p>
    </article>
  );
}

function NfcPass({ name, uid, blocked }: { name: string; uid: string; blocked: boolean }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 text-white shadow-lg ${
        blocked ? "bg-gradient-to-br from-slate-600 to-slate-800" : "bg-gradient-to-br from-teal-800 via-teal-900 to-slate-900"
      }`}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-white/5" aria-hidden />
      <div className="pointer-events-none absolute -bottom-16 -left-8 size-44 rounded-full bg-teal-400/10" aria-hidden />
      <div className="relative flex items-center justify-between text-sm font-medium text-teal-100">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck size={16} /> Kartia Student
        </span>
        <Wifi size={16} className="rotate-90" aria-hidden />
      </div>
      <div className="relative mt-7 h-8 w-11 rounded-md bg-gradient-to-br from-amber-200 to-amber-400" aria-hidden />
      <p className="relative mt-5 break-all font-mono text-sm tracking-widest text-teal-50">UID · {uid}</p>
      <div className="relative mt-4 flex items-end justify-between gap-3">
        <p className="truncate text-sm font-semibold">{name}</p>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            blocked ? "bg-rose-500/25 text-rose-100" : "bg-emerald-400/20 text-emerald-100"
          }`}
        >
          <span className={`size-1.5 rounded-full ${blocked ? "bg-rose-300" : "bg-emerald-300"}`} />
          {blocked ? "Bloquée" : "Active"}
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default async function StudentCardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; name: string; email: string; role: string };
  if (actor.role !== "STUDENT") redirect("/dashboard");

  const since = new Date();
  since.setDate(since.getDate() - 30);

  const [user, scans, recentScans, pending] = await Promise.all([
    prisma.user.findUnique({
      where: { id: actor.id },
      select: {
        name: true,
        email: true,
        cards: { orderBy: { createdAt: "desc" }, select: { id: true, uid: true, blocked: true, createdAt: true } },
      },
    }),
    prisma.accessLog.count({ where: { userId: actor.id, createdAt: { gte: since } } }),
    prisma.accessLog.findMany({
      where: { userId: actor.id },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { accessPoint: { select: { name: true, location: true } } },
    }),
    prisma.cardReplacementRequest.findMany({
      where: { requestedById: actor.id, status: "PENDING" },
      select: { cardId: true },
    }),
  ]);
  if (!user) redirect("/login");

  const pendingIds = new Set(pending.map((request) => request.cardId));
  const protectedAccount = user.cards.some((card) => !card.blocked);

  return (
    <StudentShell active="/student/card" name={user.name} email={user.email}>
      <StudentPageHeading
        eyebrow="Votre identité campus"
        title="Carte digitale & NFC"
        description="Retrouvez les cartes liées à votre compte et consultez l’activité d’accès enregistrée."
      />

      {/* Indicateurs */}
      <section aria-label="Indicateurs clés" className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Supports liés" icon={CreditCard} value={user.cards.length} foot="Cartes associées à votre compte" />
        <MetricCard
          label="Scans d’accès sur 30 jours"
          icon={Radio}
          value={scans}
          foot="Événements enregistrés par les lecteurs du campus"
        />
        <MetricCard
          label="Sécurité"
          icon={protectedAccount ? ShieldCheck : ShieldAlert}
          tone={protectedAccount ? "emerald" : "amber"}
          value={<span className="text-2xl">{protectedAccount ? "Protégée" : "À vérifier"}</span>}
          foot="État calculé à partir du statut de vos cartes"
        />
      </section>

      {/* Cartes + scans */}
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <CardPanel className="xl:col-span-2">
          <StudentSectionTitle title="Vos cartes" detail="Le statut affiché correspond à l’état enregistré dans Kartia." />
          {user.cards.length ? (
            <div className="space-y-4">
              {user.cards.map((card, index) => (
                <article
                  key={card.id}
                  className="grid gap-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 md:grid-cols-[minmax(0,320px)_1fr] md:items-center"
                >
                  <NfcPass name={user.name} uid={card.uid} blocked={card.blocked} />
                  <div className="flex h-full min-w-0 flex-col justify-between gap-5">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {index === 0 ? "Carte principale" : `Carte liée ${index + 1}`}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">Ajoutée le {dateFmt.format(card.createdAt)}</p>
                      {pendingIds.has(card.id) && (
                        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                          Remplacement en attente de validation
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardBlockButton cardId={card.id} blocked={card.blocked} />
                      <CardReplacementRequestButton
                        cardId={card.id}
                        blocked={card.blocked}
                        hasPendingRequest={pendingIds.has(card.id)}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState>
              Aucune carte n’est encore associée à votre compte. Contactez l’administration de votre établissement pour en
              obtenir une.
            </EmptyState>
          )}
        </CardPanel>

        <CardPanel>
          <StudentSectionTitle title="Derniers scans" detail="Accès physiques associés à votre compte" />
          {recentScans.length ? (
            <ul className="divide-y divide-slate-100">
              {recentScans.map((scan) => (
                <li key={scan.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 gap-3">
                    <span
                      className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${
                        scan.granted ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      <MapPin size={15} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{scan.accessPoint.name}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                        {scan.accessPoint.location || "Lieu non renseigné"}
                        <br />
                        {dateTimeFmt.format(scan.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                      scan.granted
                        ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                        : "bg-slate-100 text-slate-600 ring-slate-200"
                    }`}
                  >
                    {scan.granted ? "Autorisé" : "Refusé"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>Aucun scan d’accès enregistré.</EmptyState>
          )}
        </CardPanel>
      </div>

      {/* Protection */}
      <CardPanel className="mt-6">
        <StudentSectionTitle title="Protection de vos supports" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex gap-4 rounded-xl bg-slate-50 p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Gérez immédiatement une carte perdue</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Le bouton de blocage désactive la carte dans le compte. Les demandes de remplacement restent soumises à
                validation par l’établissement.
              </p>
            </div>
          </div>
          <div className="flex gap-4 rounded-xl bg-slate-50 p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700">
              <Radio size={18} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Utilisez les données de scan comme historique</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                L’historique reflète les décisions enregistrées par les lecteurs du campus. Il ne contient pas de scans NFC
                non transmis à Kartia.
              </p>
            </div>
          </div>
        </div>
      </CardPanel>
    </StudentShell>
  );
}
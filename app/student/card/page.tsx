import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CardBlockButton } from "@/components/CardBlockButton";
import { CardReplacementRequestButton } from "@/components/CardReplacementRequestButton";
import { StudentCard as Panel, StudentPageHeading, StudentSectionTitle, StudentShell } from "@/components/student/StudentShell";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const PROGRAM = "ENSA KHOURIBGA"; // TODO: add the filière (ex. "GI 2 · ...") from your database

const COLORS = {
  noir: { label: "Noir", card: "from-neutral-800 via-neutral-900 to-black text-white", swatch: "bg-neutral-900", nfc: "text-[#FFD60A]" },
  argent: { label: "Argent", card: "from-neutral-100 via-neutral-300 to-neutral-400 text-neutral-900", swatch: "bg-neutral-300", nfc: "text-[#9A7400]" },
  bleu: { label: "Bleu", card: "from-[#6FB1D6] via-[#5897BC] to-[#3D7294] text-white", swatch: "bg-[#5897BC]", nfc: "text-[#FFE45C]" },
  vert: { label: "Lime", card: "from-[#D1FE17] via-[#D1FE17] to-[#BDE610] text-neutral-950", swatch: "bg-[#D1FE17]", nfc: "text-neutral-950" },
};
type Color = keyof typeof COLORS;
const isColor = (v: unknown): v is Color => typeof v === "string" && Object.hasOwn(COLORS, v);

const FILTERS = { all: "Tous", granted: "Autorisés", refused: "Refusés" };
const fmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Casablanca" });
const day = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Africa/Casablanca" });

/* Demo only: a QR-looking drawing that encodes nothing. */
const FAKE_QR = Array.from({ length: 21 * 21 }, (_, i) => {
  const x = i % 21;
  const y = Math.floor(i / 21);
  const corner = [[0, 0], [14, 0], [0, 14]].find(([cx, cy]) => x >= cx - 1 && x <= cx + 7 && y >= cy - 1 && y <= cy + 7);
  let on = (x * 7 + y * 11 + x * y * 3) % 5 < 2;
  if (corner) {
    const d = Math.max(Math.abs(x - corner[0] - 3), Math.abs(y - corner[1] - 3));
    on = d <= 1 || d === 3;
  }
  return on ? `M${x} ${y}h1v1h-1z` : "";
}).join("");

/* ------------------------------ Card faces -------------------------------- */

const FACE = "absolute inset-0 overflow-hidden rounded-[1.6rem] border border-white/30 bg-gradient-to-br shadow-2xl [backface-visibility:hidden] [-webkit-backface-visibility:hidden] transition-[visibility] duration-0 delay-[350ms] motion-reduce:delay-0";
const VERTICAL = "absolute whitespace-nowrap [writing-mode:vertical-rl]";

function Front({ color, last4 }: { color: Color; last4: string }) {
  return (
    <div className={`face-front ${FACE} ${COLORS[color].card} [transform:rotateY(0deg)_translateZ(1px)]`}>
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent" />
      <p className={`${VERTICAL} right-5 top-6 text-5xl font-black italic tracking-tight`}>KARTIA</p>
      <p className={`${VERTICAL} left-5 top-6 text-base font-bold tracking-[0.15em]`}>•••• {last4}</p>
      <div className="absolute left-[42%] top-9 grid h-16 w-12 grid-cols-3 grid-rows-3 gap-px overflow-hidden rounded-lg bg-neutral-500">
        {Array.from({ length: 9 }, (_, i) => <span key={i} className="bg-gradient-to-br from-neutral-100 to-neutral-400" />)}
      </div>
      <div className={`${VERTICAL} bottom-6 right-6 leading-tight`}>
        <p className="text-2xl font-extrabold">ENSAK</p>
        <p className="text-xs font-semibold">Student</p>
      </div>
      <svg viewBox="0 0 100 100" aria-hidden="true" className={`absolute bottom-6 left-5 size-20 fill-current ${COLORS[color].nfc}`}>
        <path id="seal" fill="none" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
        <circle cx="50" cy="50" r="48" className="fill-none stroke-current opacity-30" />
        <text className="text-[9.5px] font-bold">
          <textPath href="#seal" textLength="230">KARTIA • STUDENT • KARTIA • STUDENT •</textPath>
        </text>
        <g className="fill-none stroke-current stroke-[3]" strokeLinecap="round">
          <path d="M40 43q10 7 20 0M37 51q13 9 26 0M43 36q7 4 14 0" />
        </g>
      </svg>
    </div>
  );
}

function Back({ color, last4, name }: { color: Color; last4: string; name: string }) {
  return (
    <div className={`face-back invisible ${FACE} ${COLORS[color].card} [transform:rotateY(180deg)_translateZ(1px)]`}>
      <div className="absolute inset-y-0 right-5 w-10 bg-gradient-to-r from-neutral-900 via-black to-neutral-800" />
      <p className={`${VERTICAL} left-4 top-6 text-[10px] leading-relaxed opacity-70`}>
        kartia.ensak.ma<br />Démo
      </p>
      <div className="absolute left-16 top-10 grid size-32 place-items-center rounded-xl bg-white p-2 text-neutral-500">
        <svg viewBox="0 0 21 21" role="img" aria-label="QR code de démonstration" className="size-full fill-black">
          <path d={FAKE_QR} />
        </svg>
      </div>
      <div className={`${VERTICAL} left-24 top-48`}>
        <p className="text-2xl font-extrabold">{name}</p>
        <p className="text-[11px] opacity-70">{PROGRAM}</p>
        <p className="text-sm font-bold tracking-[0.25em]">ID {last4}</p>
      </div>
      <p className={`${VERTICAL} bottom-6 left-5 text-3xl font-black italic`}>KARTIA</p>
      <div className="absolute bottom-7 right-20 h-16 w-12 rounded-lg bg-gradient-to-br from-sky-200 via-pink-200 to-lime-300" />
    </div>
  );
}

/* --------------------------------- Page ----------------------------------- */

export default async function StudentCardPage({ searchParams }: { searchParams: Promise<{ card?: string; filter?: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role: string };
  if (actor.role !== "STUDENT") redirect("/dashboard");

  async function saveColor(formData: FormData) {
    "use server";
    const current = (await auth())?.user as { id: string; role: string } | undefined;
    const cardId = formData.get("cardId");
    const design = formData.get("design");
    if (current?.role !== "STUDENT" || typeof cardId !== "string" || !isColor(design)) return;
    await prisma.card.updateMany({ where: { id: cardId, userId: current.id }, data: { design } });
    revalidatePath("/student/card");
  }

  const since = new Date();
  since.setDate(since.getDate() - 30);
  const params = await searchParams;
  const filter = params.filter === "granted" || params.filter === "refused" ? params.filter : "all";
  const include = { accessPoint: { select: { name: true, location: true } } };

  const [user, month, history, pending] = await Promise.all([
    prisma.user.findUnique({
      where: { id: actor.id },
      select: {
        name: true,
        email: true,
        cards: { orderBy: { createdAt: "desc" }, select: { id: true, uid: true, blocked: true, createdAt: true, design: true } },
      },
    }),
    prisma.accessLog.findMany({ where: { userId: actor.id, createdAt: { gte: since } }, include }),
    prisma.accessLog.findMany({
      where: { userId: actor.id, ...(filter === "all" ? {} : { granted: filter === "granted" }) },
      orderBy: { createdAt: "desc" },
      take: 10,
      include,
    }),
    prisma.cardReplacementRequest.findMany({ where: { requestedById: actor.id, status: "PENDING" }, select: { cardId: true } }),
  ]);
  if (!user) redirect("/login");

  const card = user.cards.find((c) => c.id === params.card) ?? user.cards.find((c) => !c.blocked) ?? user.cards[0];
  const isPending = pending.some((p) => p.cardId === card?.id);
  const color: Color = isColor(card?.design) ? card.design : "noir";
  const last4 = card?.uid.slice(-4).toUpperCase() ?? "";
  const [first, ...rest] = user.name.trim().split(/\s+/);
  const shortName = `${first} ${rest.length ? rest[rest.length - 1][0] + "." : ""}`.toUpperCase();

  const points = new Map<string, { name: string; location: string | null; total: number; refused: number }>();
  for (const log of month) {
    const p = points.get(log.accessPointId) ?? { ...log.accessPoint, total: 0, refused: 0 };
    p.total += 1;
    if (!log.granted) p.refused += 1;
    points.set(log.accessPointId, p);
  }
  const refused = month.filter((l) => !l.granted).length;
  const stats = [
    ["Scans sur 30 jours", month.length],
    ["Accès autorisés", month.length - refused],
    ["Accès refusés", refused],
    ["Points d’accès visités", points.size],
  ];

  const state = isPending
    ? { label: "Remplacement en attente", dot: "bg-amber-400", help: "L’établissement doit valider votre demande." }
    : card?.blocked
      ? { label: "Carte bloquée", dot: "bg-rose-500", help: "La carte est désactivée dans votre compte." }
      : { label: "Carte active", dot: "bg-emerald-400", help: "Votre carte est utilisable." };
  const href = (next: { card?: string; filter?: string }) => ({ pathname: "/student/card", query: { card: card?.id, filter, ...next } });

  return (
    <StudentShell active="/student/card" name={user.name} email={user.email}>
      <StudentPageHeading eyebrow="Votre identité campus" title="Ma carte" description="Votre carte, son état et vos passages sur le campus." />

      {!card ? (
        <Panel>
          <p className="py-12 text-center text-sm text-slate-500">
            Aucune carte n’est associée à votre compte. Contactez l’administration pour en obtenir une.
          </p>
        </Panel>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <section aria-label="Aperçu de la carte" className="overflow-hidden rounded-3xl bg-black px-4 py-8 text-center text-white">
            <input id="flip" type="checkbox" className="peer sr-only" />
            <div className="relative mx-auto w-[17.5rem] [perspective:1400px] peer-checked:[&>div]:[transform:rotateY(180deg)] peer-checked:[&_.face-front]:invisible peer-checked:[&_.face-back]:visible">
              <div className={`relative z-10 aspect-[54/86] text-left transition-transform duration-700 ease-in-out [transform-style:preserve-3d] motion-reduce:transition-none ${card.blocked ? "[&>div]:grayscale" : ""}`}>
                <Front color={color} last4={last4} />
                <Back color={color} last4={last4} name={shortName} />
              </div>
              <div aria-hidden="true" className="relative -mx-8 -mt-6 h-20 rounded-[50%] border border-white/40 bg-gradient-to-b from-neutral-500 to-neutral-900 shadow-[0_0_60px_rgba(255,255,255,0.25)]" />
            </div>

            <label htmlFor="flip" className="mt-6 inline-block cursor-pointer rounded-full border border-white/30 px-5 py-2 text-sm font-medium hover:bg-white/10 peer-focus-visible:ring-2 peer-focus-visible:ring-white">
              Retourner la carte
            </label>

            <form action={saveColor} className="mt-5 flex justify-center gap-3">
              <input type="hidden" name="cardId" value={card.id} />
              {Object.entries(COLORS).map(([key, c]) => (
                <button
                  key={key}
                  name="design"
                  value={key}
                  aria-label={`Couleur ${c.label}`}
                  aria-pressed={key === color}
                  className={`h-14 w-9 rounded-lg border border-white/30 ${c.swatch} ${key === color ? "ring-2 ring-white ring-offset-2 ring-offset-black" : ""}`}
                />
              ))}
            </form>
          </section>

          <Panel>
            <p className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <span className={`size-2.5 rounded-full ${state.dot}`} />
              {state.label}
            </p>
            <p className="mt-1 text-sm text-slate-500">{state.help}</p>

            {user.cards.length > 1 && (
              <nav aria-label="Vos cartes" className="mt-4 flex flex-wrap gap-2">
                {user.cards.map((c) => (
                  <Link key={c.id} href={href({ card: c.id })} scroll={false} className={`rounded-lg border px-3 py-1.5 text-sm ${c.id === card.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-600"}`}>
                    •••• {c.uid.slice(-4).toUpperCase()}
                  </Link>
                ))}
              </nav>
            )}

            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {[["Titulaire", user.name], ["E-mail", user.email], ["Établissement", PROGRAM], ["UID", card.uid], ["Ajoutée le", day.format(card.createdAt)]].map(([term, value]) => (
                <div key={term} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">{term}</dt>
                  <dd className="break-all text-right font-medium text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 flex flex-wrap gap-2">
              <CardBlockButton key={`b-${card.id}`} cardId={card.id} blocked={card.blocked} />
              <CardReplacementRequestButton key={`r-${card.id}`} cardId={card.id} blocked={card.blocked} hasPendingRequest={isPending} />
            </div>
            <p className="mt-4 text-sm text-slate-500">
              En cas de perte, bloquez la carte puis demandez un remplacement, soumis à la validation de l’établissement. La couleur ne change que l’apparence numérique.
            </p>
          </Panel>
        </div>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Panel>
          <StudentSectionTitle title="Points d’accès" detail="Activité des 30 derniers jours" />
          {points.size ? (
            <ul className="space-y-4">
              {[...points].sort((a, b) => b[1].total - a[1].total).map(([id, p]) => (
                <li key={id} className="text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="font-semibold text-slate-900">{p.name}</span>
                    <span className="text-slate-600">{p.total} scan(s)</span>
                  </div>
                  <p className="text-xs text-slate-500">{p.location || "Lieu non renseigné"}{p.refused > 0 && `, ${p.refused} refusé(s)`}</p>
                  <progress value={p.total} max={month.length} className="mt-1 h-1.5 w-full accent-teal-700" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Aucun passage sur cette période.</p>
          )}
        </Panel>

        <Panel>
          <StudentSectionTitle title="Historique" detail="Les 10 derniers scans transmis à Kartia" />
          <nav aria-label="Filtrer l’historique" className="mb-3 flex gap-2">
            {Object.entries(FILTERS).map(([key, label]) => (
              <Link key={key} href={href({ filter: key })} scroll={false} aria-current={key === filter ? "true" : undefined} className={`rounded-full px-3 py-1 text-sm ${key === filter ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"}`}>
                {label}
              </Link>
            ))}
          </nav>
          {history.length ? (
            <ul className="divide-y divide-slate-100">
              {history.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{s.accessPoint.name}</p>
                    <p className="text-xs text-slate-500">{fmt.format(s.createdAt)}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${s.granted ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>
                    {s.granted ? "Autorisé" : "Refusé"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">Aucun scan pour ce filtre.</p>
          )}
        </Panel>
      </div>
    </StudentShell>
  );
}
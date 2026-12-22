
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CardBlockButton } from "@/components/CardBlockButton";
import { CardReplacementRequestButton } from "@/components/CardReplacementRequestButton";
import {
  StudentCard as Panel,
  StudentPageHeading,
  StudentSectionTitle,
  StudentShell,
} from "@/components/student/StudentShell";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const PROGRAM = "ENSA KHOURIBGA";

const COLORS = {
  noir: {
    label: "Noir",
    card: "from-[#242B35] via-[#111827] to-[#05070A] text-white",
    swatch: "bg-[#111827]",
    nfc: "text-[#FFD60A]",
  },
  argent: {
    label: "Argent",
    card: "from-[#F8FAFC] via-[#DCE3EA] to-[#AEBBC8] text-[#172033]",
    swatch: "bg-[#C4CED8]",
    nfc: "text-[#9A7400]",
  },
  bleu: {
    label: "Bleu",
    card: "from-[#2196D2] via-[#147EBB] to-[#07568C] text-white",
    swatch: "bg-[#147EBB]",
    nfc: "text-[#FFE45C]",
  },
  vert: {
    label: "Lime",
    card: "from-[#D1FE17] via-[#D1FE17] to-[#D1FE17] text-[#253500]",
    swatch: "bg-[#D1FE17]",
    nfc: "text-[#253500]",
  },
};

type Color = keyof typeof COLORS;

const isColor = (v: unknown): v is Color =>
  typeof v === "string" && Object.hasOwn(COLORS, v);

const FILTERS = {
  all: "Tous",
  granted: "Autorisés",
  refused: "Refusés",
};

const fmt = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Casablanca",
});

const day = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeZone: "Africa/Casablanca",
});

/* -------------------------------------------------------------------------- */
/* Demo QR code                                                               */
/* -------------------------------------------------------------------------- */

const FAKE_QR = Array.from({ length: 21 * 21 }, (_, i) => {
  const x = i % 21;
  const y = Math.floor(i / 21);

  const corner = [
    [0, 0],
    [14, 0],
    [0, 14],
  ].find(
    ([cx, cy]) =>
      x >= cx - 1 &&
      x <= cx + 7 &&
      y >= cy - 1 &&
      y <= cy + 7
  );

  let on = (x * 7 + y * 11 + x * y * 3) % 5 < 2;

  if (corner) {
    const d = Math.max(
      Math.abs(x - corner[0] - 3),
      Math.abs(y - corner[1] - 3)
    );
    on = d <= 1 || d === 3;
  }

  return on ? `M${x} ${y}h1v1h-1z` : "";
}).join("");

/* -------------------------------------------------------------------------- */
/* Shared card styles                                                         */
/* -------------------------------------------------------------------------- */

const FACE =
  "absolute inset-0 overflow-hidden rounded-[1.35rem] border border-white/25 bg-gradient-to-br shadow-2xl [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";

/* -------------------------------------------------------------------------- */
/* Front of the card                                                          */
/* -------------------------------------------------------------------------- */

function Front({
  color,
  last4,
}: {
  color: Color;
  last4: string;
}) {
  return (
    <div
      className={`face-front ${FACE} ${COLORS[color].card} [transform:rotateY(0deg)_translateZ(1px)]`}
    >
      {/* Light effect */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent" />

      {/* Decorative circles */}
      <div className="absolute -right-16 -top-20 size-64 rounded-full border border-current/10" />
      <div className="absolute -right-8 -top-12 size-48 rounded-full border border-current/10" />

      {/* Header */}
      <div className="absolute left-6 right-6 top-5 flex items-center justify-between">
        <p className="text-2xl font-black italic tracking-tight">
          KARTATI
        </p>

        <span className="rounded-full border border-current/20 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.2em]">
          Student ID
        </span>
      </div>

      {/* Chip */}
      <div className="absolute left-7 top-[36%] h-11 w-14 overflow-hidden rounded-lg border border-black/20 bg-gradient-to-br from-[#F7E8B0] via-[#D5BD79] to-[#A88D4B] shadow-inner">
        <div className="grid h-full grid-cols-2 grid-rows-2">
          {Array.from({ length: 4 }, (_, i) => (
            <span
              key={i}
              className="border border-black/20"
            />
          ))}
        </div>
      </div>

      {/* Card number */}
      <p className="absolute left-7 top-[64%] text-sm font-semibold tracking-[0.2em]">
        •••• •••• •••• {last4}
      </p>

      {/* Bottom information */}
      <div className="absolute bottom-5 left-7 right-7 flex items-end justify-between">
        <div>
          <p className="text-[9px] font-medium uppercase tracking-[0.2em] opacity-70">
            Institution
          </p>

          <p className="mt-1 text-sm font-extrabold tracking-wide">
            ENSAK
          </p>
        </div>

        {/* NFC icon */}
        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          className={`size-10 fill-current ${COLORS[color].nfc}`}
        >
          <path
            d="M50 15 Q85 50 50 85 M35 25 Q65 50 35 75 M20 35 Q45 50 20 65"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Back of the card                                                           */
/* -------------------------------------------------------------------------- */

function Back({
  color,
  last4,
  name,
}: {
  color: Color;
  last4: string;
  name: string;
}) {
  return (
    <div
      className={`face-back invisible ${FACE} ${COLORS[color].card} [transform:rotateY(180deg)_translateZ(1px)]`}
    >
      {/* Magnetic stripe */}
      <div className="absolute inset-x-0 top-7 h-10 bg-gradient-to-r from-neutral-900 via-black to-neutral-800" />

      {/* QR code */}
      <div className="absolute bottom-5 left-6 grid size-[6.5rem] place-items-center rounded-xl bg-white p-2">
        <svg
          viewBox="0 0 21 21"
          role="img"
          aria-label="QR code de démonstration"
          className="size-full fill-black"
        >
          <path d={FAKE_QR} />
        </svg>
      </div>

      {/* Student details */}
      <div className="absolute bottom-7 left-[9rem] right-5">
        <p className="text-[9px] font-bold uppercase tracking-[0.2em] opacity-60">
          Card holder
        </p>

        <p className="mt-1 truncate text-lg font-extrabold">
          {name}
        </p>

        <p className="mt-1 text-[10px] font-semibold opacity-70">
          {PROGRAM}
        </p>

        <p className="mt-3 text-xs font-bold tracking-[0.2em]">
          ID •••• {last4}
        </p>

        <p className="mt-2 text-[9px] opacity-60">
          kartia.ensak.ma · Student identity
        </p>
      </div>

      {/* Brand */}
      <p className="absolute right-6 top-4 text-sm font-black italic tracking-wider">
        KARTATI
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default async function StudentCardPage({
  searchParams,
}: {
  searchParams: Promise<{
    card?: string;
    filter?: string;
  }>;
}) {
  const session = await auth();

  if (!session?.user) redirect("/login");

  const actor = session.user as {
    id: string;
    role: string;
  };

  if (actor.role !== "STUDENT") redirect("/dashboard");

  /* ------------------------------------------------------------------------ */
  /* Server action: change card color                                         */
  /* ------------------------------------------------------------------------ */

  async function saveColor(formData: FormData) {
    "use server";

    const current = (await auth())?.user as
      | { id: string; role: string }
      | undefined;

    const cardId = formData.get("cardId");
    const design = formData.get("design");

    if (
      current?.role !== "STUDENT" ||
      typeof cardId !== "string" ||
      !isColor(design)
    ) {
      return;
    }

    await prisma.card.updateMany({
      where: {
        id: cardId,
        userId: current.id,
      },
      data: {
        design,
      },
    });

    revalidatePath("/student/card");
  }

  /* ------------------------------------------------------------------------ */
  /* Database queries                                                         */
  /* ------------------------------------------------------------------------ */

  const since = new Date();
  since.setDate(since.getDate() - 30);

  const params = await searchParams;

  const filter =
    params.filter === "granted" || params.filter === "refused"
      ? params.filter
      : "all";

  const include = {
    accessPoint: {
      select: {
        name: true,
        location: true,
      },
    },
  };

  const [user, month, history, pending] = await Promise.all([
    prisma.user.findUnique({
      where: { id: actor.id },
      select: {
        name: true,
        email: true,
        cards: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            uid: true,
            blocked: true,
            createdAt: true,
            design: true,
          },
        },
      },
    }),

    prisma.accessLog.findMany({
      where: {
        userId: actor.id,
        createdAt: { gte: since },
      },
      include,
    }),

    prisma.accessLog.findMany({
      where: {
        userId: actor.id,
        ...(filter === "all"
          ? {}
          : { granted: filter === "granted" }),
      },
      orderBy: { createdAt: "desc" },
      take: 10,
      include,
    }),

    prisma.cardReplacementRequest.findMany({
      where: {
        requestedById: actor.id,
        status: "PENDING",
      },
      select: {
        cardId: true,
      },
    }),
  ]);

  if (!user) redirect("/login");

  /* ------------------------------------------------------------------------ */
  /* Card information                                                         */
  /* ------------------------------------------------------------------------ */

  const card =
    user.cards.find((c) => c.id === params.card) ??
    user.cards.find((c) => !c.blocked) ??
    user.cards[0];

  const isPending = pending.some(
    (p) => p.cardId === card?.id
  );

  const color: Color = isColor(card?.design)
    ? card.design
    : "noir";

  const last4 = card?.uid.slice(-4).toUpperCase() ?? "";

  const [first, ...rest] = user.name.trim().split(/\s+/);

  const shortName =
    `${first} ${rest.length ? rest[rest.length - 1][0] + "." : ""}`.toUpperCase();

  /* ------------------------------------------------------------------------ */
  /* Access statistics                                                        */
  /* ------------------------------------------------------------------------ */

  const points = new Map<
    string,
    {
      name: string;
      location: string | null;
      total: number;
      refused: number;
    }
  >();

  for (const log of month) {
    const p = points.get(log.accessPointId) ?? {
      ...log.accessPoint,
      total: 0,
      refused: 0,
    };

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

  /* ------------------------------------------------------------------------ */
  /* Card state                                                               */
  /* ------------------------------------------------------------------------ */

  const state = isPending
    ? {
        label: "Remplacement en attente",
        dot: "bg-amber-400",
        help: "L’établissement doit valider votre demande.",
      }
    : card?.blocked
      ? {
          label: "Carte bloquée",
          dot: "bg-rose-500",
          help: "La carte est désactivée dans votre compte.",
        }
      : {
          label: "Carte active",
          dot: "bg-emerald-400",
          help: "Votre carte est utilisable.",
        };

  const href = (next: {
    card?: string;
    filter?: string;
  }) => ({
    pathname: "/student/card",
    query: {
      card: card?.id,
      filter,
      ...next,
    },
  });

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <StudentShell
      active="/student/card"
      name={user.name}
      email={user.email}
    >
      <StudentPageHeading
        eyebrow="Votre identité campus"
        title="Ma carte"
        description="Votre carte, son état et vos passages sur le campus."
      />

      {!card ? (
        <Panel>
          <p className="py-12 text-center text-sm text-slate-500">
            Aucune carte n’est associée à votre compte.
            Contactez l’administration pour en obtenir une.
          </p>
        </Panel>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          {/* -------------------------------------------------------------- */}
          {/* Card preview                                                    */}
          {/* -------------------------------------------------------------- */}

          <section
            aria-label="Aperçu de la carte"
            className="overflow-hidden rounded-3xl bg-[#080D16] px-4 py-10 text-center text-white sm:px-8"
          >
            <div className="mb-8">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-slate-400">
                Votre carte étudiante
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Personnalisez son apparence
              </p>
            </div>

            {/* Flip controller */}
            <input
              id="flip"
              type="checkbox"
              className="peer sr-only"
            />

            {/* Horizontal card */}
            <div className="relative mx-auto w-full max-w-[27rem] [perspective:1400px] peer-checked:[&_.card-inner]:[transform:rotateY(180deg)] peer-checked:[&_.face-front]:invisible peer-checked:[&_.face-back]:visible">
              <div
                className={`card-inner relative aspect-[86/54] w-full text-left [transform-style:preserve-3d] transition-transform duration-700 ease-in-out motion-reduce:transition-none`}
              >
                <Front
                  color={color}
                  last4={last4}
                />

                <Back
                  color={color}
                  last4={last4}
                  name={shortName}
                />
              </div>

              {/* Shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-5 left-[8%] h-8 w-[84%] rounded-[50%] bg-black/60 blur-xl"
              />
            </div>

            {/* Flip button */}
            <label
              htmlFor="flip"
              className="mt-10 inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/10 peer-focus-visible:ring-2 peer-focus-visible:ring-white"
            >
              <span className="text-base">↻</span>
              Retourner la carte
            </label>

            {/* Color selection */}
            <div className="mt-9">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                Choisir une couleur
              </p>

              <form
                action={saveColor}
                className="flex justify-center gap-5"
              >
                <input
                  type="hidden"
                  name="cardId"
                  value={card.id}
                />

                {Object.entries(COLORS).map(([key, c]) => (
                  <button
                    key={key}
                    type="submit"
                    name="design"
                    value={key}
                    title={c.label}
                    aria-label={`Couleur ${c.label}`}
                    aria-pressed={key === color}
                    className={`size-9 rounded-full border-2 border-white/30 transition-all duration-200 hover:scale-110 ${
                      c.swatch
                    } ${
                      key === color
                        ? "scale-110 ring-2 ring-white ring-offset-4 ring-offset-[#080D16]"
                        : ""
                    }`}
                  />
                ))}
              </form>
            </div>

            {/* Card status */}
            <div className="mt-9 flex items-center justify-center gap-2">
              <span
                className={`size-2 rounded-full ${
                  card.blocked
                    ? "bg-rose-500"
                    : "bg-emerald-400"
                }`}
              />

              <span className="text-xs text-slate-400">
                {card.blocked
                  ? "Carte désactivée"
                  : "Carte prête à être utilisée"}
              </span>
            </div>
          </section>

          {/* -------------------------------------------------------------- */}
          {/* Card details                                                    */}
          {/* -------------------------------------------------------------- */}

          <Panel>
            <p className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <span
                className={`size-2.5 rounded-full ${state.dot}`}
              />

              {state.label}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {state.help}
            </p>

            {/* Multiple cards */}
            {user.cards.length > 1 && (
              <nav
                aria-label="Vos cartes"
                className="mt-4 flex flex-wrap gap-2"
              >
                {user.cards.map((c) => (
                  <Link
                    key={c.id}
                    href={href({ card: c.id })}
                    scroll={false}
                    className={`rounded-lg border px-3 py-1.5 text-sm ${
                      c.id === card.id
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    •••• {c.uid.slice(-4).toUpperCase()}
                  </Link>
                ))}
              </nav>
            )}

            {/* Details */}
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {[
                ["Titulaire", user.name],
                ["E-mail", user.email],
                ["Établissement", PROGRAM],
                ["UID", card.uid],
                ["Ajoutée le", day.format(card.createdAt)],
              ].map(([term, value]) => (
                <div
                  key={term}
                  className="flex justify-between gap-4 py-2.5"
                >
                  <dt className="text-slate-500">{term}</dt>

                  <dd className="break-all text-right font-medium text-slate-900">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Actions */}
            <div className="mt-4 flex flex-wrap gap-2">
              <CardBlockButton
                key={`b-${card.id}`}
                cardId={card.id}
                blocked={card.blocked}
              />

              <CardReplacementRequestButton
                key={`r-${card.id}`}
                cardId={card.id}
                blocked={card.blocked}
                hasPendingRequest={isPending}
              />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              En cas de perte, bloquez la carte puis demandez
              un remplacement, soumis à la validation de
              l’établissement. La couleur ne change que
              l’apparence numérique.
            </p>
          </Panel>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Statistics                                                         */}
      {/* ------------------------------------------------------------------ */}

      <dl className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-4"
          >
            <dt className="text-sm text-slate-500">
              {label}
            </dt>

            <dd className="mt-1 text-3xl font-bold tabular-nums text-slate-900">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {/* ------------------------------------------------------------------ */}
      {/* Access points and history                                          */}
      {/* ------------------------------------------------------------------ */}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        {/* Access points */}
        <Panel>
          <StudentSectionTitle
            title="Points d’accès"
            detail="Activité des 30 derniers jours"
          />

          {points.size ? (
            <ul className="space-y-4">
              {[...points]
                .sort((a, b) => b[1].total - a[1].total)
                .map(([id, p]) => (
                  <li
                    key={id}
                    className="text-sm"
                  >
                    <div className="flex justify-between gap-3">
                      <span className="font-semibold text-slate-900">
                        {p.name}
                      </span>

                      <span className="text-slate-600">
                        {p.total} scan(s)
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      {p.location || "Lieu non renseigné"}
                      {p.refused > 0 &&
                        `, ${p.refused} refusé(s)`}
                    </p>

                    <progress
                      value={p.total}
                      max={month.length}
                      className="mt-1 h-1.5 w-full accent-teal-700"
                    />
                  </li>
                ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">
              Aucun passage sur cette période.
            </p>
          )}
        </Panel>

        {/* History */}
        <Panel>
          <StudentSectionTitle
            title="Historique"
            detail="Les 10 derniers scans transmis à Kartati"
          />

          <nav
            aria-label="Filtrer l’historique"
            className="mb-3 flex gap-2"
          >
            {Object.entries(FILTERS).map(([key, label]) => (
              <Link
                key={key}
                href={href({
                  filter: key as "all" | "granted" | "refused",
                })}
                scroll={false}
                aria-current={key === filter ? "true" : undefined}
                className={`rounded-full px-3 py-1 text-sm ${
                  key === filter
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>

          {history.length ? (
            <ul className="divide-y divide-slate-100">
              {history.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {s.accessPoint.name}
                    </p>

                    <p className="text-xs text-slate-500">
                      {fmt.format(s.createdAt)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      s.granted
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {s.granted ? "Autorisé" : "Refusé"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">
              Aucun scan pour ce filtre.
            </p>
          )}
        </Panel>
      </div>
    </StudentShell>
  );
}

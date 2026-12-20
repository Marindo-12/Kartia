"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  Clock3,
  Link2,
  Loader2,
  Pause,
  Play,
  Plug,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { ConnectorLogo } from "./connector-logos";

/* -------------------------------------------------------------------------- */
/*  Catalogue & types                                                         */
/* -------------------------------------------------------------------------- */

type Category = "coding" | "ai" | "career";
type Filter = "all" | Category;
export type ConnectorStatus = "connected" | "paused" | "expired";

/** Ligne de connexion d'un étudiant (à fournir par le serveur). */
export type Connection = {
  providerId: string;
  status: ConnectorStatus;
  /** Ex. « @yassine · 148 résolus » */
  detail: string | null;
  /** Points gagnés automatiquement via ce connecteur (30 derniers jours) */
  points: number;
  /** ISO 8601 */
  lastSyncedAt: string | null;
};

type CatalogItem = {
  id: string;
  name: string;
  category: Category;
  vendor: string;
  description: string;
};

const CATALOG: CatalogItem[] = [
  { id: "github", name: "GitHub", category: "coding", vendor: "GitHub", description: "Commits, pull requests et dépôts vérifiés" },
  { id: "leetcode", name: "LeetCode", category: "coding", vendor: "LeetCode", description: "Problèmes résolus et progression par difficulté" },
  { id: "codeforces", name: "Codeforces", category: "coding", vendor: "Codeforces", description: "Rounds Div. 2 et classement de compétition" },
  { id: "replit", name: "Replit", category: "coding", vendor: "Replit", description: "Importez vos Repls déployés et prototypes de hackathon" },
  { id: "cursor", name: "Cursor", category: "ai", vendor: "Anysphere", description: "Sessions de code actives dans l’éditeur IA" },
  { id: "claude-code", name: "Claude Code", category: "ai", vendor: "Anthropic", description: "Journalisez vos workflows d’ingénierie agentique et suites de tests" },
  { id: "codex", name: "Codex", category: "ai", vendor: "OpenAI", description: "Suivez les tâches PR en sandbox et les correctifs automatisés" },
  { id: "lovable", name: "Lovable", category: "ai", vendor: "Lovable", description: "Reliez vos applications full-stack livrées à votre portfolio" },
  { id: "wispr-flow", name: "Wispr Flow", category: "ai", vendor: "Wispr", description: "Synchronisez vos notes dictées et séries vocales" },
  { id: "linkedin", name: "LinkedIn", category: "career", vendor: "LinkedIn", description: "Profil professionnel et certificats synchronisés" },
  { id: "notion", name: "Notion", category: "career", vendor: "Notion", description: "Documents d’étude et notes de cours" },
];

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Tout" },
  { id: "coding", label: "Code" },
  { id: "ai", label: "Outils IA" },
  { id: "career", label: "Carrière" },
];

const STATUS_STYLES: Record<ConnectorStatus, { label: string; className: string }> = {
  connected: { label: "Connecté", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  paused: { label: "En pause", className: "bg-slate-100 text-slate-600 ring-slate-200" },
  expired: { label: "Expiré", className: "bg-rose-50 text-rose-700 ring-rose-200" },
};

/* -------------------------------------------------------------------------- */
/*  Appels serveur                                                            */
/* -------------------------------------------------------------------------- */

/**
 * ⚠️ POINT D'INTÉGRATION : adaptez ces routes à votre backend.
 *  POST   /api/connectors/:id/connect   → { url?: string }  (URL OAuth vers laquelle rediriger)
 *  PATCH  /api/connectors/:id           → { status: "connected" | "paused" }
 *  DELETE /api/connectors/:id
 *  POST   /api/connectors/sync          → synchronise toutes les connexions actives
 */
async function api(path: string, method: string, body?: unknown) {
  const res = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string; message?: string };
  if (res.status === 404) throw new Error("Cette action n’est pas encore disponible côté serveur.");
  if (!res.ok) throw new Error(data.error ?? data.message ?? "L’opération a échoué. Réessayez.");
  return data;
}

function timeAgo(iso: string | null, now: number | null) {
  if (!iso || now === null) return "—";
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "À l’instant";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h`;
  return `${Math.round(hours / 24)} j`;
}

/* -------------------------------------------------------------------------- */
/*  Composants                                                                */
/* -------------------------------------------------------------------------- */

function Mark({ item, size = "md" }: { item: CatalogItem; size?: "md" | "lg" }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-xl border border-slate-200 bg-white shadow-sm ${
        size === "lg" ? "size-12" : "size-10"
      }`}
    >
      <ConnectorLogo id={item.id} className={size === "lg" ? "size-7" : "size-6"} />
    </span>
  );
}

function Kpi({
  label,
  hint,
  icon: Icon,
  value,
  badge,
  tone = "slate",
}: {
  label: string;
  hint: string;
  icon: LucideIcon;
  value: string;
  badge: string;
  tone?: "emerald" | "rose" | "slate";
}) {
  const tones = {
    emerald: { icon: "text-emerald-600", value: "text-slate-900", badge: "bg-emerald-50 text-emerald-800" },
    rose: { icon: "text-rose-600", value: "text-rose-600", badge: "bg-rose-50 text-rose-700" },
    slate: { icon: "text-slate-500", value: "text-slate-900", badge: "bg-slate-100 text-slate-600" },
  }[tone];
  return (
    <article className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-slate-700">{label}</h3>
          <p className="text-xs text-slate-400">{hint}</p>
        </div>
        <Icon size={20} className={tones.icon} aria-hidden />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className={`font-display text-3xl font-bold tabular-nums tracking-tight ${tones.value}`}>{value}</p>
        <span className={`max-w-full truncate rounded-full px-2.5 py-0.5 text-xs font-medium ${tones.badge}`}>{badge}</span>
      </div>
    </article>
  );
}

function StatusPill({ status }: { status: ConnectorStatus }) {
  const s = STATUS_STYLES[status];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${s.className}`}>{s.label}</span>;
}

const btn =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-teal-600 disabled:cursor-not-allowed disabled:opacity-50";

/* -------------------------------------------------------------------------- */
/*  Principal                                                                 */
/* -------------------------------------------------------------------------- */

export function ConnectorsClient({ connections }: { connections: Connection[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => setNow(Date.now()), [connections]);

  const byId = useMemo(() => new Map(connections.map((c) => [c.providerId, c])), [connections]);

  const matches = (item: CatalogItem) => {
    const q = query.trim().toLowerCase();
    return (
      (filter === "all" || item.category === filter) &&
      (!q || `${item.name} ${item.vendor} ${item.description}`.toLowerCase().includes(q))
    );
  };

  const mine = CATALOG.filter((i) => byId.has(i.id) && matches(i));
  const available = CATALOG.filter((i) => !byId.has(i.id) && matches(i));

  const active = connections.filter((c) => c.status === "connected");
  const expired = connections.filter((c) => c.status === "expired");
  const points = active.reduce((sum, c) => sum + c.points, 0);
  const lastSync = connections
    .map((c) => c.lastSyncedAt)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1) ?? null;
  const expiredNames = expired.map((c) => CATALOG.find((i) => i.id === c.providerId)?.name).filter(Boolean).join(", ");

  async function run(key: string, task: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await task();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "L’opération a échoué.");
    } finally {
      setBusy(null);
    }
  }

  const connect = (id: string) =>
    run(id, async () => {
      const data = await api(`/api/connectors/${id}/connect`, "POST");
      if (data.url) window.location.assign(data.url); // redirection OAuth
    });
  const setStatus = (id: string, status: "connected" | "paused") =>
    run(id, async () => void (await api(`/api/connectors/${id}`, "PATCH", { status })));
  const disconnect = (id: string) => run(id, async () => void (await api(`/api/connectors/${id}`, "DELETE")));
  const syncAll = () => run("sync", async () => void (await api("/api/connectors/sync", "POST")));

  return (
    <div className="space-y-6">
      {connections.length === 0 && (
        <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <ShieldAlert size={20} className="mt-0.5 shrink-0" aria-hidden />
          <div>
            <p className="text-sm font-semibold">Aucune connexion externe n’est activée</p>
            <p className="mt-1 text-sm leading-relaxed text-amber-800">
              Vos comptes GitHub, LeetCode, LinkedIn ou Notion ne sont pas reliés à Kartia. Chaque connexion demande votre
              autorisation explicite avant toute synchronisation.
            </p>
          </div>
        </div>
      )}

      {/* Indicateurs */}
      <section aria-label="Résumé des connecteurs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Applications connectées" hint="OAuth et API" icon={Plug} tone="emerald" value={`${active.length} / ${CATALOG.length}`} badge="Actives" />
        <Kpi label="Points gagnés (30 j)" hint="Commits, problèmes, builds" icon={Zap} tone="emerald" value={`+${new Intl.NumberFormat("fr-FR").format(points)}`} badge="pts vérifiés" />
        <Kpi label="Dernière synchronisation" hint="Flux d’activité" icon={Clock3} value={timeAgo(lastSync, now)} badge={lastSync ? "À jour" : "Jamais"} />
        <Kpi label="Alertes de synchro" hint="Réauthentification requise" icon={AlertCircle} tone={expired.length ? "rose" : "slate"} value={String(expired.length)} badge={expiredNames || "Aucune"} />
      </section>

      {/* Recherche + filtres */}
      <section aria-label="Recherche et filtres" className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <label className="relative block flex-1">
          <span className="sr-only">Rechercher un connecteur</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un connecteur…"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Catégories" className="inline-flex gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
                  filter === f.id ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={syncAll}
            disabled={active.length === 0 || busy !== null}
            className={`${btn} h-10 bg-teal-700 px-4 text-white hover:bg-teal-800`}
          >
            <RefreshCw size={15} className={busy === "sync" ? "animate-spin" : ""} />
            {busy === "sync" ? "Synchronisation…" : "Tout synchroniser"}
          </button>
        </div>
      </section>

      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-lg bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <AlertCircle size={16} /> {error}
        </p>
      )}

      {/* Vos connecteurs */}
      <section aria-label="Vos connecteurs" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Vos connecteurs</h2>
          <span className="text-xs font-medium text-slate-500">
            {connections.length} configuré{connections.length > 1 ? "s" : ""}
          </span>
        </div>
        {mine.length ? (
          <ul className="divide-y divide-slate-100">
            {mine.map((item) => {
              const c = byId.get(item.id)!;
              const loading = busy === item.id;
              return (
                <li key={item.id} className="-mx-3 flex flex-col gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <Mark item={item} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-sm font-semibold text-slate-900">{item.name}</h3>
                        <BadgeCheck size={15} className="shrink-0 text-teal-600" aria-label="Vérifié" />
                      </div>
                      <p className="truncate text-sm text-slate-500">
                        {c.status === "expired" ? "Jeton expiré · reconnectez-vous pour reprendre la synchronisation" : c.detail ?? item.description}
                        {c.points > 0 && <span className="font-medium text-emerald-700"> · +{c.points} pts</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 pl-[52px] sm:pl-0">
                    <StatusPill status={c.status} />
                    {c.status === "expired" ? (
                      <button type="button" onClick={() => connect(item.id)} disabled={busy !== null} className={`${btn} bg-slate-900 text-white hover:bg-slate-800`}>
                        {loading ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />} Reconnecter
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setStatus(item.id, c.status === "connected" ? "paused" : "connected")}
                        disabled={busy !== null}
                        className={`${btn} border border-slate-200 text-slate-700 hover:bg-slate-100`}
                      >
                        {loading ? <Loader2 size={14} className="animate-spin" /> : c.status === "connected" ? <Pause size={14} /> : <Play size={14} />}
                        {c.status === "connected" ? "Pause" : "Reprendre"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => disconnect(item.id)}
                      disabled={busy !== null}
                      aria-label={`Déconnecter ${item.name}`}
                      title="Déconnecter"
                      className="grid size-8 place-items-center rounded-lg text-slate-400 outline-none transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            {connections.length ? "Aucun connecteur ne correspond à votre recherche." : "Vous n’avez encore connecté aucun service."}
          </p>
        )}
      </section>

      {/* Catalogue */}
      <section aria-label="Connecteurs disponibles" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Disponibles</h2>
          <span className="text-xs text-slate-500">Cliquez sur « Connecter » pour autoriser l’accès</span>
        </div>
        {available.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {available.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:border-slate-300 hover:bg-slate-50/60">
                <div className="flex min-w-0 gap-3">
                  <Mark item={item} />
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900">{item.name}</h3>
                    <p className="mt-0.5 text-sm leading-snug text-slate-600">{item.description}</p>
                    <p className="mt-1.5 text-xs text-slate-400">Connecteur · Par {item.vendor}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => connect(item.id)}
                  disabled={busy !== null}
                  aria-label={`Connecter ${item.name}`}
                  className={`${btn} shrink-0 bg-teal-50 text-teal-800 hover:bg-teal-100`}
                >
                  {busy === item.id ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}
                  Connecter
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            Aucun connecteur disponible pour ce filtre.
          </p>
        )}
      </section>
    </div>
  );
}
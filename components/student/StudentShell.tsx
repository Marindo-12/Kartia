"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  ArrowDownUp,
  Award,
  ChevronRight,
  Coins,
  CreditCard,
  Flame,
  Gauge,
  History,
  Loader2,
  LogOut,
  Menu,
  Plug,
  Settings2,
  ShoppingBag,
  Trophy,
  X,
  Zap,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/*  Navigation                                                                */
/* -------------------------------------------------------------------------- */

type NavItem = {
  label: string;
  href: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  showPoints?: boolean;
};

type NavGroup = { title: string; items: NavItem[] };

export type LatestTransaction = {
  id: string;
  amount: number;
  label: string;
  source: string;
  createdAt: string;
};

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Académique",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: Gauge },
      { label: "Points & ledger", href: "/dashboard#ledger", icon: ArrowDownUp, showPoints: true },
      { label: "Carte digitale & NFC", href: "/student/card", icon: CreditCard },
    ],
  },
  {
    title: "Campus",
    items: [
      { label: "Boutique campus", href: "/store", icon: ShoppingBag },
      { label: "Challenges", href: "/missions", icon: Zap },
      { label: "Classement", href: "/leaderboard", icon: Trophy },
      { label: "Portfolio & certificats", href: "/portfolio", icon: Award },
    ],
  },
  {
    title: "Outils",
    items: [{ label: "Connecteurs", href: "/connectors", icon: Plug }],
  },
];

const SETTINGS_ITEM: NavItem = { label: "Paramètres & sécurité", href: "/settings", icon: Settings2 };
const ALL_ITEMS = [...NAV_GROUPS.flatMap((g) => g.items), SETTINGS_ITEM];

function matchesPath(href: string, pathname: string) {
  if (href.includes("#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getInitials(name: string) {
  const letters = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return letters || "K";
}

const nf = new Intl.NumberFormat("fr-FR");

function formatTxDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/* -------------------------------------------------------------------------- */
/*  Collapse icon                                                             */
/* -------------------------------------------------------------------------- */

function CollapseIcon({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.67272 0.522841C10.8339 0.522841 11.76 0.522714 12.4963 0.602493C13.2453 0.683657 13.8789 0.854248 14.4264 1.25197C14.7504 1.48739 15.0355 1.77247 15.2709 2.0965C15.6686 2.64394 15.8392 3.27758 15.9204 4.02655C16.0002 4.7629 16 5.68895 16 6.85014V9.14986C16 10.3111 16.0002 11.2371 15.9204 11.9735C15.8392 12.7224 15.6686 13.3561 15.2709 13.9035C15.0355 14.2275 14.7504 14.5126 14.4264 14.748C13.8789 15.1458 13.2453 15.3163 12.4963 15.3975C11.76 15.4773 10.8339 15.4772 9.67272 15.4772H6.3273C5.16611 15.4772 4.24006 15.4773 3.50371 15.3975C2.75474 15.3163 2.1211 15.1458 1.57366 14.748C1.24963 14.5126 0.964549 14.2275 0.729131 13.9035C0.331407 13.3561 0.160817 12.7224 0.0796529 11.9735C-0.000126137 11.2371 1.25338e-09 10.3111 1.25338e-09 9.14986V6.85014C1.25329e-09 5.68895 -0.000126137 4.7629 0.0796529 4.02655C0.160817 3.27758 0.331407 2.64394 0.729131 2.0965C0.964549 1.77247 1.24963 1.48739 1.57366 1.25197C2.1211 0.854248 2.75474 0.683657 3.50371 0.602493C4.24006 0.522714 5.16611 0.522841 6.3273 0.522841H9.67272ZM5.54303 1.88715V14.1118C5.78636 14.1128 6.04709 14.1169 6.3273 14.1169H9.67272C10.8639 14.1169 11.7032 14.1164 12.3493 14.0465C12.9824 13.9779 13.3497 13.8494 13.6268 13.6482C13.8354 13.4966 14.0195 13.3125 14.1711 13.1039C14.3723 12.8268 14.5007 12.4595 14.5693 11.8264C14.6393 11.1803 14.6398 10.341 14.6398 9.14986V6.85014C14.6398 5.65896 14.6393 4.81967 14.5693 4.1736C14.5007 3.54048 14.3723 3.17318 14.1711 2.89609C14.0195 2.68747 13.8354 2.50337 13.6268 2.35179C13.3497 2.1506 12.9824 2.02212 12.3493 1.95353C11.7032 1.88358 10.8639 1.88307 9.67272 1.88307H6.3273C6.04709 1.88307 5.78636 1.8862 5.54303 1.88715ZM4.1828 1.91166C3.99125 1.9216 3.8148 1.93577 3.65076 1.95353C3.01764 2.02212 2.65034 2.1506 2.37325 2.35179C2.16463 2.50337 1.98052 2.68747 1.82895 2.89609C1.62776 3.17318 1.49928 3.54048 1.43069 4.1736C1.36074 4.81967 1.36023 5.65896 1.36023 6.85014V9.14986C1.36023 10.341 1.36074 11.1803 1.43069 11.8264C1.49928 12.4595 1.62776 12.8268 1.82895 13.1039C1.98052 13.3125 2.16463 13.4966 2.37325 13.6482C2.65034 13.8494 3.01764 13.9779 3.65076 14.0465C3.81478 14.0642 3.99127 14.0774 4.1828 14.0873V1.91166Z"
        fill="currentColor"
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Theme toggle                                                              */
/* -------------------------------------------------------------------------- */

function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("kartia-theme");
    const prefers = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = stored ? stored === "dark" : prefers;
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggle = () => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("kartia-theme", next ? "dark" : "light");
      return next;
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Activer le mode clair" : "Activer le mode sombre"}
      className="grid size-10 place-items-center rounded-lg text-slate-500 outline-none transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
    >
      {dark ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Header points widget with hover history                                   */
/* -------------------------------------------------------------------------- */

function HeaderPointsWidget({
  points,
  meritScore,
  levelLabel,
  levelClassName,
  streak,
  latestTransactions,
}: {
  points: number;
  meritScore?: number;
  levelLabel?: string;
  levelClassName?: string;
  streak?: number;
  latestTransactions?: LatestTransaction[];
}) {
  const transactions = latestTransactions ?? [];

  return (
    <div className="group relative">
      <Link
        href="/dashboard#ledger"
        aria-label={`Solde : ${nf.format(points)} points. Voir l'historique.`}
        className="flex h-10 items-center gap-2 rounded-xl border border-teal-200/80 bg-gradient-to-r from-teal-50 to-emerald-50 px-2.5 text-sm font-semibold text-teal-900 shadow-sm outline-none transition-all hover:border-teal-300 hover:shadow-md focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-teal-900 dark:from-teal-950/80 dark:to-emerald-950/60 dark:text-teal-100 dark:hover:border-teal-800"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-teal-700 text-white shadow-sm dark:bg-teal-600">
          <Coins size={15} />
        </span>
        <span className="flex items-baseline gap-1">
          <span className="tabular-nums">{nf.format(points)}</span>
          <span className="text-xs font-medium text-teal-600 dark:text-teal-300">pts</span>
        </span>
      </Link>

      {/* Hover card (avec pont invisible pt-2 pour éviter la perte de survol) */}
      <div className="invisible absolute right-0 top-full z-50 w-80 translate-y-1 pt-2 opacity-0 transition-all duration-200 ease-out group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          {/* Résumé */}
          <div className="border-b border-slate-100 bg-gradient-to-br from-teal-50/80 to-white p-4 dark:border-slate-800 dark:from-teal-950/40 dark:to-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Solde disponible</p>
                <p className="mt-0.5 font-display text-2xl font-bold tabular-nums text-teal-800 dark:text-teal-200">
                  {nf.format(points)} <span className="text-sm font-medium text-teal-600 dark:text-teal-400">pts</span>
                </p>
              </div>
              {levelLabel && (
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                    levelClassName ?? "bg-slate-100 text-slate-700 ring-slate-300"
                  }`}
                >
                  {levelLabel}
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {meritScore !== undefined && (
                <div className="flex items-center gap-2 rounded-lg bg-white/80 px-2.5 py-2 ring-1 ring-slate-200/70 dark:bg-slate-900/70 dark:ring-slate-700">
                  <Award size={14} className="shrink-0 text-amber-500" />
                  <span className="text-slate-500 dark:text-slate-400">Mérite</span>
                  <strong className="ml-auto tabular-nums text-slate-900 dark:text-white">
                    {nf.format(meritScore)}
                  </strong>
                </div>
              )}
              {streak !== undefined && (
                <div className="flex items-center gap-2 rounded-lg bg-white/80 px-2.5 py-2 ring-1 ring-slate-200/70 dark:bg-slate-900/70 dark:ring-slate-700">
                  <Flame size={14} className="shrink-0 text-rose-500" />
                  <span className="text-slate-500 dark:text-slate-400">Série</span>
                  <strong className="ml-auto tabular-nums text-slate-900 dark:text-white">
                    {streak} j
                  </strong>
                </div>
              )}
            </div>
          </div>

          {/* Dernier historique */}
          <div className="p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <History size={13} className="text-teal-600" />
                Dernier historique
              </p>
              <Link
                href="/dashboard#ledger"
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 dark:text-teal-400 dark:hover:text-teal-200"
              >
                Tout voir <ChevronRight size={12} />
              </Link>
            </div>

            {transactions.length > 0 ? (
              <ul className="space-y-2">
                {transactions.slice(0, 3).map((tx) => {
                  const positive = tx.amount >= 0;
                  return (
                    <li
                      key={tx.id}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <span
                        className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                          positive
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                        }`}
                        aria-hidden
                      >
                        {positive ? "+" : "−"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {tx.label}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                          <span className="capitalize">{tx.source.replaceAll("_", " ").toLowerCase()}</span>
                          <span aria-hidden>·</span>
                          <span>{formatTxDate(tx.createdAt)}</span>
                        </p>
                      </div>
                      <strong
                        className={`shrink-0 text-xs font-bold tabular-nums ${
                          positive
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {positive ? "+" : "−"}
                        {nf.format(Math.abs(tx.amount))}
                      </strong>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Aucune transaction récente.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Shell                                                                     */
/* -------------------------------------------------------------------------- */

export function StudentShell({
  children,
  active,
  name,
  email,
  points,
  meritScore,
  levelLabel,
  levelClassName,
  streak,
  latestTransactions,
}: {
  children: ReactNode;
  active?: string;
  name: string;
  email: string;
  points?: number;
  meritScore?: number;
  levelLabel?: string;
  levelClassName?: string;
  streak?: number;
  latestTransactions?: LatestTransaction[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const initials = useMemo(() => getInitials(name), [name]);

  const isActive = (href: string) => (active ? active === href : matchesPath(href, pathname));
  const currentLabel = ALL_ITEMS.find((item) => isActive(item.href))?.label ?? "Dashboard";

  useEffect(() => {
    const stored = localStorage.getItem("kartia-sidebar-collapsed");
    if (stored === "true") setCollapsed(true);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("kartia-sidebar-collapsed", String(next));
      return next;
    });
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      // Adaptez ici si vous utilisez NextAuth (signOut) ou une route dédiée.
      await fetch("/api/auth/signout", { method: "POST", credentials: "include" }).catch(() => null);
      await fetch("/api/logout", { method: "POST", credentials: "include" }).catch(() => null);
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const sidebarWidth = collapsed ? "w-[76px]" : "w-72";
  const contentPad = collapsed ? "lg:pl-[76px]" : "lg:pl-72";

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
      {/* ------------------------------ Sidebar ------------------------------ */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
          "transition-[transform,width] duration-200 ease-out motion-reduce:transition-none",
          sidebarWidth,
          "lg:translate-x-0",
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full",
        ].join(" ")}
      >
        {/* Brand + collapse */}
        <div
          className={[
            "flex shrink-0 items-center gap-2 border-b border-slate-100 px-3 dark:border-slate-800",
            collapsed ? "flex-col justify-center gap-1.5 py-2" : "h-16 flex-row",
          ].join(" ")}
        >
          <Link
            href="/"
            aria-label="Kartati – tableau de bord étudiant"
            className={[
              "flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900",
              collapsed ? "justify-center" : "min-w-0 flex-1",
            ].join(" ")}
          >
            <img
              src="/images/logob.png"
              alt="Kartati"
              className="size-9 shrink-0 rounded-xl object-contain"
            />
            {!collapsed && (
              <span className="flex items-center gap-2 overflow-hidden">
                <span className="font-[family-name:var(--font-newsreader)] text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Kartati<span className="text-teal-600">.</span>
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  Campus
                </span>
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Déplier la navigation" : "Réduire la navigation"}
            aria-expanded={!collapsed}
            title={collapsed ? "Déplier" : "Réduire"}
            className="hidden size-9 shrink-0 place-items-center rounded-lg text-slate-400 outline-none transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-teal-600 lg:grid dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <CollapseIcon className={collapsed ? "rotate-180 transition-transform" : "transition-transform"} />
          </button>
        </div>

        {/* Links */}
        <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-4">
          {NAV_GROUPS.map((group, index) => (
            <div key={group.title} className={index > 0 ? "mt-6" : undefined}>
              {!collapsed && (
                <p className="px-3 pb-2 text-xs font-medium text-slate-400 dark:text-slate-500">{group.title}</p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <NavLink
                      item={item}
                      active={isActive(item.href)}
                      points={points}
                      collapsed={collapsed}
                      onNavigate={() => setMobileOpen(false)}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom : Paramètres + Bouton de déconnexion */}
        <div className="shrink-0 border-t border-slate-100 p-2 dark:border-slate-800">
          <NavLink
            item={SETTINGS_ITEM}
            active={isActive(SETTINGS_ITEM.href)}
            collapsed={collapsed}
            onNavigate={() => setMobileOpen(false)}
          />

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={collapsed ? "Se déconnecter" : undefined}
            className={[
              "mt-2 flex w-full items-center gap-3 rounded-xl p-2.5 text-sm font-medium outline-none transition-colors",
              "text-rose-600 hover:bg-rose-50 hover:text-rose-700 focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60",
              "dark:text-rose-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300",
              collapsed ? "justify-center px-0" : "text-left",
            ].join(" ")}
          >
            {loggingOut ? (
              <Loader2 size={18} className="shrink-0 animate-spin" />
            ) : (
              <LogOut size={18} className="shrink-0" />
            )}
            {!collapsed && (
              <span className="flex-1 truncate">{loggingOut ? "Déconnexion…" : "Se déconnecter"}</span>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Fermer la navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* ----------------------------- Workspace ----------------------------- */}
      <div className={`transition-[padding] duration-200 ease-out motion-reduce:transition-none ${contentPad}`}>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur-md sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Fermer la navigation" : "Ouvrir la navigation"}
            aria-expanded={mobileOpen}
            className="-ml-2 grid size-10 place-items-center rounded-lg text-slate-600 outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-teal-600 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav aria-label="Fil d'Ariane" className="flex min-w-0 items-center gap-2 text-sm">
            <span className="hidden text-slate-400 sm:inline dark:text-slate-500">Espace étudiant</span>
            <ChevronRight size={14} className="hidden text-slate-300 sm:inline dark:text-slate-600" aria-hidden />
            <strong className="truncate font-semibold text-slate-900 dark:text-white">{currentLabel}</strong>
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 sm:inline-flex dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full rounded-full bg-emerald-500 opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Compte campus actif
            </span>

            {/* Cadre des points avec hover historique */}
            {points !== undefined && (
              <HeaderPointsWidget
                points={points}
                meritScore={meritScore}
                levelLabel={levelLabel}
                levelClassName={levelClassName}
                streak={streak}
                latestTransactions={latestTransactions}
              />
            )}

            <ThemeToggle />

            <Link
              href="/settings"
              aria-label="Paramètres"
              className="grid size-10 place-items-center rounded-lg text-slate-500 outline-none transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Settings2 size={18} />
            </Link>
            <Link href="/settings" aria-label={`Profil de ${name}`} className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
              <Avatar initials={initials} size="sm" />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Internal elements                                                         */
/* -------------------------------------------------------------------------- */

function NavLink({
  item,
  active,
  points,
  collapsed = false,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  points?: number;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={[
        "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors",
        "focus-visible:ring-2 focus-visible:ring-teal-600",
        collapsed ? "justify-center" : "",
        active
          ? "bg-teal-50 text-teal-900 dark:bg-teal-950 dark:text-teal-200"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100",
      ].join(" ")}
    >
      {active && (
        <span className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-teal-600" aria-hidden />
      )}
      <Icon
        size={18}
        strokeWidth={1.8}
        className={
          active
            ? "text-teal-700 dark:text-teal-300"
            : "text-slate-400 transition-colors group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
        }
      />
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {!collapsed && item.showPoints && points !== undefined && (
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {points.toLocaleString("fr-FR")}
        </span>
      )}
    </Link>
  );
}

function Avatar({ initials, size = "md" }: { initials: string; size?: "sm" | "md" }) {
  return (
    <div
      aria-hidden
      className={[
        "grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-600 to-teal-800 font-semibold text-white",
        size === "sm" ? "size-9 text-xs" : "size-10 text-sm",
      ].join(" ")}
    >
      {initials}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page components                                                           */
/* -------------------------------------------------------------------------- */

export function StudentPageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-sm font-medium text-teal-700 dark:text-teal-400">{eyebrow}</p>
        )}
        <h1 className="font-[family-name:var(--font-newsreader)] text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
          {description}
        </p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function StudentCard({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      {children}
    </section>
  );
}

export function StudentSectionTitle({
  title,
  detail,
  href,
  linkLabel,
}: {
  title: string;
  detail?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
        {detail && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{detail}</p>}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 rounded-md text-sm font-medium text-teal-700 outline-none transition-colors hover:text-teal-900 focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-teal-400 dark:hover:text-teal-200"
        >
          {linkLabel}
          <ChevronRight size={14} aria-hidden />
        </Link>
      )}
    </div>
  );
}
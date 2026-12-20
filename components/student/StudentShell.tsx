"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  ArrowDownUp,
  Award,
  ChevronRight,
  CreditCard,
  Gauge,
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
  /** Affiche le solde de points à droite du lien */
  showPoints?: boolean;
};

type NavGroup = { title: string; items: NavItem[] };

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

/** Un lien avec ancre (#ledger) n'est jamais "actif" : seule sa page parente l'est. */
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

/* -------------------------------------------------------------------------- */
/*  Shell                                                                     */
/* -------------------------------------------------------------------------- */

export function StudentShell({
  children,
  active,
  name,
  email,
  points,
}: {
  children: ReactNode;
  /** Optionnel : force l'élément actif. Par défaut, déduit de l'URL. */
  active?: string;
  name: string;
  email: string;
  points?: number;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const initials = useMemo(() => getInitials(name), [name]);

  const isActive = (href: string) => (active ? active === href : matchesPath(href, pathname));
  const currentLabel = ALL_ITEMS.find((item) => isActive(item.href))?.label ?? "Dashboard";

  // Échap ferme le menu + on bloque le scroll de la page derrière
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

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      {/* ------------------------------ Sidebar ------------------------------ */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white",
          "transition-transform duration-200 ease-out motion-reduce:transition-none",
          "lg:translate-x-0",
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full",
        ].join(" ")}
      >
        {/* Marque */}
        <div className="flex h-16 shrink-0 items-center border-b border-slate-100 px-5">
          <Link
            href="/dashboard"
            aria-label="Kartia – tableau de bord étudiant"
            className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-teal-700 font-[family-name:var(--font-newsreader)] text-lg font-bold text-white">
              K
            </span>
            <span className="font-[family-name:var(--font-newsreader)] text-xl font-bold tracking-tight text-slate-900">
              Kartia<span className="text-teal-600">.</span>
            </span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
              Campus
            </span>
          </Link>
        </div>

        {/* Liens */}
        <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group, index) => (
            <div key={group.title} className={index > 0 ? "mt-6" : undefined}>
              <p className="px-3 pb-2 text-xs font-medium text-slate-400">{group.title}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <NavLink item={item} active={isActive(item.href)} points={points} onNavigate={() => setMobileOpen(false)} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bas : paramètres + profil */}
        <div className="shrink-0 border-t border-slate-100 p-3">
          <NavLink item={SETTINGS_ITEM} active={isActive(SETTINGS_ITEM.href)} onNavigate={() => setMobileOpen(false)} />
          <Link
            href="/settings"
            className="mt-2 flex items-center gap-3 rounded-xl p-2.5 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <Avatar initials={initials} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-900">{name}</span>
              <span className="block truncate text-xs text-slate-500">{email}</span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-slate-300" aria-hidden />
          </Link>
        </div>
      </aside>

      {/* Fond sombre mobile */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Fermer la navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* ----------------------------- Workspace ----------------------------- */}
      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Fermer la navigation" : "Ouvrir la navigation"}
            aria-expanded={mobileOpen}
            className="-ml-2 grid size-10 place-items-center rounded-lg text-slate-600 outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-teal-600 lg:hidden"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav aria-label="Fil d'Ariane" className="flex min-w-0 items-center gap-2 text-sm">
            <span className="hidden text-slate-400 sm:inline">Espace étudiant</span>
            <ChevronRight size={14} className="hidden text-slate-300 sm:inline" aria-hidden />
            <strong className="truncate font-semibold text-slate-900">{currentLabel}</strong>
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 sm:inline-flex">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full rounded-full bg-emerald-500 opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Compte campus actif
            </span>
            <Link
              href="/settings"
              aria-label="Paramètres"
              className="grid size-10 place-items-center rounded-lg text-slate-500 outline-none transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <Settings2 size={18} />
            </Link>
            <Avatar initials={initials} size="sm" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Éléments internes                                                         */
/* -------------------------------------------------------------------------- */

function NavLink({ item, active, points, onNavigate }: { item: NavItem; active: boolean; points?: number; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={[
        "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors",
        "focus-visible:ring-2 focus-visible:ring-teal-600",
        active ? "bg-teal-50 text-teal-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
      ].join(" ")}
    >
      {active && <span className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-teal-600" aria-hidden />}
      <Icon
        size={18}
        strokeWidth={1.8}
        className={active ? "text-teal-700" : "text-slate-400 transition-colors group-hover:text-slate-600"}
      />
      <span className="flex-1 truncate">{item.label}</span>
      {item.showPoints && points !== undefined && (
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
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
/*  Composants de page                                                        */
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
        {eyebrow && <p className="mb-1 text-sm font-medium text-teal-700">{eyebrow}</p>}
        <h1 className="font-[family-name:var(--font-newsreader)] text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">{description}</p>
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
      className={`scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}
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
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {detail && <p className="mt-0.5 text-sm text-slate-500">{detail}</p>}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 rounded-md text-sm font-medium text-teal-700 outline-none transition-colors hover:text-teal-900 focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          {linkLabel}
          <ChevronRight size={14} aria-hidden />
        </Link>
      )}
    </div>
  );
}

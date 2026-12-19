"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  ArrowDownUp,
  Award,
  BarChart3,
  ChevronDown,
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

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: Gauge, section: "ACADEMIC" },
  { label: "Points & ledger", href: "/dashboard#ledger", icon: ArrowDownUp },
  { label: "Digital card & NFC", href: "/student/card", icon: CreditCard },
  { label: "Campus store", href: "/store", icon: ShoppingBag, section: "CAMPUS" },
  { label: "Challenges", href: "/missions", icon: Zap },
  { label: "Leaderboard", href: "/leaderboard", icon: Trophy },
  { label: "Portfolio & certs", href: "/portfolio", icon: Award },
  { label: "Connectors", href: "/connectors", icon: Plug, section: "TOOLS" },
];

export function StudentShell({
  children,
  active,
  name,
  email,
  points,
}: {
  children: ReactNode;
  active: string;
  name: string;
  email: string;
  points?: number;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <div className="student-app">
      <aside className={`student-sidebar${mobileOpen ? " is-open" : ""}`}>
        <Link href="/dashboard" className="student-brand" aria-label="Kartia student dashboard">
          <span className="student-brand-mark">K</span>
          <span>Kartia<span className="student-brand-dot">.</span></span>
          <span className="student-brand-caption">CAMPUS</span>
        </Link>

        <div className="student-sidebar-scroll">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.href}>
                {item.section && <p className="student-nav-section">{item.section}</p>}
                <Link
                  href={item.href}
                  aria-current={active === item.href ? "page" : undefined}
                  className={`student-nav-link${active === item.href ? " active" : ""}`}
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{item.label}</span>
                  {item.label === "Points & ledger" && points !== undefined && <span className="student-nav-meta">{points.toLocaleString("fr-FR")}</span>}
                </Link>
              </div>
            );
          })}
        </div>

        <div className="student-sidebar-bottom">
          <Link href="/settings" className={`student-nav-link${active === "/settings" ? " active" : ""}`} onClick={() => setMobileOpen(false)}>
            <Settings2 size={17} strokeWidth={1.8} /><span>Settings & security</span>
          </Link>
          <div className="student-sidebar-profile">
            <div className="student-avatar">{initials || "K"}</div>
            <div className="student-profile-copy"><strong>{name}</strong><span>{email}</span></div>
            <ChevronDown size={15} className="student-profile-chevron" />
          </div>
        </div>
      </aside>

      {mobileOpen && <button className="student-sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}

      <div className="student-workspace">
        <header className="student-topbar">
          <button className="student-mobile-menu" onClick={() => setMobileOpen((open) => !open)} aria-label={mobileOpen ? "Close navigation" : "Open navigation"}>
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="student-breadcrumb"><span>Workspace</span><span>/</span><strong>{navigation.find((item) => item.href === active)?.label ?? "Settings & security"}</strong></div>
          <div className="student-topbar-actions">
            <span className="student-status"><i /> Campus account</span>
            <Link href="/settings" className="student-icon-button" aria-label="Settings"><Settings2 size={17} /></Link>
            <div className="student-avatar student-avatar-small">{initials || "K"}</div>
          </div>
        </header>
        <main className="student-main">{children}</main>
      </div>
    </div>
  );
}

export function StudentPageHeading({ eyebrow, title, description, action }: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="student-page-heading">
      <div><p className="student-eyebrow">{eyebrow}</p><h1>{title}</h1><p className="student-page-description">{description}</p></div>
      {action && <div className="student-heading-action">{action}</div>}
    </header>
  );
}

export function StudentCard({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`student-card ${className}`}>{children}</section>;
}

export function StudentSectionTitle({ title, detail, href, linkLabel }: { title: string; detail?: string; href?: string; linkLabel?: string }) {
  return <div className="student-section-title"><div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>{href && linkLabel && <Link href={href}>{linkLabel}<BarChart3 size={14} /></Link>}</div>;
}

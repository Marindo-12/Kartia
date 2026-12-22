import Image from "next/image";
import Link from "next/link";

/* Liens factices : remplace "#" par les vraies URL quand elles existent. Seul GitHub est réel. */
const GITHUB = "https://github.com/Marindo-12/kartia";

const columns = [
  { title: "Produit", links: [["Pourquoi Kartati", "#"], ["Démo", "#"], ["NFC", "#"], ["Contact", "#"]] },
  { title: "Kartati", links: [["À propos", "#"], ["L’équipe", "#"], ["Presse", "#"], ["Carrières", "#"]] },
  { title: "Légal", links: [["Mentions légales", "#"], ["Confidentialité", "#"], ["CGU", "#"]] },
] as const;

const socials = [
  {
    name: "GitHub", href: GITHUB, external: true,
    icon: <path fill="currentColor" d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.536-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />,
  },
  {
    name: "LinkedIn", href: "#", external: false,
    icon: <path fill="currentColor" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.063 2.063 0 110-4.126 2.063 2.063 0 010 4.126zm1.782 13.019H3.555V9h3.564v11.452z" />,
  },
  {
    name: "Instagram", href: "#", external: false,
    icon: <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" /><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" /><path d="M17.5 6.5h.01" /></g>,
  },
  {
    name: "Email", href: "#", external: false,
    icon: <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M22 6l-10 7L2 6" /></g>,
  },
] as const;

const linkCls = "text-neutral-400 transition-colors hover:text-white focus-visible:text-white focus-visible:outline-none focus-visible:underline underline-offset-4";

export default function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-black px-5 pb-0 pt-16 text-left text-neutral-400 md:px-[4vw] md:pt-20">
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-col gap-12 md:grid md:grid-cols-[1.4fr_repeat(3,1fr)] md:gap-8">
          {/* marque */}
          <div>
            <Link href="/" aria-label="Kartati, accueil" className="inline-flex items-center gap-2 text-white">
              <Image src="/images/logo.png" alt="" width={42} height={28} className="h-7 w-auto" />
              <span className="font-[Newsreader,Georgia,serif] text-[26px] italic leading-none">Kartati</span>
            </Link>
            <p className="mt-4 max-w-[30ch] text-[15px] leading-relaxed">Une carte pour toute la vie du campus.</p>

            <ul className="mt-6 flex gap-2" aria-label="Réseaux sociaux">
              {socials.map((s) => (
                <li key={s.name}>
                  <a
                    href={s.href}
                    aria-label={`Kartati sur ${s.name}`}
                    {...(s.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="inline-flex size-10 items-center justify-center rounded-full border border-white/15 text-neutral-300 transition hover:bg-white hover:text-black focus-visible:bg-white focus-visible:text-black focus-visible:outline-none"
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">{s.icon}</svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* colonnes de liens */}
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-4 !font-sans !text-[11px] font-medium uppercase !tracking-[.2em] text-white">{col.title}</h2>
              <ul className="space-y-3 text-sm">
                {col.links.map(([label, href]) => (
                  <li key={label}><a href={href} className={linkCls}>{label}</a></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* barre du bas */}
        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 py-6 text-[13px] text-neutral-500 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Kartati. Tous droits réservés.</p>
          <p>Conçu pour la vie du campus.</p>
        </div>
      </div>

      {/* grand mot en contour, rogné en bas : même style que le marquee du site */}
      <p aria-hidden="true" className="pointer-events-none -mb-[.2em] select-none text-center font-[Newsreader,Georgia,serif] text-[clamp(90px,24vw,320px)] italic font-light leading-none text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,.14)]">
        Kartati
      </p>
    </footer>
  );
}
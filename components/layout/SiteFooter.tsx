"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";

/* ──────────────────────────────────────────────
   SiteFooter — "white winds" animated footer
   ────────────────────────────────────────────── */

const GITHUB = "https://github.com/Marindo-12/kartia";

const columns = [
  { title: "Produit", links: [["Pourquoi Kartia", "#"], ["Démo", "#"], ["NFC", "#"], ["Contact", "#"]] },
  { title: "Kartia", links: [["À propos", "#"], ["L'équipe", "#"], ["Presse", "#"], ["Carrières", "#"]] },
  { title: "Légal", links: [["Mentions légales", "#"], ["Confidentialité", "#"], ["CGU", "#"]] },
] as const;

const socials = [
  {
    name: "GitHub",
    href: GITHUB,
    external: true,
    color: "#fff",
    bg: "linear-gradient(135deg, #24292e, #1a1e22)",
    icon: (
      <path fill="currentColor" d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.536-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
    ),
  },
  {
    name: "LinkedIn",
    href: "https://linkedin.com/company/kartia",
    external: true,
    color: "#fff",
    bg: "linear-gradient(135deg, #0a66c2, #004182)",
    icon: (
      <path fill="currentColor" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.063 2.063 0 110-4.126 2.063 2.063 0 010 4.126zm1.782 13.019H3.555V9h3.564v11.452z" />
    ),
  },
  {
    name: "Instagram",
    href: "https://instagram.com/kartia",
    external: true,
    color: "#fff",
    bg: "linear-gradient(135deg, #f58529, #dd2a7b, #8134af, #515bd4)",
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
        <path d="M17.5 6.5h.01" />
      </g>
    ),
  },
  {
    name: "Email",
    href: "mailto:hello@kartia.ma",
    external: false,
    color: "#fff",
    bg: "linear-gradient(135deg, #ea4335, #fbbc05, #34a853, #4285f4)",
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M22 6l-10 7L2 6" />
      </g>
    ),
  },
] as const;

const linkCls = "text-neutral-400 transition-colors hover:text-white focus-visible:text-white focus-visible:outline-none focus-visible:underline underline-offset-4";

interface WindLine {
  x: number;
  y: number;
  length: number;
  speed: number;
  opacity: number;
  delay: number;
  isVertical: boolean;
  side: "left" | "right" | "bottom";
}

export default function SiteFooter() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const linesRef = useRef<WindLine[]>([]);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const context = canvasEl.getContext("2d", { alpha: true });
    if (!context) return;

    const ctx: CanvasRenderingContext2D = context;
    let width = 0;
    let height = 0;
    let dpr = 1;

    // Use non-null assertion since we know canvasEl exists after the early return
    const canvas = canvasEl;

    function resize() {
      dpr = window.devicePixelRatio || 1;
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
      generateWindLines();
    }

    // Generate wind lines on resize
    function generateWindLines() {
      const lines: WindLine[] = [];
      const count = Math.floor((width + height) / 80);

      for (let i = 0; i < count; i++) {
        const side = ["left", "right", "bottom"][Math.floor(Math.random() * 3)] as "left" | "right" | "bottom";
        const isVertical = side !== "bottom";

        if (isVertical) {
          // Left or right edge
          const x = side === "left" ? -20 : width + 20;
          lines.push({
            x,
            y: Math.random() * height,
            length: 60 + Math.random() * 120,
            speed: 0.3 + Math.random() * 0.8,
            opacity: 0.1 + Math.random() * 0.3,
            delay: Math.random() * 1000,
            isVertical: true,
            side,
          });
        } else {
          // Bottom edge
          lines.push({
            x: Math.random() * width,
            y: height + 20,
            length: 80 + Math.random() * 150,
            speed: 0.4 + Math.random() * 0.6,
            opacity: 0.1 + Math.random() * 0.25,
            delay: Math.random() * 1000,
            isVertical: false,
            side: "bottom",
          });
        }
      }
      linesRef.current = lines;
    }

    function animate() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const time = Date.now() * 0.001;

      // Draw wind lines
      linesRef.current.forEach((line) => {
        const progress = ((time * line.speed * 50) + line.delay * 0.01) % (height + line.length + 40);

        if (line.isVertical) {
          // Vertical lines (left/right edges) - flow upward
          const startY = height + 20 - progress;
          const endY = startY - line.length;

          if (startY > -20 && endY < height + 20) {
            ctx.beginPath();
            ctx.moveTo(line.x, startY);
            ctx.lineTo(line.x + (line.side === "left" ? 15 : -15), endY);
            ctx.strokeStyle = `rgba(255, 255, 255, ${line.opacity * (0.5 + Math.sin(time * 2 + line.delay) * 0.3)})`;
            ctx.lineWidth = 1 + Math.sin(time * 3 + line.delay) * 0.5;
            ctx.lineCap = "round";
            ctx.stroke();

            // Glow
            ctx.beginPath();
            ctx.moveTo(line.x, startY);
            ctx.lineTo(line.x + (line.side === "left" ? 15 : -15), endY);
            ctx.strokeStyle = `rgba(255, 255, 255, ${line.opacity * 0.2})`;
            ctx.lineWidth = 6;
            ctx.filter = "blur(4px)";
            ctx.stroke();
            ctx.filter = "none";
          }
        } else {
          // Horizontal lines (bottom edge) - flow rightward
          const startX = -20 - progress;
          const endX = startX + line.length;

          if (endX > -20 && startX < width + 20) {
            ctx.beginPath();
            ctx.moveTo(startX, line.y);
            ctx.lineTo(endX, line.y - 10);
            ctx.strokeStyle = `rgba(255, 255, 255, ${line.opacity * (0.5 + Math.sin(time * 2 + line.delay) * 0.3)})`;
            ctx.lineWidth = 1 + Math.sin(time * 3 + line.delay) * 0.5;
            ctx.lineCap = "round";
            ctx.stroke();

            // Glow
            ctx.beginPath();
            ctx.moveTo(startX, line.y);
            ctx.lineTo(endX, line.y - 10);
            ctx.strokeStyle = `rgba(255, 255, 255, ${line.opacity * 0.2})`;
            ctx.lineWidth = 6;
            ctx.filter = "blur(4px)";
            ctx.stroke();
            ctx.filter = "none";
          }
        }
      });

      // Floating particles near edges
      for (let i = 0; i < 15; i++) {
        const seed = i * 1000 + time * 100;
        const x = (seed * 1.7) % (width + 100) - 50;
        const y = height - ((seed * 2.3) % (height + 50));
        const radius = 0.5 + Math.sin(seed * 0.01) * 1.5;
        const alpha = 0.05 + Math.sin(seed * 0.005 + time) * 0.1;

        if (radius > 0.5) {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.fill();
        }
      }

      animationRef.current = requestAnimationFrame(animate);
    }

    resize();
    animate();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  return (
    <footer
      className="relative overflow-hidden border-t border-white/10 bg-black px-5 pb-0 pt-16 text-left text-neutral-400 md:px-[4vw] md:pt-20"
      role="contentinfo"
    >
      {/* Canvas for white winds animation */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      />

      {/* Gradient edge glows */}
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        {/* Left wind glow */}
        <div className="absolute left-0 top-0 bottom-0 w-50 bg-gradient-to-r from-white/5 via-white/10 to-transparent" />
        {/* Right wind glow */}
        <div className="absolute right-0 top-0 bottom-0 w-50 bg-gradient-to-l from-white/5 via-white/10 to-transparent" />
        {/* Bottom wind glow */}
        <div className="absolute bottom-0 left-0 right-0 h-37 bg-gradient-to-t from-white/5 via-white/10 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1240px]">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)] md:gap-8">
          {/* Brand column */}
          <div>
            <Link href="/" aria-label="Kartia, accueil" className="inline-flex items-center gap-2 text-white group">
              <Image src="/images/logo.png" alt="" width={42} height={28} className="h-7 w-auto group-hover:scale-105 transition-transform duration-300" />
              <span className="font-[Newsreader,Georgia,serif] text-[26px] italic leading-none group-hover:text-[28px] transition-all duration-300">Kartia</span>
            </Link>
            <p className="mt-4 max-w-[30ch] text-[15px] leading-relaxed">Une carte pour toute la vie du campus.</p>

            {/* Social Links - Fixed Display */}
            <nav className="mt-6 flex gap-3" aria-label="Réseaux sociaux" role="list">
              {socials.map((s) => (
                <SocialLink
                  key={s.name}
                  name={s.name}
                  href={s.href}
                  external={s.external}
                  color={s.color}
                  bg={s.bg}
                  icon={s.icon}
                />
              ))}
            </nav>
          </div>

          {/* Link columns */}
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="group">
              <h2 className="mb-4 font-sans text-[11px] font-medium uppercase tracking-[.2em] text-white group-hover:text-[12px] transition-all duration-300">{col.title}</h2>
              <ul className="space-y-3 text-sm">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <a
                      href={href}
                      className={linkCls + " relative inline-flex items-center gap-2 group/link"}
                    >
                      {label}
                      <span className="opacity-0 group-hover/link:opacity-100 group-hover/link:translate-x-1 transition-all duration-300" aria-hidden="true">→</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 py-6 text-[13px] text-neutral-500 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Kartia. Tous droits réservés.</p>
          <p>Conçu pour la vie du campus.</p>
        </div>
      </div>

      {/* Large "Kartia" text at bottom - same style as marquee */}
      <p
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 -mb-4 select-none text-center font-[Newsreader,Georgia,serif] text-[clamp(90px,24vw,320px)] italic font-light leading-none text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,.08)]"
      >
        Kartia
      </p>

      <style jsx>{`
        @keyframes socialPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.3); }
          50% { box-shadow: 0 0 0 8px rgba(255, 255, 255, 0); }
        }

        @keyframes windFlow {
          0% { transform: translateX(-100%) skewX(-15deg); opacity: 0; }
          10% { opacity: 0.6; }
          90% { opacity: 0.6; }
          100% { transform: translateX(100%) skewX(-15deg); opacity: 0; }
        }

        .social-link {
          position: relative;
          display: grid;
          place-items: center;
          width: 44px;
          height: 44px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.02);
          color: #e4e7e9;
          text-decoration: none;
          transition: all 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
          overflow: visible;
        }

        .social-link::before {
          content: "";
          position: absolute;
          inset: -2px;
          border-radius: 50%;
          background: var(--social-bg);
          opacity: 0;
          filter: blur(12px);
          transition: opacity 0.4s, transform 0.4s;
          z-index: -1;
          transform: scale(0.8);
        }

        .social-link::after {
          content: "";
          position: absolute;
          inset: -4px;
          border-radius: 50%;
          border: 1px solid transparent;
          transition: border-color 0.4s, transform 0.4s;
          z-index: -2;
        }

        .social-link:hover {
          transform: translateY(-4px) scale(1.1);
          border-color: rgba(255, 255, 255, 0.3);
          background: var(--social-bg);
          color: var(--social-color);
          box-shadow:
            0 16px 32px -8px rgba(0, 0, 0, 0.5),
            0 0 0 1px rgba(255, 255, 255, 0.2);
        }

        .social-link:hover::before {
          opacity: 0.5;
          transform: scale(1.2);
        }

        .social-link:hover::after {
          border-color: var(--social-color);
          transform: scale(1.3);
          animation: socialPulse 1.5s ease-out infinite;
        }

        .social-link:focus-visible {
          outline: 2px solid var(--social-color);
          outline-offset: 3px;
        }

        .social-link svg {
          width: 20px;
          height: 20px;
          transition: transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
        }

        .social-link:hover svg {
          transform: rotate(-12deg) scale(1.15);
        }

        .social-link:active {
          transform: translateY(-2px) scale(1.05);
        }

        /* Wind streak lines - CSS backup for reduced motion */
        .wind-streak {
          position: absolute;
          width: 2px;
          height: 120px;
          background: linear-gradient(180deg, transparent, rgba(255,255,255,0.3), transparent);
          animation: windFlow 8s linear infinite;
          border-radius: 1px;
        }

        .wind-streak-left {
          left: 5%;
          animation-delay: 0s;
        }

        .wind-streak-left:nth-child(2) { left: 8%; animation-delay: 2s; }
        .wind-streak-left:nth-child(3) { left: 12%; animation-delay: 4s; }

        .wind-streak-right {
          right: 5%;
          animation-delay: 1s;
        }

        .wind-streak-right:nth-child(2) { right: 8%; animation-delay: 3s; }
        .wind-streak-right:nth-child(3) { right: 12%; animation-delay: 5s; }

        .wind-streak-bottom {
          bottom: 5%;
          width: 120px;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
          animation: windFlow 10s linear infinite;
        }

        .wind-streak-bottom:nth-child(2) { bottom: 10%; animation-delay: 2s; }
        .wind-streak-bottom:nth-child(3) { bottom: 15%; animation-delay: 4s; }

        @media (max-width: 760px) {
          .social-link {
            width: 40px;
            height: 40px;
          }

          .social-link svg {
            width: 18px;
            height: 18px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .social-link:hover svg {
            transform: scale(1.1);
          }

          .social-link::after {
            animation: none;
          }

          .wind-streak {
            animation: none;
            opacity: 0.3;
          }
        }
      `}</style>
    </footer>
  );
}

/* ──────────────────────────────────────────────
   SocialLink — Individual social button
   ────────────────────────────────────────────── */
interface SocialLinkProps {
  name: string;
  href: string;
  external: boolean;
  color: string;
  bg: string;
  icon: React.ReactNode;
}

function SocialLink({ name, href, external, color, bg, icon }: SocialLinkProps) {
  return (
    <li>
      <a
        href={href}
        aria-label={`Kartia sur ${name}`}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="social-link"
        style={{
          "--social-color": color,
          "--social-bg": bg,
        } as React.CSSProperties}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>
      </a>
    </li>
  );
}
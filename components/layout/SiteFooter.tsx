"use client";

import { useEffect, useRef, useState } from "react";

export default function SiteFooter() {
  const [mounted, setMounted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    setMounted(true);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const particles: Particle[] = [];
    const maxParticles = 80;

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      alpha: number;
      color: string;
      phase: number;
      speed: number;
    }

    const colors = [
      "rgba(255, 122, 217, 0.8)",
      "rgba(122, 240, 255, 0.8)",
      "rgba(255, 242, 122, 0.8)",
      "rgba(166, 122, 255, 0.8)",
      "rgba(255, 122, 122, 0.8)",
    ];

    function resize() {
      dpr = window.devicePixelRatio || 1;
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx!.scale(dpr, dpr);
    }

    function spawnParticle(x: number, y: number) {
      if (particles.length >= maxParticles) return;
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.3 + Math.random() * 0.6;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.2,
        radius: 1.5 + Math.random() * 3,
        alpha: 0.6 + Math.random() * 0.4,
        color: colors[Math.floor(Math.random() * colors.length)],
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025,
      });
    }

    function animate() {
      ctx!.clearRect(0, 0, width, height);

      // Spawn particles occasionally near center
      if (Math.random() < 0.08) {
        spawnParticle(width / 2 + (Math.random() - 0.5) * 100, height - 20);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy -= 0.003; // gravity
        p.alpha -= 0.003;
        p.phase += p.speed;

        if (p.alpha <= 0 || p.y < -20 || p.x < -20 || p.x > width + 20) {
          particles.splice(i, 1);
          continue;
        }

        const r = p.radius * (1 + Math.sin(p.phase) * 0.15);
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx!.fillStyle = p.color.replace("0.8", String(p.alpha));
        ctx!.fill();

        // Glow
        const gradient = ctx!.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
        gradient.addColorStop(0, p.color.replace("0.8", String(p.alpha * 0.3)));
        gradient.addColorStop(1, "transparent");
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, r * 4, 0, Math.PI * 2);
        ctx!.fillStyle = gradient;
        ctx!.fill();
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

  // Mouse interaction for particles
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    // Spawn particles at mouse position occasionally
    if (Math.random() < 0.15) {
      // We'd need access to spawnParticle - simplified for now
    }
  };

  const socialLinks = [
    {
      name: "GitHub",
      href: "https://github.com/kartia",
      ariaLabel: "Kartia sur GitHub",
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22" aria-hidden="true">
          <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.536-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
        </svg>
      ),
    },
    {
      name: "LinkedIn",
      href: "https://linkedin.com/company/kartia",
      ariaLabel: "Kartia sur LinkedIn",
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22" aria-hidden="true">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
        </svg>
      ),
    },
    {
      name: "Instagram",
      href: "https://instagram.com/kartia",
      ariaLabel: "Kartia sur Instagram",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="22" height="22" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
        </svg>
      ),
    },
    {
      name: "Email",
      href: "mailto:hello@kartia.ma",
      ariaLabel: "Contacter Kartia par email",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="22" height="22" aria-hidden="true">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
          <polyline points="22,6 12,13 2,6"/>
        </svg>
      ),
    },
  ] as const;

  return (
    <footer className="kartia-footer" role="contentinfo">
      <canvas
        ref={canvasRef}
        className="footer-canvas"
        aria-hidden="true"
      />

      <div className="footer-content">
        {/* Logo & Tagline */}
        <div className="footer-brand">
          <a href="/" className="footer-logo" aria-label="Kartia - Accueil">
            <svg viewBox="0 0 120 40" fill="none" aria-hidden="true" className="logo-mark">
              <defs>
                <linearGradient id="logoGrad" x1="0" y1="0" x2="120" y2="40" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ff7ad9"/>
                  <stop offset="50%" stopColor="#7af0ff"/>
                  <stop offset="100%" stopColor="#fff27a"/>
                </linearGradient>
              </defs>
              <path d="M8 32 Q8 8 32 8 Q56 8 56 22 Q56 36 32 36 Q8 36 8 32" stroke="url(#logoGrad)" strokeWidth="3" fill="none"/>
              <path d="M64 32 Q64 8 88 8 Q112 8 112 22 Q112 36 88 36 Q64 36 64 32" stroke="url(#logoGrad)" strokeWidth="3" fill="none"/>
              <ellipse cx="32" cy="22" rx="18" ry="10" fill="url(#logoGrad)" opacity="0.3"/>
              <ellipse cx="88" cy="22" rx="18" ry="10" fill="url(#logoGrad)" opacity="0.3"/>
            </svg>
            <span className="logo-text">KARTIA</span>
          </a>
          <p className="footer-tagline">Choose your vibe, anywhere.</p>
        </div>

        {/* Social Links */}
        <nav className="footer-social" aria-label="Réseaux sociaux">
          {socialLinks.map((social) => (
            <a
              key={social.name}
              href={social.href}
              className="social-link"
              aria-label={social.ariaLabel}
              target={social.href.startsWith("http") ? "_blank" : undefined}
              rel={social.href.startsWith("http") ? "noopener noreferrer" : undefined}
            >
              <span className="social-icon" aria-hidden="true">{social.icon}</span>
              <span className="social-name">{social.name}</span>
              <span className="social-glow" aria-hidden="true" />
            </a>
          ))}
        </nav>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <p className="copyright">
            © {new Date().getFullYear()} Kartia. Crafted for campus life.
          </p>
          <div className="footer-links">
            <a href="/mentions-legales" className="footer-link">Mentions légales</a>
            <a href="/confidentialite" className="footer-link">Confidentialité</a>
            <a href="/cgu" className="footer-link">CGU</a>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes borderFlow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        @keyframes floatUp {
          0%, 100% { transform: translateY(0) rotate(0deg); opacity: 0.4; }
          50% { transform: translateY(-20px) rotate(180deg); opacity: 0.8; }
        }

        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 20px rgba(255, 122, 217, 0.3), 0 0 40px rgba(122, 240, 255, 0.2); }
          50% { box-shadow: 0 0 40px rgba(255, 122, 217, 0.5), 0 0 80px rgba(122, 240, 255, 0.4); }
        }

        .kartia-footer {
          position: relative;
          padding: clamp(80px, 12vw, 140px) clamp(20px, 5vw, 80px) 40px;
          background: linear-gradient(180deg, #030303 0%, #0a0a0a 50%, #030303 100%);
          overflow: hidden;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
        }

        .kartia-footer::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent, #ff7ad9, #7af0ff, #fff27a, #a67aff, transparent);
          background-size: 300% 100%;
          animation: borderFlow 8s linear infinite;
        }

        .footer-canvas {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 0;
        }

        .footer-content {
          position: relative;
          z-index: 1;
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: clamp(40px, 6vw, 64px);
          text-align: center;
        }

        /* Brand */
        .footer-brand {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }

        .footer-logo {
          display: inline-flex;
          align-items: center;
          gap: 16px;
          text-decoration: none;
          color: #fff;
          transition: transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
        }

        .footer-logo:hover {
          transform: scale(1.05);
        }

        .logo-mark {
          width: clamp(60px, 8vw, 96px);
          height: clamp(20px, 2.5vw, 32px);
          filter: drop-shadow(0 0 24px rgba(255, 122, 217, 0.5));
          animation: pulseGlow 4s ease-in-out infinite;
        }

        .logo-text {
          font: 800 clamp(28px, 4.5vw, 48px) "Newsreader", Georgia, serif;
          letter-spacing: -0.03em;
          background: linear-gradient(135deg, #fff 0%, #e4e7e9 50%, #9aa3a9 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .footer-tagline {
          margin: 0;
          font: 400 clamp(16px, 2.2vw, 20px) "DM Sans", system-ui, sans-serif;
          color: #a5a5a5;
          letter-spacing: 0.02em;
          text-transform: uppercase;
        }

        /* Social Links */
        .footer-social {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: clamp(16px, 2.5vw, 28px);
        }

        .social-link {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 12px;
          padding: 14px 28px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
          color: #e4e7e9;
          text-decoration: none;
          font: 500 14px "DM Sans", system-ui, sans-serif;
          letter-spacing: 0.01em;
          transition: all 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
          overflow: hidden;
        }

        .social-link::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background: linear-gradient(135deg, transparent 0%, rgba(255, 255, 255, 0.05) 50%, transparent 100%);
          opacity: 0;
          transition: opacity 0.4s;
        }

        .social-link:hover {
          transform: translateY(-4px) scale(1.02);
          background: rgba(255, 255, 255, 0.08);
          border-color: rgba(255, 255, 255, 0.2);
          color: #fff;
          box-shadow: 0 20px 40px -12px rgba(0, 0, 0, 0.6);
        }

        .social-link:hover::before {
          opacity: 1;
        }

        .social-link:focus-visible {
          outline: 2px solid #7af0ff;
          outline-offset: 4px;
        }

        .social-icon {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: linear-gradient(135deg, rgba(255, 122, 217, 0.2), rgba(122, 240, 255, 0.2));
          color: #ff7ad9;
          transition: all 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
        }

        .social-link:nth-child(2) .social-icon { background: linear-gradient(135deg, rgba(122, 240, 255, 0.2), rgba(0, 119, 181, 0.2)); color: #7af0ff; }
        .social-link:nth-child(3) .social-icon { background: linear-gradient(135deg, rgba(255, 242, 122, 0.2), rgba(255, 122, 122, 0.2)); color: #fff27a; }
        .social-link:nth-child(4) .social-icon { background: linear-gradient(135deg, rgba(166, 122, 255, 0.2), rgba(255, 122, 217, 0.2)); color: #a67aff; }

        .social-link:hover .social-icon {
          transform: rotate(-12deg) scale(1.15);
          background: linear-gradient(135deg, #ff7ad9, #7af0ff);
          color: #000;
          box-shadow: 0 8px 24px rgba(255, 122, 217, 0.4);
        }

        .social-link:nth-child(2):hover .social-icon { background: linear-gradient(135deg, #7af0ff, #fff27a); box-shadow: 0 8px 24px rgba(122, 240, 255, 0.4); }
        .social-link:nth-child(3):hover .social-icon { background: linear-gradient(135deg, #fff27a, #a67aff); box-shadow: 0 8px 24px rgba(255, 242, 122, 0.4); }
        .social-link:nth-child(4):hover .social-icon { background: linear-gradient(135deg, #a67aff, #ff7ad9); box-shadow: 0 8px 24px rgba(166, 122, 255, 0.4); }

        .social-name {
          position: relative;
          z-index: 1;
          white-space: nowrap;
        }

        .social-glow {
          position: absolute;
          inset: -2px;
          border-radius: inherit;
          background: linear-gradient(135deg, #ff7ad9, #7af0ff, #fff27a, #a67aff);
          background-size: 300% 300%;
          opacity: 0;
          filter: blur(12px);
          animation: borderFlow 4s linear infinite;
          transition: opacity 0.4s;
          z-index: -1;
        }

        .social-link:hover .social-glow {
          opacity: 0.4;
        }

        /* Bottom */
        .footer-bottom {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          width: 100%;
          padding-top: 24px;
          border-top: 1px solid rgba(255, 255, 255, 0.05);
        }

        .copyright {
          margin: 0;
          font: 400 13px "DM Sans", system-ui, sans-serif;
          color: #666;
          letter-spacing: 0.01em;
        }

        .footer-links {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: clamp(16px, 2.5vw, 32px);
        }

        .footer-link {
          font: 400 13px "DM Sans", system-ui, sans-serif;
          color: #666;
          text-decoration: none;
          transition: color 0.3s, transform 0.3s;
          position: relative;
        }

        .footer-link::after {
          content: "";
          position: absolute;
          bottom: -2px;
          left: 0;
          width: 0;
          height: 1px;
          background: linear-gradient(90deg, #ff7ad9, #7af0ff);
          transition: width 0.3s;
        }

        .footer-link:hover {
          color: #fff;
          transform: translateY(-2px);
        }

        .footer-link:hover::after {
          width: 100%;
        }

        @media (max-width: 760px) {
          .kartia-footer {
            padding: 60px 16px 32px;
          }

          .footer-social {
            gap: 12px;
          }

          .social-link {
            padding: 12px 20px;
          }

          .social-name {
            display: none;
          }

          .social-icon {
            width: 32px;
            height: 32px;
          }

          .footer-links {
            gap: 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .kartia-footer::before,
          .social-glow,
          .logo-mark {
            animation: none;
          }

          .social-link:hover .social-icon {
            transform: scale(1.1);
          }
        }
      `}</style>
    </footer>
  );
}
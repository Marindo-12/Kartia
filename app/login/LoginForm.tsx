"use client";

import { useEffect, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

const ROLE_HOME: Record<string, string> = {
  student: "/dashboard",
  admin: "/admin/dashboard",
  university: "/university/dashboard",
};

const SERIF = { fontFamily: 'var(--font-newsreader), "Newsreader", Georgia, serif' } as const;

/** Clearly visible fields in dark mode: lighter fill, a real border, a strong focus ring. */
const INPUT =
  "h-[52px] w-full rounded-xl border border-white/20 bg-white/[0.07] text-[15px] text-white outline-none transition-all duration-300 placeholder:text-white/40 hover:border-white/40 focus:border-white focus:bg-white/[0.11] focus:ring-4 focus:ring-white/15 disabled:opacity-60";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const raw = searchParams.get("callbackUrl") || "/dashboard";
  const callbackUrl = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";

  const rootRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  /* entrance animation (skipped when the user asks for reduced motion) */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // CSS animations handle the entrance via lg-in classes
  }, []);

  /* the video: show it once it can play, and keep it still for reduced motion */
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.readyState >= 3) setVideoReady(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.pause();
  }, []);

  /* the error box shakes each time a new error appears */
  useEffect(() => {
    if (error && errorRef.current) {
      errorRef.current.animate(
        [{ transform: "translateX(-10px)", opacity: 0 }, { transform: "translateX(0)", opacity: 1 }],
        { duration: 600, easing: "cubic-bezier(0.68, -0.55, 0.265, 1.55)" }
      );
    }
  }, [error]);

  /* the dotted grid lights up around the cursor */
  function handlePointerMove(e: PointerEvent<HTMLElement>) {
    const el = rootRef.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - b.left}px`);
    el.style.setProperty("--my", `${e.clientY - b.top}px`);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (submitting) return;

    setError(null);
    setSubmitting(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Email ou mot de passe invalide.");
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError("Impossible de contacter le serveur. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main
      ref={rootRef}
      onPointerMove={handlePointerMove}
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-black px-4 py-6 text-white sm:px-6 lg:px-10"
      style={{ "--mx": "50%", "--my": "30%" } as React.CSSProperties}
    >
      {/* dotted grid, revealed around the cursor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,.9) 1px, transparent 1.6px)",
          backgroundSize: "30px 30px",
          WebkitMaskImage: "radial-gradient(260px at var(--mx) var(--my), #000, transparent)",
          maskImage: "radial-gradient(260px at var(--mx) var(--my), #000, transparent)",
        }}
      />

      <div
        className="relative grid w-[min(100%,28rem)] overflow-hidden rounded-[28px] border border-white/15 bg-[#0a0a0a] shadow-[0_40px_120px_-40px_rgba(255,255,255,0.22)] lg:min-h-[680px] lg:w-full lg:max-w-5xl lg:grid-cols-[1.05fr_1fr]"
      >
        {/* video panel */}
        <section className="relative hidden min-w-0 overflow-hidden bg-[#111] lg:block lg:h-auto">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#2a2a2a,#050505_72%)]" />
          <video
            ref={videoRef}
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${videoReady ? "opacity-100" : "opacity-0"}`}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onCanPlay={() => setVideoReady(true)}
          >
            <source src="/videos/kartia-login.webm" type="video/webm" />
            <source src="/videos/kartia-login.mp4" type="video/mp4" />
          </video>
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40" />

          <Link href="/welcome" className="absolute left-8 top-7 text-[26px] italic text-white" style={SERIF}>
            Kartia
          </Link>

          <div className="absolute inset-x-8 bottom-8">
            <p className="text-[44px] font-light leading-[1.05] tracking-[-0.02em]" style={SERIF}>
              Une carte. <em>Tout le campus.</em>
            </p>
            <p className="mt-2 text-sm text-white/60">Présence, points, paiements et accès, au même endroit.</p>
          </div>
        </section>

        {/* form panel */}
        <section className="flex min-w-0 items-center justify-center px-6 py-10 sm:px-10 sm:py-12 lg:px-12">
          <div className="w-full min-w-0 max-w-[22rem]">
            <div className="mb-8 animate-fade-in-up">
              <Link href="/welcome" className="mb-6 inline-block text-2xl italic text-white lg:hidden" style={SERIF}>
                Kartia
              </Link>
              <h1 className="text-[2.75rem] font-light leading-none tracking-[-0.02em] text-white" style={SERIF}>
                Connexion
              </h1>
              <p className="mt-3 text-sm leading-6 text-white/55">Retrouvez vos points, votre carte et votre campus.</p>
            </div>

            {/* TODO : connexion via Google/Apple non implémentée côté backend */}
            <div className="grid grid-cols-2 gap-3 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
              <SocialButton icon={<GoogleIcon />} label="Google" disabled />
              <SocialButton icon={<AppleIcon />} label="Apple" disabled />
            </div>

            <div className="my-6 flex items-center gap-3 animate-fade-in-up" style={{ animationDelay: "200ms" }}>
              <div className="h-px flex-1 bg-white/15" />
              <span className="text-xs font-medium uppercase tracking-[0.16em] text-white/40">ou</span>
              <div className="h-px flex-1 bg-white/15" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div className="animate-fade-in-up" style={{ animationDelay: "300ms" }}>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-white/85">
                  Adresse e-mail
                </label>
                <div className="group relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-1/2 h-[1.15rem] w-[1.15rem] -translate-y-1/2 text-white/45 transition-colors group-focus-within:text-white"
                  />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="votre@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={submitting}
                    className={`${INPUT} pl-12 pr-4`}
                  />
                </div>
              </div>

              {/* Mot de passe */}
              <div className="animate-fade-in-up" style={{ animationDelay: "400ms" }}>
                <label htmlFor="password" className="mb-2 block text-sm font-medium text-white/85">
                  Mot de passe
                </label>
                <div className="group relative">
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-1/2 h-[1.15rem] w-[1.15rem] -translate-y-1/2 text-white/45 transition-colors group-focus-within:text-white"
                  />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder="Votre mot de passe"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    className={`${INPUT} pl-12 pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    {showPassword ? <EyeOff className="h-[1.15rem] w-[1.15rem]" /> : <Eye className="h-[1.15rem] w-[1.15rem]" />}
                  </button>
                </div>
              </div>

              <div className="-mt-2 text-right animate-fade-in-up" style={{ animationDelay: "500ms" }}>
                <Link
                  href="/auth/forgot-password"
                  className="rounded text-sm font-medium text-white/60 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Mot de passe oublié ?
                </Link>
              </div>

              {error && (
                <div
                  ref={errorRef}
                  role="alert"
                  className="rounded-xl border border-white/30 bg-white/[0.08] px-4 py-3 text-sm leading-6 text-white animate-shake"
                >
                  {error}
                </div>
              )}

              <div className="pt-1 animate-fade-in-up" style={{ animationDelay: "600ms" }}>
                <button
                  type="submit"
                  disabled={submitting}
                  className="group relative isolate flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full border border-white bg-white px-5 text-[15px] font-semibold text-black transition-colors duration-300 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 translate-y-full bg-black transition-transform duration-500 ease-out group-hover:translate-y-0 group-disabled:translate-y-full"
                  />
                  {submitting ? (
                    <>
                      <Loader2 className="h-[1.15rem] w-[1.15rem] animate-spin" />
                      Connexion en cours...
                    </>
                  ) : (
                    <>
                      Se connecter
                      <ArrowRight className="h-[1.15rem] w-[1.15rem] transition-transform duration-300 group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="mt-8 border-t border-white/15 pt-6 animate-fade-in-up" style={{ animationDelay: "700ms" }}>
              <p className="text-center text-sm leading-6 text-white/55">Vous n&apos;avez pas encore de compte ?</p>
              <Link
                href="/register"
                className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/20"
              >
                Créer un compte
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </div>

      <style jsx>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(2px); }
        }
        .animate-fade-in-up {
          animation: fade-in-up 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
          opacity: 0;
        }
        .animate-shake {
          animation: shake 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-fade-in-up, .animate-shake {
            animation: none !important;
            opacity: 1;
          }
        }
      `}</style>
    </main>
  );
}

function SocialButton({ icon, label, disabled = false }: { icon: ReactNode; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.05] text-sm font-medium text-white transition-all duration-300 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/20 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:border-white/20 disabled:hover:bg-white/[0.05] disabled:hover:text-white"
    >
      {icon}
      {label}
    </button>
  );
}

/* Both icons use currentColor so they stay white, black or gray with the rest of the page. */
function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" opacity=".85" />
      <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84Z" opacity=".7" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z" opacity=".55" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.05 12.54c-.03-3.02 2.47-4.47 2.58-4.54-1.41-2.06-3.6-2.34-4.38-2.37-1.86-.19-3.64 1.1-4.58 1.1-.95 0-2.42-1.07-3.98-1.04-2.05.03-3.94 1.19-4.99 3.02-2.13 3.69-.54 9.16 1.53 12.15 1.01 1.46 2.22 3.1 3.81 3.04 1.53-.06 2.11-.99 3.96-.99s2.37.99 3.99.96c1.65-.03 2.69-1.49 3.69-2.96 1.16-1.69 1.64-3.33 1.66-3.41-.04-.02-3.2-1.23-3.24-4.87ZM14.03 3.66c.84-1.02 1.41-2.43 1.25-3.84-1.21.05-2.68.81-3.55 1.83-.78.9-1.46 2.34-1.28 3.72 1.35.1 2.73-.69 3.58-1.71Z" />
    </svg>
  );
}
"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";

const SERIF = { fontFamily: 'var(--font-newsreader), "Newsreader", Georgia, serif' } as const;

// Passer à true quand la connexion Google/Apple sera implémentée côté backend
const SHOW_SOCIAL = false;

// text-base (16px) évite le zoom automatique d'iOS dans les champs
const INPUT =
  "h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-base text-zinc-900 outline-none transition placeholder:text-zinc-400 hover:border-zinc-400 focus:border-zinc-900 focus:ring-4 focus:ring-zinc-900/10 disabled:opacity-60 " +
  "dark:border-white/20 dark:bg-white/[0.06] dark:text-white dark:hover:border-white/40 dark:focus:border-white dark:focus:ring-white/15";

const LABEL = "text-sm font-medium text-zinc-700 dark:text-white/80";
const LINK = "text-sm font-medium text-zinc-500 underline-offset-4 transition hover:text-zinc-900 hover:underline dark:text-white/60 dark:hover:text-white";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const raw = searchParams.get("callbackUrl") || "/dashboard";
  const callbackUrl = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";

  const rootRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.readyState >= 3) setVideoReady(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.pause();
  }, []);

  useEffect(() => {
    if (error && errorRef.current) {
      errorRef.current.animate(
        [{ transform: "translateX(-10px)", opacity: 0 }, { transform: "translateX(0)", opacity: 1 }],
        { duration: 500, easing: "cubic-bezier(0.68, -0.55, 0.265, 1.55)" }
      );
    }
  }, [error]);

  // La grille de points s'illumine autour du curseur (sur le fond uniquement)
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
      const result = await signIn("credentials", { email, password, redirect: false });

      if (result?.error) {
        setError("Email ou mot de passe invalide.");
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError("Serveur injoignable. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main
      ref={rootRef}
      onPointerMove={handlePointerMove}
      className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-white text-zinc-900 dark:bg-black dark:text-white lg:bg-zinc-100 lg:p-10 lg:dark:bg-black"
      style={{ "--mx": "50%", "--my": "30%" } as CSSProperties}
    >
      {/* grille de points (écrans larges uniquement) - en arrière-plan, ne bloque pas les clics */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden text-zinc-900 sm:block dark:text-white"
        style={{
          backgroundImage: "radial-gradient(currentColor 1px, transparent 1.6px)",
          backgroundSize: "30px 30px",
          WebkitMaskImage: "radial-gradient(260px at var(--mx) var(--my), rgba(0,0,0,.5), transparent)",
          maskImage: "radial-gradient(260px at var(--mx) var(--my), rgba(0,0,0,.5), transparent)",
        }}
      />

      {/* mobile : plein écran sans carte / desktop : carte à deux colonnes */}
      <div className="relative grid w-full lg:max-w-5xl lg:grid-cols-[1.05fr_1fr] lg:overflow-hidden lg:rounded-3xl lg:border lg:border-zinc-200 lg:bg-white lg:shadow-2xl lg:shadow-black/10 lg:dark:border-white/15 lg:dark:bg-zinc-950 lg:dark:shadow-white/10">

        {/* panneau vidéo (desktop) : toujours sombre, quel que soit le thème */}
        <section className="relative hidden min-h-[640px] overflow-hidden bg-zinc-900 text-white lg:block lg:flex lg:items-center lg:justify-center">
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
            <source src="/videos/kartia.mp4" type="video/mp4" />
          </video>
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40" />

          <div className="relative z-10 px-8 text-center">
            <Link href="/welcome" className="mb-6 inline-block text-[26px] italic" style={SERIF}>
              Kartia
            </Link>
            <p className="text-[44px] font-light leading-[1.05] tracking-[-0.02em]" style={SERIF}>
              Une carte. <em>Tout le campus.</em>
            </p>
          </div>
        </section>

        {/* formulaire */}
        <section className="flex min-h-dvh items-center justify-center px-6 py-10 sm:px-10 lg:min-h-0 lg:px-12">
          <div className="w-full max-w-sm animate-rise">
            <Link href="/welcome" className="mb-10 inline-block text-3xl italic lg:hidden" style={SERIF}>
              Kartia
            </Link>

            <h1 className="mb-8 text-5xl font-light leading-none tracking-[-0.02em]" style={SERIF}>
              Connexion
            </h1>

            {SHOW_SOCIAL && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <SocialButton icon={<GoogleIcon />} label="Google" />
                  <SocialButton icon={<AppleIcon />} label="Apple" />
                </div>
                <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-zinc-400 dark:text-white/40">
                  <span className="h-px flex-1 bg-zinc-200 dark:bg-white/15" />
                  ou
                  <span className="h-px flex-1 bg-zinc-200 dark:bg-white/15" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="email" className={LABEL}>E-mail</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  className={INPUT}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="password" className={LABEL}>Mot de passe</label>
                  <Link href="/auth/forgot-password" className={LINK}>Oublié ?</Link>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    className={`${INPUT} pr-24`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-pressed={showPassword}
                    className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-lg px-3 text-sm font-medium text-zinc-500 transition hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:text-white/60 dark:hover:text-white dark:focus-visible:ring-white"
                  >
                    {showPassword ? "Masquer" : "Afficher"}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  ref={errorRef}
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="h-12 w-full rounded-full bg-zinc-900 text-base font-semibold text-white transition hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-900/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-zinc-200 dark:focus-visible:ring-white/30"
              >
                {submitting ? "Connexion…" : "Se connecter"}
              </button>
            </form>

            <p className="mt-8 text-center text-sm text-zinc-500 dark:text-white/55">
              Pas de compte ?{" "}
              <Link href="/register" className="font-semibold text-zinc-900 underline-offset-4 hover:underline dark:text-white">
                Créer un compte
              </Link>
            </p>
          </div>
        </section>
      </div>

      <style jsx>{`
        @keyframes rise {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-rise { animation: rise 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .animate-rise { animation: none; }
        }
      `}</style>
    </main>
  );
}

function SocialButton({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <button
      type="button"
      className="flex h-12 items-center justify-center gap-2 rounded-full border border-zinc-300 text-sm font-medium transition hover:bg-zinc-900 hover:text-white dark:border-white/20 dark:hover:bg-white dark:hover:text-black"
    >
      {icon}
      {label}
    </button>
  );
}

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
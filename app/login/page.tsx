"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, Suspense, useRef, useState } from "react";
import type { CSSProperties, FormEvent, PointerEvent } from "react";
import LoginVisual from "./LoginVisual";
import "./login.css";

const HOME_HREF = "/welcome"; // change it if your welcome page lives somewhere else
const DEMO = { email: "student@kartia.test", password: "password123" };

/** Heading whose letters blur in one by one and get bolder under the cursor, like the welcome page. */
function Letters({ parts, label }: { parts: { t: string; em?: boolean }[]; label: string }) {
  let i = 0;
  return (
    <h1 aria-label={label}>
      {parts.map((p, pi) => {
        const words = p.t.split(" ");
        const body = words.map((w, wi) => (
          <Fragment key={wi}>
            <span className="lg-w" aria-hidden="true">
              {[...w].map((ch, ci) => (
                <span key={ci} className="lg-l" style={{ "--i": i++ } as CSSProperties}>{ch}</span>
              ))}
            </span>
            {wi < words.length - 1 ? " " : ""}
          </Fragment>
        ));
        return <Fragment key={pi}>{pi > 0 ? " " : ""}{p.em ? <em>{body}</em> : body}</Fragment>;
      })}
    </h1>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const raw = searchParams.get("callbackUrl") || "/dashboard";
  const callbackUrl = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard"; // no open redirect
  const rootRef = useRef<HTMLDivElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<{ msg: string; k: number } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) {
        setError({ msg: "Email ou mot de passe invalide.", k: Date.now() });
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError({ msg: "Une erreur est survenue. Réessayez.", k: Date.now() });
    } finally {
      setLoading(false);
    }
  };

  const light = (e: PointerEvent<HTMLDivElement>) => {
    const r = rootRef.current;
    if (!r) return;
    const b = r.getBoundingClientRect();
    r.style.setProperty("--mx", `${e.clientX - b.left}px`);
    r.style.setProperty("--my", `${e.clientY - b.top}px`);
  };
  const magnet = (e: PointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget, r = el.getBoundingClientRect();
    el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.06}px,${(e.clientY - r.top - r.height / 2) * 0.18}px)`;
  };
  const unmagnet = (e: PointerEvent<HTMLButtonElement>) => { e.currentTarget.style.transform = ""; };

  return (
    <div className="lg-root" ref={rootRef} onPointerMove={light}>
      <section className="lg-side">
        <div className="lg-grid" aria-hidden="true" />
        <header className="lg-top lg-in" style={{ "--i": 0 } as CSSProperties}>
          <Link className="lg-logo" href={HOME_HREF}>Kartia</Link>
          <Link className="lg-back" href={HOME_HREF}><span aria-hidden="true">←</span> Retour à l&apos;accueil</Link>
        </header>

        <main className="lg-form">
          <Letters label="Bon retour sur Kartia" parts={[{ t: "Bon retour sur" }, { t: "Kartia", em: true }]} />
          <p className="lg-sub lg-in" style={{ "--i": 2 } as CSSProperties}>
            Connectez-vous pour retrouver vos points, votre carte et tout votre campus.
          </p>

          {error && (
            <div key={error.k} className="lg-error" role="alert">{error.msg}</div>
          )}

          <form onSubmit={handleSubmit} noValidate={false}>
            <div className="lg-field lg-in" style={{ "--i": 3 } as CSSProperties}>
              <input
                id="email" name="email" type="email" autoComplete="email" required placeholder=" "
                value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading}
              />
              <label htmlFor="email">Email</label>
            </div>

            <div className="lg-field lg-in" style={{ "--i": 4 } as CSSProperties}>
              <input
                id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required placeholder=" "
                value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading}
              />
              <label htmlFor="password">Mot de passe</label>
              <button type="button" className="lg-eye" aria-pressed={show} aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShow((s) => !s)}>
                {show ? "Masquer" : "Afficher"}
              </button>
            </div>

            <button
              ref={submitRef}
              type="submit"
              className="lg-btn lg-in"
              style={{ "--i": 5 } as CSSProperties}
              disabled={loading}
              onPointerMove={magnet}
              onPointerLeave={unmagnet}
            >
              {loading ? <><span className="lg-spin" aria-hidden="true" /> Connexion…</> : <>Se connecter <svg className="lg-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></>}
            </button>
          </form>

          <div className="lg-or lg-in" style={{ "--i": 6 } as CSSProperties}><span>ou</span></div>
          <button
            type="button"
            className="lg-ghost lg-in"
            style={{ "--i": 7 } as CSSProperties}
            disabled={loading}
            onClick={() => { setEmail(DEMO.email); setPassword(DEMO.password); setError(null); submitRef.current?.focus(); }}
          >
            Remplir avec le compte démo
          </button>
          <p className="lg-hint lg-in" style={{ "--i": 8 } as CSSProperties}>Démo : {DEMO.email} / {DEMO.password}</p>
        </main>

        <footer className="lg-foot">Kartia, une carte pour toute la vie du campus.</footer>
      </section>

      <LoginVisual />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="lg-root lg-loading" aria-busy="true"><span className="lg-spin" /></div>}>
      <LoginForm />
    </Suspense>
  );
}
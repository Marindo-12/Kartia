"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import "./welcome.css";

type CardDesign = "b" | "g" | "o";

const cardDesigns: Record<CardDesign, { label: string; image: string; band: string }> = {
  b: { label: "Garçons", image: "/card-boys.webp", band: "#1c3263" },
  g: { label: "Filles", image: "/card-girls.webp", band: "#4a1a55" },
  o: { label: "Obsidian", image: "/card-obsidian.webp", band: "#111111" },
};

const formatPoints = (value: number) => new Intl.NumberFormat("fr-FR").format(Math.round(value));

export default function WelcomePage() {
  const [design, setDesign] = useState<CardDesign>("b");
  const [rotation, setRotation] = useState({ x: -6, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [balance, setBalance] = useState(1250);
  const [merit, setMerit] = useState(1250);
  const [history, setHistory] = useState<Array<[string, number]>>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      document.documentElement.style.setProperty("--mx", `${event.clientX}px`);
      document.documentElement.style.setProperty("--my", `${event.clientY}px`);
      document.documentElement.style.setProperty("--welcome-mx", `${event.clientX}px`);
      document.documentElement.style.setProperty("--welcome-my", `${event.clientY}px`);
    };
    window.addEventListener("pointermove", handlePointerMove);

    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("in");
      }),
      { threshold: 0.15 },
    );
    document.querySelectorAll(".rv").forEach((element) => observer.observe(element));

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      observer.disconnect();
    };
  }, []);

  const applyAction = (label: string, points: number, isPurchase = false) => {
    const nextBalance = isPurchase ? balance - points : balance + points;
    if (nextBalance < 0) {
      setMessage("Solde insuffisant");
      return;
    }
    setBalance(nextBalance);
    if (!isPurchase) setMerit(Math.max(0, merit + points));
    setHistory((current) => [[label, points] as [string, number], ...current].slice(0, 5));
    setMessage(isPurchase ? `Paiement validé : ${label}` : "");
  };

  const buyItem = (label: string, price: number) => {
    if (balance < price) {
      setMessage("Solde insuffisant");
      return;
    }
    setBalance((current) => current - price);
    setHistory((current) => [[`Store : ${label}`, -price] as [string, number], ...current].slice(0, 5));
    setMessage(`Acheté : ${label}`);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    setDragStart({ x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setRotation((current) => ({
      x: Math.max(-35, Math.min(25, current.x - (event.clientY - dragStart.y) * 0.3)),
      y: current.y + (event.clientX - dragStart.x) * 0.6,
    }));
    setDragStart({ x: event.clientX, y: event.clientY });
  };

  const handlePointerUp = () => setDragging(false);

  const handleCardKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") setRotation((current) => ({ ...current, y: current.y - 25 }));
    if (event.key === "ArrowRight") setRotation((current) => ({ ...current, y: current.y + 25 }));
  };

  return (
    <div className="welcome-page">
      <a className="skip-link" href="#main-content">Aller au contenu</a>
      <div className="welcome-grid" aria-hidden="true" />

      <header className="welcome-hero" id="top">
        <nav className="welcome-nav" aria-label="Navigation principale">
          <Link className="welcome-logo" href="#top" aria-label="Kartia, retour en haut">Kartia</Link>
          <div className="welcome-links">
            <Link href="#demo"><span>Démo</span><span>Démo</span></Link>
            <Link href="#why"><span>Pourquoi</span><span>Pourquoi</span></Link>
            <Link href="#nfc"><span>NFC</span><span>NFC</span></Link>
          </div>
          <div className="nav-actions">
            <Link className="welcome-button ghost-button" href="/login">Connexion</Link>
            <Link className="welcome-button" href="#contact">Demander une démo</Link>
          </div>
        </nav>

        <h1 className="sr-only">Kartia, une carte pour toute la vie du campus</h1>
        <div className="welcome-stage">
          <div className="hero-halo" aria-hidden="true" />
          <div className="hero-orbit orbit-one" aria-hidden="true" />
          <div className="hero-orbit orbit-two" aria-hidden="true" />
          <div className="hero-beam" aria-hidden="true" />

          <div className="pedestal" aria-hidden="true">
            <div className="pedestal-glow" />
            <div className="pedestal-disk">
              <span className="disk-mark" />
            </div>
          </div>

          <div className="card-rise">
            <div
              className="kartia-card-scene"
              tabIndex={0}
              role="img"
              aria-label="Carte Kartia en 3D. Faites glisser ou utilisez les flèches pour la tourner."
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={handleCardKeyDown}
            >
              <div
                className="kartia-card"
                style={{
                  transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
                  "--card-band": cardDesigns[design].band,
                } as React.CSSProperties}
              >
                <div className="card-face card-front">
                  <img
                    src={cardDesigns[design].image}
                    alt={`Carte Kartia, design ${cardDesigns[design].label}`}
                    width={620}
                    height={1004}
                  />
                </div>
                <div className="card-face card-back">
                  <div className="card-back-header">
                    <strong>ENSA</strong>
                    <span>Khouribga · Carte Kartia</span>
                  </div>
                  <div className="card-back-body">
                    <div className="nfc-mark" aria-hidden="true"><span /></div>
                    <small>Solde disponible</small>
                    <div className="card-back-balance">{formatPoints(balance)} pts</div>
                  </div>
                  <p>Carte perdue ? Bloquez-la dans l&apos;application.</p>
                </div>
                <div className="card-side side-left" />
                <div className="card-side side-right" />
              </div>
            </div>
          </div>

          <div className="card-callout callout-left">
            <span>Photo holographique</span>
          </div>
          <div className="card-callout callout-right">
            <span>Puce NFC : bus, buvette, store</span>
          </div>
        </div>

        <div className="design-picker" role="group" aria-label="Design de la carte">
          {(Object.keys(cardDesigns) as CardDesign[]).map((key) => (
            <button
              type="button"
              key={key}
              data-active={design === key}
              aria-pressed={design === key}
              aria-label={`Design ${cardDesigns[key].label}`}
              onClick={() => setDesign(key)}
            >
              <img src={cardDesigns[key].image} alt="" width={620} height={1004} />
            </button>
          ))}
        </div>
        <p className="hero-hint">Faites glisser la carte, changez de design</p>
      </header>

      <main id="main-content">
        <div className="welcome-marquee" aria-label="Fonctionnalités Kartia">
          <div>
            {["Présence +50", "Hackathon +300", "Certificat +120", "Bus -5", "Buvette -15", "Store", "Projet +120", "Club +80"].map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </div>

        <section id="demo">
          <div className="welcome-wrap">
            <h2 className="rv">Essayez le <em>système</em></h2>
            <p className="welcome-lead rv">Jouez le professeur : chaque action met à jour le portefeuille de l&apos;étudiant et sa carte.</p>
            <div className="demo-grid rv">
              <div className="demo-panel">
                <h3>Espace professeur</h3>
                <p className="panel-sub">Règles planifiées pour la séance de Lucas</p>
                <div className="demo-actions">
                  <button type="button" onClick={() => applyAction("Présence", 50)}>Présence +50</button>
                  <button type="button" onClick={() => applyAction("Retard", -3)}>Retard 5 à 10 min -3</button>
                  <button type="button" onClick={() => applyAction("Absence", -20)}>Absence -20</button>
                  <button type="button" onClick={() => applyAction("Projet noté", 120)}>Projet noté +120</button>
                  <button type="button" onClick={() => applyAction("Hackathon", 300)}>Hackathon 1re place +300</button>
                </div>
                <h3 className="panel-heading">Lecteurs NFC</h3>
                <p className="panel-sub">Paiement par scan de la carte</p>
                <div className="demo-actions">
                  <button type="button" onClick={() => applyAction("Bus", -5, true)}>Bus -5</button>
                  <button type="button" onClick={() => applyAction("Buvette", -15, true)}>Buvette -15</button>
                </div>
              </div>

              <div className="demo-panel student-panel">
                <h3>Lucas Moreau</h3>
                <p className="panel-sub">Informatique et IA</p>
                <div className="balance-row">
                  <div><strong>{formatPoints(balance)}</strong><small>solde de points</small></div>
                  <div><strong>{formatPoints(merit)}</strong><small>score de mérite</small></div>
                  <span className="level-badge">{merit >= 2000 ? "Or" : merit >= 1500 ? "Argent" : "Bronze"}</span>
                </div>
                <p id="demo-message" aria-live="polite">{message}</p>
                <div className="store-grid">
                  {[
                    ["Bracelet NFC", 600],
                    ["Sweat ENSA", 900],
                    ["Billet soirée club", 250],
                    ["Formation en ligne", 400],
                  ].map(([label, price]) => (
                    <button
                      type="button"
                      key={String(label)}
                      disabled={balance < Number(price)}
                      onClick={() => buyItem(String(label), Number(price))}
                    >
                      {label}<small>{formatPoints(Number(price))} pts</small>
                    </button>
                  ))}
                </div>
                <ul className="demo-history" aria-label="Historique des transactions">
                  {history.map(([label, points], index) => (
                    <li key={`${label}-${index}`}><span>{label}</span><b className={points >= 0 ? "positive" : "negative"}>{points > 0 ? "+" : ""}{formatPoints(points)}</b></li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section id="why">
          <div className="welcome-wrap">
            <h2 className="rv">Pourquoi <em>Kartia</em></h2>
            <div className="benefit-grid rv">
              {[
                ["01", "Étudiants", "Une seule carte pour leurs présences, leur identité, leurs points, leurs paiements et leurs accès."],
                ["02", "Écoles", "Des règles claires, des données centralisées, moins d'administration et une meilleure vie de campus."],
                ["03", "Entreprises", "Un accès direct aux talents, aux événements, aux candidatures et aux nouveaux projets étudiants."],
              ].map(([number, title, copy]) => (
                <article className="benefit-card" key={number}>
                  <span className="benefit-number">{number}</span>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="nfc" className="nfc-section">
          <div className="welcome-wrap">
            <h2 className="rv">La puce, <em>sans la carte</em></h2>
            <p className="welcome-lead rv">Un compte, plusieurs supports. Chaque étudiant choisit son propre design et ses propres couleurs.</p>
          </div>
          <div className="support-grid welcome-wrap rv">
            {[
              ["Bague NFC", "Discrète, étanche et légère.", "ring-support"],
              ["Bracelet NFC", "Souple, réglable et idéal pour le sport.", "bracelet-support"],
              ["Collier NFC", "Un pendentif discret porté chaque jour.", "pendant-support"],
            ].map(([title, copy, className]) => (
              <article className="support-card" key={title}>
                <span className="support-tag">NFC</span>
                <div className={`support-visual ${className}`} aria-hidden="true"><span /></div>
                <div className="support-caption"><div><h3>{title}</h3><p>{copy}</p></div><b>Découvrir</b></div>
              </article>
            ))}
          </div>
        </section>

        <section className="welcome-cta" id="contact">
          <div className="welcome-wrap">
            <h2 className="rv">Lancez Kartia dans <em>votre</em> école</h2>
            <p className="welcome-lead rv">Un pilote sur une classe suffit pour voir les points circuler.</p>
            <Link className="welcome-button cta-button" href="/login">Se connecter à Kartia</Link>
          </div>
        </section>
      </main>

      <footer className="welcome-footer">Kartia, projet de démonstration. Nom et design à adapter.</footer>
    </div>
  );
}

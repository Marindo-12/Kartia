"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { initWelcomeEffects } from "@/lib/welcome-effects";
import { initNfcShowcase } from "@/lib/nfc-showcase";
import "./welcome/welcome.css";

gsap.registerPlugin(ScrollTrigger);

const cardDesigns = [
  { key: "b", name: "Garçons", src: "/images/kartia-design-boys.webp", className: "ib" },
  { key: "g", name: "Filles", src: "/images/kartia-design-girls.webp", className: "ig" },
  { key: "o", name: "Obsidian", src: "/images/kartia-design-obsidian.webp", className: "io" },
] as const;

function CardFaces() {
  return (
    <div className="card" id="card">
      <div className="face front">
        {cardDesigns.map((design) => (
          <img key={design.key} className={design.className} src={design.src} alt="" />
        ))}
      </div>
      <div className="face back pb">
        <div className="bh"><b>ENSA</b><span>Khouribga · Carte Kartia</span></div>
        <div className="bm">
          <div className="nfcb"><svg viewBox="0 0 40 40" fill="none" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M10 12a12 12 0 0 1 0 16M17 8a18 18 0 0 1 0 24M24 4a24 24 0 0 1 0 32" /></svg></div>
          <small>Approchez la carte du lecteur</small>
          <div className="balp"><small>Solde disponible</small><div className="bbv">1 250 pts</div></div>
        </div>
        <div className="bf">Carte perdue ? Bloquez-la dans l’application.</div>
      </div>
      <div className="face back lb">
        <svg className="wv" viewBox="0 0 300 190" preserveAspectRatio="none" fill="none" stroke="#b79b5a" strokeWidth=".35" opacity=".5" aria-hidden="true">
          <path d="M0,120 C80,60 150,170 300,70" /><path d="M0,126 C80,68 150,172 300,80" /><path d="M0,132 C80,76 150,174 300,90" /><path d="M0,138 C80,84 150,176 300,100" /><path d="M0,144 C80,92 150,178 300,110" /><path d="M0,150 C80,100 150,180 300,120" /><path d="M0,156 C80,108 150,182 300,130" />
        </svg>
        <div className="lbi">
          <div className="lt"><b>ENSA</b><span>Khouribga · Carte étudiante</span></div>
          <dl><div><dt>Étudiant</dt><dd>Karim Tazi</dd></div><div><dt>Filière</dt><dd>Génie Informatique</dd></div><div><dt>Année</dt><dd>GI 3 · 2026-2027</dd></div></dl>
          <div className="lq" id="lq" /><div className="lbal"><small>Solde de points</small><div className="bbv">1 890 pts</div></div>
        </div>
      </div>
      <div className="side sl" /><div className="side sr" /><div className="side st" /><div className="side sb" />
    </div>
  );
}

function CardShowcase() {
  return (
    <div className="stage" id="stage">
      <div className="halo" />
      <button aria-label="Choisir ce design" className="ghost gl" type="button"><img alt="" /></button>
      <button aria-label="Choisir ce design" className="ghost gr" type="button"><img alt="" /></button>
      <i className="orb" /><i className="orb o2" /><i className="rip rp" style={{ animationDelay: "4s" }} /><i className="rip rp" style={{ animationDelay: "6.3s" }} />
      <div className="beam" /><i className="rip" /><i className="rip" style={{ animationDelay: "1.1s" }} /><i className="rip" style={{ animationDelay: "1.7s" }} />
      <div className="pedw"><div className="floor" /><div className="ped" id="ped"><div className="disk t"><i className="tk" /><i className="gv" /><i className="ix" /></div></div></div>
      <div className="chips" id="chips" />
      <div className="rise">
        <div aria-label="Carte Kartia en 3D. Faites glisser ou utilisez les flèches pour la tourner." className="scene" id="scene" role="img" tabIndex={0}>
          <CardFaces />
        </div>
        <div className="refl"><div className="ri" id="ri" /></div>
      </div>
      <button className="call l2" data-f="0" style={{ "--y": "20%" } as React.CSSProperties}>Photo holographique</button>
      <button className="call l2" data-f="0" style={{ "--y": "60%" } as React.CSSProperties}>Puce NFC : bus, buvette, store</button>
      <button className="call r2" data-f="0" style={{ "--y": "30%" } as React.CSSProperties}>QR code de secours</button>
      <button className="call r2" data-f="1" style={{ "--y": "60%" } as React.CSSProperties}>Solde de points en direct</button>
    </div>
  );
}

function Hero() {
  return (
    <header className="hero" id="top">
      <nav><a className="logo" href="#top"><Image alt="" height={1024} priority src="/images/logo.png" width={1536} />Kartia</a><div className="links"><a href="#demo"><span>Démo</span><span>Démo</span></a><a href="#why"><span>Pourquoi</span><span>Pourquoi</span></a><a href="#nfc"><span>NFC</span><span>NFC</span></a></div><a className="btn mag" href="#contact">Demander une démo</a></nav>
      <h1 className="sr">Kartia, une carte pour toute la vie du campus</h1>
      <CardShowcase />
      <canvas id="fx" aria-hidden="true" />
      <div className="ctl"><div aria-label="Design de la carte" className="pick" id="pick" role="group">
        {cardDesigns.map((design, index) => <button key={design.key} aria-label={`Design ${design.name}`} aria-pressed={index === 0} data-k={design.key} title={design.name} type="button"><img alt="" /></button>)}
      </div><p className="hint">Faites glisser la carte, changez de design</p></div>
    </header>
  );
}

function DemoSection() {
  return <section id="demo"><div className="wrap">
    <h2 className="rv">Essayez le <em>système</em></h2>
    <p className="lead rv">Jouez le professeur : chaque action met à jour le portefeuille de l’étudiant et la carte, en direct.</p>
    <div className="demo rv">
      <div className="pnl"><h3>Espace professeur</h3><p className="sub">Règles planifiées pour la séance de Lucas</p><div className="btns" id="rules" />
        <h3 style={{ marginTop: 22, fontSize: 20 }}>Lecteurs NFC</h3><p className="sub">Paiement par scan de la carte</p><div className="btns" id="pay" />
      </div>
      <div className="pnl"><h3>Lucas Moreau</h3><p className="sub">Informatique et IA</p>
        <div className="bal"><div><b id="bal">1 250</b><small>points à dépenser</small></div><div><b id="mer" style={{ fontSize: 36 }}>1 250</b><small>score de mérite</small></div><span className="lvl" id="lvl">Bronze</span></div>
        <div aria-live="polite" id="msg" /><div className="btns items" id="store" /><ul id="hist" />
      </div>
    </div>
  </div></section>;
}

function BenefitsSection() {
  const benefits = [
    ["01", "Étudiants", "Chaque effort est visible et récompensé. Les points paient de vrais services sur le campus."],
    ["02", "Écoles", "Moins de retards, un seul système pour la présence, la buvette, le bus et le store."],
    ["03", "Entreprises", "Des défis avec prix selon le classement et un vivier de talents vérifiés, avec consentement."],
  ];
  return <section id="why" style={{ paddingTop: 0 }}><div className="wrap"><h2 className="rv">Pourquoi <em>Kartia</em></h2><div className="cols rv">
    {benefits.map(([number, title, body]) => <div className="sp" key={number}><span className="n">{number}</span><h3>{title}</h3><p>{body}</p></div>)}
  </div></div></section>;
}

function NfcSection() {
  return <section id="nfc" style={{ paddingTop: 0, overflow: "hidden" }}>
    <div className="wrap"><h2 className="rv">La puce, <em>sans la carte</em></h2><p className="lead rv">Un compte, plusieurs supports. Chaque étudiant choisit son propre design et ses propres couleurs.</p></div>
    <div className="belt rv"><canvas aria-label="Bague, bracelet et collier NFC en 3D qui défilent de droite à gauche. Survolez un objet pour voir ses détails." id="bc" role="img" /><div aria-live="polite" className="tip" id="tip"><h3 /><p /></div></div>
    <div className="wrap"><div className="fin rv"><span>Votre design, vos couleurs</span><div aria-label="Choisir une finition" id="fin" role="group">
      <button aria-label="Original" aria-pressed="true" data-f="o" title="Original" type="button" style={{ background: "linear-gradient(90deg,#fff 50%,#111 50%)" }} />
      <button aria-label="Noir" aria-pressed="false" data-f="n" title="Noir" type="button" style={{ background: "#0b0b0b" }} />
      <button aria-label="Argent" aria-pressed="false" data-f="a" title="Argent" type="button" style={{ background: "#bdbdbd" }} />
      <button aria-label="Blanc" aria-pressed="false" data-f="w" title="Blanc" type="button" style={{ background: "#f6f6f6" }} />
      <button aria-label="Graphite" aria-pressed="false" data-f="g" title="Graphite" type="button" style={{ background: "#3d3d3d" }} />
    </div></div></div>
    <NfcDialog />
  </section>;
}

function NfcDialog() {
  return <div className="mdl" id="mdl" role="dialog" aria-modal="true" aria-label="Détails du support NFC"><div className="mbox">
    <button className="mx" id="mx" type="button" aria-label="Fermer">×</button><div className="mstage" id="mstage"><span className="mh">Glissez pour tourner</span></div>
    <div className="mside"><h3 id="mt" /><p id="mp" /><ul className="mf" id="mf" /><div><div className="mlab">Finition</div><div className="mrow"><div id="mfin" /><label className="cp"><input type="color" id="cpick" defaultValue="#cccccc" aria-label="Couleur libre" />Couleur libre</label></div></div>
      <p style={{ fontSize: 14 }}>Chaque étudiant choisit son propre design et ses propres couleurs.</p>
    </div>
  </div></div>;
}

function ContactSection() {
  return <><section className="cta" id="contact"><div className="wrap"><h2 className="rv">Lancez Kartia dans <em>votre</em> école</h2><p className="lead rv" style={{ margin: "0 auto 24px" }}>Un pilote sur une classe suffit pour voir les points circuler.</p><a className="btn mag" href="#top">Demander une démo</a></div></section><footer>Kartia, projet de démonstration. Nom et design à adapter.</footer></>;
}

export default function WelcomePage() {
  useEffect(() => {
    document.title = "Kartia, une carte pour toute la vie du campus";
    const cleanupEffects = initWelcomeEffects();
    const cleanupShowcase = initNfcShowcase();
    const context = gsap.context(() => {
      gsap.from(".hero .ttl .l", { y: 28, opacity: 0, filter: "blur(8px)", duration: 0.9, stagger: 0.025, ease: "power3.out", delay: 0.25 });
      gsap.utils.toArray<HTMLElement>(".rv").forEach((element) => {
        gsap.fromTo(element, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power2.out", scrollTrigger: { trigger: element, start: "top 88%", once: true } });
      });
    });
    return () => {
      context.revert();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      cleanupShowcase();
      cleanupEffects();
    };
  }, []);

  return <><div className="grid" /><Hero /><div aria-hidden="true" className="mq"><div id="mq" /></div><main><DemoSection /><BenefitsSection /><NfcSection /><ContactSection /></main></>;
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/* Textes : n'affiche que ce que Kartati fait vraiment. L'ordre = l'ordre des couches (avant -> arrière). */
const STEPS = [
  { key: "design", title: "Design", text: "Une finition satinée, en quatre coloris, au nom de l’étudiant." },
  { key: "nfc", title: "NFC", text: "On approche la carte pour s’identifier, sans contact." },
  { key: "chip", title: "Puce", text: "L’identité de l’étudiant, embarquée dans la carte." },
  { key: "qr", title: "QR code", text: "Un code à scanner, vérifié en une seconde." },
  { key: "sig", title: "Signature Ed25519", text: "Chaque carte est signée pour prouver qu’elle est authentique." },
] as const;

/* Chronologie (en « unités » de timeline, mappées sur le scroll) */
const TRAVEL = 1.2; // le hero s'efface, la vraie carte glisse au centre de l'écran vide
const SPLIT = 1;    // la carte se décompose en couches
const N = STEPS.length; // une étape par couche, avec son texte
const JOIN = 1;     // les couches se rejoignent
const TOTAL = TRAVEL + SPLIT + N + JOIN;

const FADE = ".deco,.refl,.ctl,#fx,.ttl,.sub2,.hud,.badge,.ghost,.call";

export default function HeroStory({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const story = root.current;
    if (!story) return;
    const nav = document.querySelector<HTMLElement>(".site-nav");
    const navHeight = () => nav?.getBoundingClientRect().height ?? 0;
    const scene = story.querySelector<HTMLElement>("#scene");
    const card = story.querySelector<HTMLElement>("#card");
    const front = story.querySelector<HTMLElement>(".face.front");
    const copy = story.querySelector<HTMLElement>(".xv-copy");
    const layers = gsap.utils.toArray<HTMLElement>(".xl", story);
    if (!scene || !card || !front || !copy || layers.length === 0) return;
    const fade = gsap.utils.toArray<HTMLElement>(FADE, story);
    const stack = [front, ...layers]; // stack[i] <-> STEPS[i]

    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      const gap = () => card.offsetWidth * 0.3;
      const rest = (i: number) => -(i + 2) * 2; // empilées derrière la face avant (z-fighting évité)

      mm.add("(prefers-reduced-motion: reduce)", () => {
        story.dataset.still = "true"; // pas d'épinglage : le hero reste normal, la liste s'affiche dessous
        return () => { delete story.dataset.still; };
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const mobile = window.matchMedia("(max-width: 900px)").matches;
        const centerY = () => {
          const r = scene.getBoundingClientRect();
          const now = Number(gsap.getProperty(scene, "y")) || 0;
          return window.innerHeight * (mobile ? 0.5 : 0.57) - (r.top + r.height / 2) + now;
        };
        const rightX = () => mobile ? 0 : window.innerWidth * 0.16;

        gsap.set(scene, { rotationZ: 7, y: 0, scale: 1 });
        gsap.set(card, { "--srx": "6deg", "--sry": "16deg" });
        gsap.set(layers, { z: (i: number) => rest(i) });
        gsap.set(copy, { autoAlpha: 0, x: -24 });

        let last = -2;
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: {
            trigger: story,
            start: () => `top top+=${navHeight()}`,
            end: () => `+=${Math.round(window.innerHeight * 6.5 + navHeight())}`,
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.6,
            invalidateOnRefresh: true,
            refreshPriority: 10, // mesuré avant les sections suivantes
            onUpdate: (self) => {
              const t = self.progress * TOTAL;
              story.classList.toggle("is-on", self.progress > 0.002);
              const s0 = TRAVEL + SPLIT;
              const step = t < s0 || t >= s0 + N ? -1 : Math.min(N - 1, Math.floor(t - s0));
              if (step !== last) {
                last = step;
                story.dataset.focus = String(step >= 0);
                stack.forEach((el, i) => el.classList.toggle("on", i === step));
                setActive(step);
              }
            },
          },
        });

        tl
          /* 1. le hero s'efface, la vraie carte descend au centre de l'écran vide */
          .to(fade, { autoAlpha: 0, duration: 0.8, ease: "power1.out" }, 0)
          .to(scene, { x: rightX, y: centerY, scale: 1.08, duration: TRAVEL }, 0)
          .to(card, { "--sry": "-28deg", "--srx": "8deg", duration: TRAVEL }, 0)
          /* 2. elle se décompose */
          .to(layers, { z: (i: number) => -(i + 1) * gap(), duration: SPLIT }, TRAVEL)
          .to(card, { "--sry": "-38deg", duration: SPLIT }, TRAVEL)
          .to(copy, { autoAlpha: 1, x: 0, duration: 0.5 }, TRAVEL + 0.4)
          /* 3. une couche après l'autre, avec son texte */
          .to(card, { "--sry": "-52deg", duration: N, ease: "none" }, TRAVEL + SPLIT)
          /* 4. elles se rejoignent, puis le scroll reprend vers les autres sections */
          .to(card, { "--sry": "-16deg", "--srx": "6deg", duration: JOIN }, TRAVEL + SPLIT + N)
          .to(layers, { z: (i: number) => rest(i), duration: JOIN }, TRAVEL + SPLIT + N)
          .to(copy, { autoAlpha: 0, x: -24, duration: 0.5 }, TRAVEL + SPLIT + N);

        return () => { story.classList.remove("is-on"); delete story.dataset.focus; };
      });
    }, story);

    /* les polices/images changent les hauteurs : on remesure pour que les sections suivantes soient bien placées */
    let mounted = true;
    let refreshFrame = 0;
    const refresh = () => {
      if (!mounted) return;
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => {
        if (mounted) ScrollTrigger.refresh();
      });
    };
    document.fonts?.ready.then(refresh);

    return () => {
      mounted = false;
      cancelAnimationFrame(refreshFrame);
      // Revert GSAP context first (kills tweens, timelines, ScrollTriggers created within)
      ctx.revert();
      // Revert matchMedia contexts
      mm.revert();
      // Defensive: kill any remaining ScrollTriggers attached to this story
      ScrollTrigger.getAll().forEach((trigger) => {
        const t = trigger.trigger;
        if (t === story || (t instanceof Node && story.contains(t))) {
          trigger.kill();
        }
      });
    };
  }, []);

  return (
    <div className="story" ref={root}>
      {children}
      <div className="xv-copy">
        <ol className="xv-steps">
          {STEPS.map((s, i) => (
            <li key={s.key} className={`xv-step${active === i ? " on" : ""}`}>
              <b>{String(i + 1).padStart(2, "0")}</b>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

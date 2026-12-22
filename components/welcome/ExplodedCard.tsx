"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const STEPS = [
  { key: "design", title: "Design", text: "Une finition satinée, en quatre coloris, au nom de l’étudiant." },
  { key: "nfc", title: "NFC", text: "On approche la carte pour s’identifier, sans contact." },
  { key: "chip", title: "Puce", text: "L’identité de l’étudiant, embarquée dans la carte." },
  { key: "qr", title: "QR code", text: "Un code à scanner, vérifié en une seconde." },
  { key: "sig", title: "Signature Ed25519", text: "Chaque carte est signée pour prouver qu’elle est authentique." },
] as const;

const PREPARE = 1;
const EXPLODE = 1;
const TOTAL = PREPARE + EXPLODE + STEPS.length + 1;

function qrCells() {
  const cells: [number, number][] = [];
  let seed = 7;
  for (let row = 0; row < 21; row++) {
    for (let column = 0; column < 21; column++) {
      const finder = (row < 7 && column < 7) || (row < 7 && column > 13) || (row > 13 && column < 7);
      let filled: boolean;
      if (finder) {
        const finderRow = row > 13 ? row - 14 : row;
        const finderColumn = column > 13 ? column - 14 : column;
        filled = finderRow === 0 || finderRow === 6 || finderColumn === 0 || finderColumn === 6 || (finderRow >= 2 && finderRow <= 4 && finderColumn >= 2 && finderColumn <= 4);
      } else {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        filled = ((seed >> 16) & 1) === 0;
      }
      if (filled) cells.push([row, column]);
    }
  }
  return cells;
}

function NfcArcs() {
  return <><path d="M6 5c3 4 3 10 0 14" /><path d="M11 3c4.6 5.4 4.6 12.6 0 18" /><path d="M15 1c6 7 6 15 0 22" /></>;
}

function FrontLayer() {
  return (
    <div className="ka ia" style={{ "--card-color": "#c7ef45" } as CSSProperties}>
      <div className="ka-art">
        <div className="ka-logo">KARTATI</div>
        <div className="ka-school">ENSAK<small>Student</small></div>
        <div className="ka-chip" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <div className="ka-num">•••• 0042</div>
        <svg className="ka-seal" viewBox="0 0 100 100" aria-hidden="true">
          <defs><path id="xv-seal" d="M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0" /></defs>
          <circle className="ka-ring" cx="50" cy="50" r="48" />
          <text><textPath href="#xv-seal" textLength="243" lengthAdjust="spacing">KARTATI · STUDENT · KARTATI · STUDENT ·</textPath></text>
          <g className="ka-nfc" transform="translate(37 37) scale(1.08)"><NfcArcs /></g>
        </svg>
      </div>
    </div>
  );
}

function NfcLayer() {
  return (
    <svg className="xv-svg" viewBox="0 0 300 486" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <rect key={index} x={26 + index * 9} y={40 + index * 9} width={248 - index * 18} height={406 - index * 18} rx={16 - index} fill="none" stroke="#c7ef45" strokeOpacity={0.8 - index * 0.07} strokeWidth="1.4" />
      ))}
      <g transform="translate(118 203) scale(2.5)" fill="none" stroke="#c7ef45" strokeWidth="2.2" strokeLinecap="round"><NfcArcs /></g>
    </svg>
  );
}

function ChipLayer() {
  return (
    <svg className="xv-svg" viewBox="0 0 300 486" aria-hidden="true">
      <g fill="none" stroke="#c7ef45" strokeOpacity=".55" strokeWidth="1.3">
        {Array.from({ length: 6 }, (_, index) => (
          <g key={index}>
            <path d={`M105 ${208 + index * 14} H${70 - index * 9} V${150 - index * 20}`} />
            <path d={`M195 ${208 + index * 14} H${230 + index * 9} V${150 - index * 20}`} />
            <path d={`M${112 + index * 15} 288 V${330 + index * 14} H${60 + index * 28} V440`} />
          </g>
        ))}
      </g>
      <rect x="105" y="198" width="90" height="90" rx="10" fill="#0f1a0c" stroke="#c7ef45" strokeWidth="2" />
      <text x="150" y="257" textAnchor="middle" fontSize="34" fontWeight="800" fill="#c7ef45" fontFamily="DM Sans, sans-serif">ID</text>
    </svg>
  );
}

function QrLayer() {
  const cells = useMemo(() => qrCells(), []);
  return (
    <svg className="xv-svg" viewBox="0 0 300 486" aria-hidden="true">
      <g transform="translate(60 128) scale(8.5)" fill="#0b0b0b">
        {cells.map(([row, column]) => <rect key={`${row}-${column}`} x={column} y={row} width="1.02" height="1.02" />)}
      </g>
      <text x="150" y="445" textAnchor="middle" fontSize="13" letterSpacing="3" fill="#333" fontFamily="DM Sans, sans-serif">KARTIA.ENSAK.MA</text>
    </svg>
  );
}

function SignatureLayer() {
  return (
    <svg className="xv-svg" viewBox="0 0 300 486" aria-hidden="true">
      <text x="150" y="290" textAnchor="middle" fontSize="190" fontStyle="italic" fontWeight="300" fill="#55585c" fillOpacity=".55" fontFamily="Newsreader, Georgia, serif">K</text>
      <text x="150" y="430" textAnchor="middle" fontSize="12" letterSpacing="3" fill="#3d4044" fontFamily="DM Sans, sans-serif">ED25519 · SIGNED</text>
    </svg>
  );
}

const LAYERS = [FrontLayer, NfcLayer, ChipLayer, QrLayer, SignatureLayer];

export default function ExplodedCard() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const section = root.current;
    const cardStage = stage.current;
    const copy = section?.querySelector<HTMLElement>(".xv-copy");
    if (!section || !cardStage || !copy) return;

    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    const context = gsap.context(() => {
      const layers = gsap.utils.toArray<HTMLElement>(".xv-layer");
      const separation = () => cardStage.offsetWidth * 0.3;
      gsap.set(layers, { z: (index: number) => -index * 2 });

      media.add("(prefers-reduced-motion: reduce)", () => {
        setStill(true);
        gsap.set(copy, { autoAlpha: 1, x: 0 });
        gsap.set(cardStage, { rotationY: -38, rotationX: 8, rotationZ: 7 });
        gsap.set(layers, { z: (index: number) => -index * separation() });
      });

      media.add("(prefers-reduced-motion: no-preference)", () => {
        setStill(false);
        gsap.set(copy, { autoAlpha: 0, x: -24 });
        gsap.set(cardStage, { rotationY: -16, rotationX: 6, rotationZ: 7, scale: 1 });
        let previousStep = -2;
        const timeline = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "+=320%",
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (trigger) => {
              const progress = trigger.progress * TOTAL;
              const stepStart = PREPARE + EXPLODE;
              const step = progress < stepStart || progress >= stepStart + STEPS.length ? -1 : Math.min(STEPS.length - 1, Math.floor(progress - stepStart));
              if (step !== previousStep) {
                previousStep = step;
                setActive(step);
              }
            },
          },
        });
        timeline.to(cardStage, { rotationY: -28, rotationX: 8, scale: 1.04, duration: PREPARE }, 0)
          .to(layers, { z: (index: number) => -index * separation(), duration: EXPLODE }, PREPARE)
          .to(cardStage, { rotationY: -38, duration: EXPLODE }, PREPARE)
          .to(copy, { autoAlpha: 1, x: 0, duration: .55 }, PREPARE + .4)
          .to(cardStage, { rotationY: -52, duration: STEPS.length, ease: "none" }, PREPARE + EXPLODE)
          .to(cardStage, { rotationY: -16, rotationX: 6, scale: 1, duration: 1 }, PREPARE + EXPLODE + STEPS.length)
          .to(layers, { z: (index: number) => -index * 2, duration: 1 }, PREPARE + EXPLODE + STEPS.length);
      });
    }, section);

    return () => {
      media.revert();
      context.revert();
    };
  }, []);

  return (
    <section ref={root} className={`xv${still ? " is-static" : ""}`} data-focus={String(active >= 0)} aria-labelledby="xv-title">
      <div className="xv-in">
        <div className="xv-copy">
          <p className="xv-kicker">À L’INTÉRIEUR</p>
          <h2 id="xv-title">Bien plus qu’une carte. <em>Une identité intelligente.</em></h2>
          <p className="xv-lead">Cinq couches, une seule carte. Fais défiler pour voir ce qu’elle cache.</p>
          <ol className="xv-steps">
            {STEPS.map((step, index) => (
              <li key={step.key} className={`xv-step${active === index ? " on" : ""}`}>
                <b>{String(index + 1).padStart(2, "0")}</b>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="xv-view" aria-hidden="true">
          <div className="xv-stage" ref={stage}>
            {LAYERS.map((Layer, index) => (
              <div key={index} className={`xv-layer${active === index ? " on" : ""}`} data-k={index + 1}>
                <Layer />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

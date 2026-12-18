"use client";

import { useEffect, useRef } from "react";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const PHRASE = "Une carte pour tout le campus";

export default function SolveTransition() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const phraseRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      !sectionRef.current ||
      !trackRef.current ||
      !phraseRef.current
    ) {
      return;
    }

    const section = sectionRef.current;
    const track = trackRef.current;
    const phrase = phraseRef.current;

    const letters = Array.from(
      phrase.querySelectorAll(".solve-letter")
    ) as HTMLElement[];

    if (!letters.length) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const ctx = gsap.context(() => {
      /*
       * ─────────────────────────────────────
       * REDUCED MOTION
       * ─────────────────────────────────────
       */

      if (prefersReducedMotion) {
        gsap.set(track, {
          x: 0,
        });

        gsap.set(letters, {
          opacity: 1,
          x: 0,
          y: 0,
          rotation: 0,
          scale: 1,
        });

        return;
      }

      /*
       * ─────────────────────────────────────
       * POSITION INITIALE
       *
       * Toute la phrase commence
       * complètement hors de l'écran à droite.
       * ─────────────────────────────────────
       */

      gsap.set(track, {
        x: () => window.innerWidth + 120,
      });

      /*
       * ─────────────────────────────────────
       * ÉTAT INITIAL DES LETTRES
       *
       * IMPORTANT :
       * Le scale est volontairement aléatoire.
       *
       * Chaque lettre aura donc son propre
       * effet de composition.
       * ─────────────────────────────────────
       */

      letters.forEach((letter) => {
        gsap.set(letter, {
          opacity: 0,

          x: () => gsap.utils.random(50, 180),

          y: () => gsap.utils.random(-90, 90),

          rotation: () => gsap.utils.random(-28, 28),

          scale: () => gsap.utils.random(0.35, 1.65),

          transformOrigin: "center center",
        });
      });

      /*
       * ─────────────────────────────────────
       * TIMELINE
       *
       * scrub permet automatiquement :
       *
       * Scroll down → animation forward
       * Scroll up   → animation backward
       *
       * Donc le scale reviendra aussi
       * correctement lorsque l'utilisateur
       * remonte.
       * ─────────────────────────────────────
       */

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,

          start: "top top",

          end: "+=300%",

          pin: true,

          scrub: 0.7,

          anticipatePin: 1,

          invalidateOnRefresh: true,
        },
      });

      /*
       * ─────────────────────────────────────
       * 1. MOUVEMENT HORIZONTAL GLOBAL
       *
       * Toute la phrase traverse l'écran
       * depuis la droite vers la gauche.
       * ─────────────────────────────────────
       */

      tl.to(
        track,
        {
          x: () => {
            const phraseWidth = phrase.scrollWidth;

            /*
             * La phrase sort volontairement
             * à gauche.
             */

            return -(
              phraseWidth -
              window.innerWidth * 0.25
            );
          },

          duration: 1,

          ease: "none",
        },
        0
      );

      /*
       * ─────────────────────────────────────
       * 2. COMPOSITION DES LETTRES
       *
       * C'EST LA CORRECTION PRINCIPALE.
       *
       * Avant :
       * l'animation se terminait trop vite.
       *
       * Maintenant :
       * elle est répartie sur presque
       * toute la durée du scroll horizontal.
       *
       * Ainsi chaque nouvelle partie
       * qui arrive à l'écran continue
       * d'avoir son effet scale.
       * ─────────────────────────────────────
       */

      tl.to(
        letters,
        {
          opacity: 1,

          x: 0,

          y: 0,

          rotation: 0,

          scale: 1,

          duration: 0.28,

          stagger: {
            /*
             * Toutes les lettres sont réparties
             * sur 85% de la timeline.
             *
             * C'est beaucoup mieux que "each",
             * car l'effet accompagne toute
             * la phrase pendant son entrée.
             */

            amount: 0.85,

            from: "start",
          },

          ease: "power3.out",
        },
        0
      );

      /*
       * ─────────────────────────────────────
       * PETITE VIE À LA FIN
       *
       * Lorsque les dernières lettres arrivent,
       * la phrase se stabilise.
       * ─────────────────────────────────────
       */

      tl.to(
        letters,
        {
          y: (index) =>
            index % 2 === 0 ? -5 : 5,

          duration: 0.1,

          stagger: {
            amount: 0.12,
            from: "start",
          },

          ease: "sine.inOut",
        },
        0.82
      );

      tl.to(
        letters,
        {
          y: 0,

          duration: 0.1,

          stagger: {
            amount: 0.12,
            from: "start",
          },

          ease: "sine.inOut",
        },
        0.9
      );
    }, section);

    return () => ctx.revert();
  }, []);

  const words = PHRASE.split(" ");

  return (
    <section
      ref={sectionRef}
      className="relative h-screen w-full overflow-hidden bg-transparent"
    >
      {/* Transparent background - lets page background show through */}

      {/* Hover radial gradient effect like .sp/.pnl cards */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(260px_at_center,rgba(255,255,255,0.06),transparent_70%)] opacity-0 hover:opacity-100 transition-opacity duration-700" aria-hidden="true" />

      {/* Main horizontal area */}
      <div className="relative flex h-full w-full items-center">
        <div
          ref={trackRef}
          className="will-change-transform"
        >
          <div
            ref={phraseRef}
            className="flex items-center whitespace-nowrap"
          >
            {words.map((word, wordIndex) => (
              <span
                key={`${word}-${wordIndex}`}
                className="inline-flex shrink-0 whitespace-nowrap"
              >
                {Array.from(word).map(
                  (character, characterIndex) => (
                    <span
                      key={`${character}-${characterIndex}`}
                      className="solve-letter inline-block will-change-transform"
                      style={{
                        fontFamily:
                          "'LayGrotesk', 'Inter', sans-serif",
                      }}
                    >
                      {character}
                    </span>
                  )
                )}

                {/*
                 * ESPACE RÉEL ENTRE LES MOTS
                 *
                 * On utilise une largeur fixe
                 * responsive au lieu d'un petit
                 * espace en em qui pouvait devenir
                 * trop petit visuellement.
                 */}

                {wordIndex < words.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="inline-block w-8 sm:w-10 md:w-14 lg:w-20"
                  />
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Typography */}
      <style>{`
        .solve-letter {
          font-size: clamp(5rem, 13vw, 13rem);
          font-weight: 700;
          line-height: 0.82;
          letter-spacing: -0.055em;
          color: #ffffff;
        }

        @media (max-width: 768px) {
          .solve-letter {
            font-size: clamp(4rem, 18vw, 8rem);
            letter-spacing: -0.05em;
          }
        }
      `}</style>
    </section>
  );
}
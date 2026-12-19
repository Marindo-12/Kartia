"use client";

import { useEffect, useRef } from "react";

export default function NfcWearablesSection() {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      track.style.animationPlayState = "paused";
      return;
    }

    // Pause on hover
    const section = track.closest("section");
    if (section) {
      const pause = () => {
        track.style.animationPlayState = "paused";
      };
      const resume = () => {
        track.style.animationPlayState = "running";
      };
      section.addEventListener("mouseenter", pause);
      section.addEventListener("mouseleave", resume);
      return () => {
        section.removeEventListener("mouseenter", pause);
        section.removeEventListener("mouseleave", resume);
        track.style.removeProperty("animation-play-state");
      };
    }
  }, []);

  const wearables = [
    {
      key: "ring",
      label: "Bague NFC",
      src: "/images/nfc_smart_ring_boy_hand.jpeg",
      alt: "Bague NFC sur un doigt",
    },
    {
      key: "bracelet",
      label: "Bracelet NFC",
      src: "/images/nfc-bracelt.jpeg",
      alt: "Bracelet NFC au poignet",
    },
    {
      key: "collar",
      label: "Collier NFC",
      src: "/images/nfc_smart_necklace_boy_chest.jpeg",
      alt: "Collier NFC au cou",
    },
  ] as const;

  return (
    <section id="nfc-wearables" aria-labelledby="wearables-title">
      <div className="wrap">
        <h2 id="wearables-title" className="rv">
          Vos <em>essentiels</em>, connectés
        </h2>
      </div>

      <div className="wearables-track-wrap" role="list" aria-label="Supports NFC portables">
        <div className="wearables-track" ref={trackRef} role="listitem">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="wearables-set" role="list">
              {wearables.map((item) => (
                <article
                  key={`${i}-${item.key}`}
                  className="wearable-card"
                  role="listitem"
                >
                  <div className="wearable-media">
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="wearable-glow" aria-hidden="true" />
                  </div>
                  <div className="wearable-info">
                    <span className="wearable-label">{item.label}</span>
                  </div>
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        @keyframes scroll-track {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }

        #nfc-wearables {
          position: relative;
          padding: clamp(80px, 10vw, 140px) 0;
          background: linear-gradient(
            180deg,
            transparent 0%,
            rgba(28, 50, 99, 0.08) 50%,
            transparent 100%
          );
        }

        #wearables-title {
          font-size: clamp(36px, 5.5vw, 64px);
          line-height: 1.02;
          letter-spacing: -0.02em;
          margin: 0 0 12px;
          text-align: center;
        }

        #wearables-title em {
          font-style: italic;
          font-weight: 300;
        }

        .wearables-track-wrap {
          position: relative;
          overflow: hidden;
          mask-image: linear-gradient(
            90deg,
            transparent,
            #000 10%,
            #000 90%,
            transparent
          );
          -webkit-mask-image: linear-gradient(
            90deg,
            transparent,
            #000 10%,
            #000 90%,
            transparent
          );
        }

        .wearables-track {
          display: flex;
          width: max-content;
          animation: scroll-track 40s linear infinite;
          will-change: transform;
        }

        .wearables-set {
          display: flex;
          gap: clamp(24px, 3.5vw, 48px);
          min-width: max-content;
          padding: 0 clamp(24px, 3vw, 40px);
        }

        .wearable-card {
          position: relative;
          flex: 0 0 clamp(260px, 30vw, 360px);
          aspect-ratio: 3 / 4;
          border-radius: 28px;
          overflow: hidden;
          background: #0a0a0a;
          cursor: pointer;
          transition:
            transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1),
            box-shadow 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
        }

        .wearable-card::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          border: 1px solid rgba(255, 255, 255, 0.12);
          pointer-events: none;
          transition: border-color 0.4s;
          z-index: 2;
        }

        .wearable-card:hover {
          transform: translateY(-16px) scale(1.03);
          box-shadow: 0 48px 80px -24px rgba(0, 0, 0, 0.6),
            0 0 0 1px rgba(255, 255, 255, 0.18);
        }

        .wearable-card:hover::before {
          border-color: rgba(255, 255, 255, 0.35);
        }

        .wearable-media {
          position: relative;
          width: 100%;
          height: 100%;
          overflow: hidden;
        }

        .wearable-media img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 1.2s cubic-bezier(0.2, 0.8, 0.2, 1), filter 0.6s;
          filter: grayscale(0.15) contrast(1.02);
        }

        .wearable-card:hover .wearable-media img {
          transform: scale(1.08);
          filter: grayscale(0) contrast(1.05);
        }

        .wearable-glow {
          position: absolute;
          inset: 0;
          background: radial-gradient(
            ellipse at 50% 0%,
            rgba(255, 255, 255, 0.12),
            transparent 60%
          );
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.5s;
        }

        .wearable-card:hover .wearable-glow {
          opacity: 1;
        }

        .wearable-info {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          padding: clamp(20px, 2.5vw, 28px);
          background: linear-gradient(
            180deg,
            transparent 0%,
            rgba(0, 0, 0, 0.75) 55%,
            rgba(0, 0, 0, 0.95) 100%
          );
          transform: translateY(8px);
          opacity: 0;
          transition:
            transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1),
            opacity 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
        }

        .wearable-card:hover .wearable-info {
          transform: translateY(0);
          opacity: 1;
        }

        .wearable-label {
          display: inline-block;
          font: 500 clamp(14px, 1.8vw, 16px) "DM Sans", system-ui, sans-serif;
          color: #fff;
          letter-spacing: 0.02em;
          text-transform: uppercase;
          background: rgba(0, 0, 0, 0.55);
          backdrop-filter: blur(12px);
          padding: 10px 20px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.15);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
        }

        @media (max-width: 760px) {
          .wearables-set {
            gap: 16px;
            padding: 0 16px;
          }

          .wearable-card {
            flex: 0 0 240px;
          }

          .wearable-label {
            font-size: 13px;
            padding: 8px 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .wearables-track {
            animation: none;
            display: grid;
            grid-auto-flow: column;
            gap: clamp(24px, 3.5vw, 48px);
            overflow-x: auto;
            padding: 0 clamp(24px, 3vw, 40px);
            scroll-snap-type: x mandatory;
          }

          .wearables-set {
            display: contents;
          }

          .wearable-card {
            scroll-snap-align: start;
            flex: 0 0 clamp(280px, 80vw, 360px);
          }
        }
      `}</style>
    </section>
  );
}

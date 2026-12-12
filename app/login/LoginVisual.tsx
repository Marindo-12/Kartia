"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The right-hand panel, like the video panel of the Claude login page.
 * Underneath: a looping CSS scene (the Kartia card on a glass pedestal) that always works.
 * On top: an optional real video. Drop kartia-login.webm / kartia-login.mp4 in /public/videos
 * and it fades in over the scene as soon as it can play. If the files are missing, nothing breaks.
 */
export default function LoginVisual() {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) video.current?.pause();
  }, []);

  const chips: [string, string, string, string][] = [
    ["+50 Présence", "70%", "46%", "0s"],
    ["+300 Hackathon", "16%", "36%", "2.3s"],
    ["-5 Bus", "66%", "62%", "4.6s"],
    ["+120 Certificat", "22%", "58%", "6.8s"],
  ];

  return (
    <aside className="lg-visual" aria-hidden="true">
      <div className="lg-scene">
        <div className="lg-halo" />
        <i className="lg-orb" /><i className="lg-orb o2" />
        <div className="lg-ped">
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className="lg-disk" style={{ transform: `translateZ(${-(i + 1) * 2.4}px)` }} />
          ))}
          <div className="lg-disk t"><i className="lg-tk" /></div>
        </div>
        <div className="lg-ghost">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/card-obsidian.webp" alt="" />
        </div>
        <div className="lg-rise">
          <div className="lg-card">
            <div className="lg-face">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/card-boys.webp" alt="" /></div>
            <div className="lg-face b">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/card-girls.webp" alt="" /></div>
          </div>
        </div>
        {chips.map(([t, x, y, d]) => (
          <span key={t} className="lg-chip" style={{ left: x, top: y, animationDelay: d }}>{t}</span>
        ))}
        {Array.from({ length: 16 }, (_, i) => (
          <i key={i} className="lg-p" style={{ left: `${(i * 37) % 100}%`, animationDuration: `${9 + (i % 5) * 2}s`, animationDelay: `-${(i * 1.7) % 9}s` }} />
        ))}
        <div className="lg-sheen" />
      </div>

      <video ref={video} className={`lg-video${ready ? " on" : ""}`} autoPlay muted loop playsInline preload="auto" onCanPlay={() => setReady(true)}>
        <source src="/videos/kartia-login.webm" type="video/webm" />
        <source src="/videos/kartia-login.mp4" type="video/mp4" />
      </video>

      <div className="lg-shade" />
      <div className="lg-cap">
        <p>Une carte. <em>Tout le campus.</em></p>
        <small>Présence, points, paiements et accès, au même endroit.</small>
      </div>
    </aside>
  );
}
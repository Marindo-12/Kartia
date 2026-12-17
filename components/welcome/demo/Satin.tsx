"use client";

import Image from "next/image";
import { useState, type PointerEvent } from "react";

type SatinProps = { src: string; alt: string };

/** Interactive satin-like image: pointer movement draws a soft travelling sheen and folds. */
export default function Satin({ src, alt }: SatinProps) {
  const [pressed, setPressed] = useState(false);

  function move(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--satin-x", `${((event.clientX - bounds.left) / bounds.width) * 100}%`);
    event.currentTarget.style.setProperty("--satin-y", `${((event.clientY - bounds.top) / bounds.height) * 100}%`);
  }

  return (
    <div
      className={`satin-canvas${pressed ? " is-grabbed" : ""}`}
      onPointerMove={move}
      onPointerDown={(event) => { if (event.button === 0) { event.currentTarget.setPointerCapture(event.pointerId); setPressed(true); } }}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onLostPointerCapture={() => setPressed(false)}
      role="img"
      aria-label={`${alt}. Maintenez le clic et déplacez le pointeur pour animer les reflets.`}
    >
      <Image src={src} alt="" fill priority sizes="(max-width: 760px) 90vw, 48vw" className="satin-photo" />
      <span className="satin-fold satin-fold-one" aria-hidden="true" />
      <span className="satin-fold satin-fold-two" aria-hidden="true" />
      <span className="satin-shine" aria-hidden="true" />
      <span className="satin-grain" aria-hidden="true" />
    </div>
  );
}

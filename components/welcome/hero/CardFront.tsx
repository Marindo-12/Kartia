import type { CSSProperties } from "react";
import { cardDesigns } from "@/data/welcome";

/* Front face drawn in pure HTML/CSS (no <img>).
   Keeps your existing structure: one .card-art per design, `off` toggled by your JS. */
export default function CardFront() {
  return (
    <div className="face front">
      {cardDesigns.map((design) => {
        const pathId = `ka-seal-${design.key}`;
        return (
          <div
            key={design.key}
            className={`card-art ka ${design.className}${design.key === cardDesigns[0].key ? "" : " off"}`}
            style={{ "--card-color": design.color } as CSSProperties}
          >
            <div className="ka-art">
              <div className="ka-logo">KARTATI</div>
              <div className="ka-school">
                ENSAK<small>Student</small>
              </div>
              <div className="ka-chip" aria-hidden="true"><i /><i /><i /><i /><i /></div>
              <div className="ka-num">•••• 0042</div>
              <svg className="ka-seal" viewBox="0 0 100 100" aria-hidden="true">
                <defs>
                  <path id={pathId} d="M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0" />
                </defs>
                <circle className="ka-ring" cx="50" cy="50" r="48" />
                <text>
                  <textPath href={`#${pathId}`} textLength="243" lengthAdjust="spacing">
                    KARTATI • STUDENT • KARTATI • STUDENT •{" "}
                  </textPath>
                </text>
                <g className="ka-nfc" transform="translate(37 37) scale(1.08)">
                  <path d="M6 5c3 4 3 10 0 14" />
                  <path d="M11 3c4.6 5.4 4.6 12.6 0 18" />
                  <path d="M15 1c6 7 6 15 0 22" />
                </g>
              </svg>
            </div>
          </div>
        );
      })}
    </div>
  );
}
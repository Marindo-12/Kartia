import type { CSSProperties } from "react";
import { cardDesigns } from "@/data/welcome";

export default function CardFront() {
  return (
    <div className="face front">
      {cardDesigns.map((design) => (
        <div key={design.key} className={`card-art ${design.className}${design.key === cardDesigns[0].key ? "" : " off"}`} style={{ "--card-color": design.color } as CSSProperties}>
          <img src={design.src} alt={`Carte étudiante Kartia ${design.name}`} draggable={false} />
        </div>
      ))}
    </div>
  );
}

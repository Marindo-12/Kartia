import type { CSSProperties } from "react";
import { cardDesigns } from "@/data/welcome";

export default function CardFront() {
  return (
    <div className="face front">
      {cardDesigns.map((design) => (
        <div key={design.key} className={`card-art ${design.className}${design.key === cardDesigns[0].key ? "" : " off"}`} style={{ "--card-color": design.color } as CSSProperties}>
          <div className="card-art-head"><span>KARTIA</span><span>ENSAK<br />STUDENT</span></div>
          <div className="card-art-chip" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="card-art-footer"><span>STUDENT CARD</span><span>•••• 0042</span></div>
          <span className="card-art-contactless" aria-hidden="true">)))</span>
        </div>
      ))}
    </div>
  );
}

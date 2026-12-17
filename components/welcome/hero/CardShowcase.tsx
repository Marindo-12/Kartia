import type { CSSProperties } from "react";
import { callouts, cardDesigns } from "@/data/welcome";
import Card from "./Card";

export default function CardShowcase() {
  return (
    <div className="stage" id="stage">
      <div className="halo" />
      <button aria-label={`Choisir le design ${cardDesigns[1].name}`} className="ghost gl" data-k={cardDesigns[1].key} type="button"><span aria-hidden="true" style={{ "--card-color": cardDesigns[1].color, "--card-image": `url(${cardDesigns[1].src})` } as CSSProperties} /></button>
      <button aria-label={`Choisir le design ${cardDesigns[2].name}`} className="ghost gr" data-k={cardDesigns[2].key} type="button"><span aria-hidden="true" style={{ "--card-color": cardDesigns[2].color, "--card-image": `url(${cardDesigns[2].src})` } as CSSProperties} /></button>
      <i className="orb" />
      <i className="orb o2" />
      <i className="rip rp" style={{ animationDelay: "4s" }} />
      <i className="rip rp" style={{ animationDelay: "6.3s" }} />
      <div className="beam" />
      <i className="rip" />
      <i className="rip" style={{ animationDelay: "1.1s" }} />
      <i className="rip" style={{ animationDelay: "1.7s" }} />
      <div className="pedw">
        <div className="floor" />
        <div className="ped" id="ped">
          <div className="disk t"><i className="tk" /><i className="gv" /><i className="ix" /></div>
        </div>
      </div>
      <div className="chips" id="chips" />
      <div className="rise">
        <div aria-label="Carte Kartia en 3D. Faites glisser ou utilisez les flèches pour la tourner." className="scene" id="scene" role="img" tabIndex={0}>
          <Card />
        </div>
        <div className="refl"><div className="ri" id="ri" /></div>
      </div>
      {callouts.map(({ side, face, y, label }) => (
        <button key={label} className={`call ${side}`} data-f={face} style={{ "--y": y } as CSSProperties}>
          {label}
        </button>
      ))}
    </div>
  );
}

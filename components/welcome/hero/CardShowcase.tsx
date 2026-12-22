import Card from "./Card";

export default function CardShowcase() {
  return (
    <div className="stage" id="stage">
      {/* Tout le décor du hero est regroupé ici pour pouvoir s'effacer d'un bloc au scroll */}
      <div className="deco">
        <div className="halo" />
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
      </div>
      <div className="rise">
        <div aria-label="Carte Kartati en 3D. Faites glisser ou utilisez les flèches pour la tourner." className="scene" id="scene" role="img" tabIndex={0}>
          <Card />
        </div>
        <div className="refl"><div className="ri" id="ri" /></div>
      </div>
    </div>
  );
}
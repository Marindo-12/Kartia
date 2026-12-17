import { cardDesigns } from "@/data/welcome";

export default function DesignPicker() {
  return (
    <div className="ctl">
      <div aria-label="Design de la carte" className="pick" id="pick" role="group">
        {cardDesigns.map((design, index) => (
          <button key={design.key} aria-label={`Design ${design.name}`} aria-pressed={index === 0} data-k={design.key} title={design.name} type="button">
            <img alt="" />
          </button>
        ))}
      </div>
      <p className="hint">Faites glisser la carte, changez de design</p>
    </div>
  );
}

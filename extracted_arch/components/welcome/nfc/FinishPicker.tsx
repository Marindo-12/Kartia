import { nfcFinishes } from "@/data/welcome";

export default function FinishPicker() {
  return (
    <div className="fin rv">
      <span>Votre design, vos couleurs</span>
      <div aria-label="Choisir une finition" id="fin" role="group">
        {nfcFinishes.map(({ key, label, background }, index) => (
          <button key={key} aria-label={label} aria-pressed={index === 0} data-f={key} title={label} type="button" style={{ background }} />
        ))}
      </div>
    </div>
  );
}

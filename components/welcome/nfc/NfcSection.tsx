import FinishPicker from "./FinishPicker";
import NfcDialog from "./NfcDialog";

export default function NfcSection() {
  return (
    <section id="nfc" style={{ paddingTop: 0, overflow: "hidden" }}>
      <div className="wrap">
        <h2 className="rv">La puce, <em>sans la carte</em></h2>
        <p className="lead rv">Un compte, plusieurs supports. Chaque étudiant choisit son propre design et ses propres couleurs.</p>
      </div>
      <div className="belt rv">
        <div className="nfc-canvas-host" id="bc-host" />
        <div aria-live="polite" className="tip" id="tip"><h3 /><p /></div>
      </div>
      <div className="wrap"><FinishPicker /></div>
      <NfcDialog />
    </section>
  );
}

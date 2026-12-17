export default function NfcDialog() {
  return (
    <div className="mdl" id="mdl" role="dialog" aria-modal="true" aria-label="Détails du support NFC">
      <div className="mbox">
        <button className="mx" id="mx" type="button" aria-label="Fermer">×</button>
        <div className="mstage" id="mstage"><span className="mh">Glissez pour tourner</span></div>
        <div className="mside">
          <h3 id="mt" />
          <p id="mp" />
          <ul className="mf" id="mf" />
          <div>
            <div className="mlab">Finition</div>
            <div className="mrow">
              <div id="mfin" />
              <label className="cp">
                <input type="color" id="cpick" defaultValue="#cccccc" aria-label="Couleur libre" />
                Couleur libre
              </label>
            </div>
          </div>
          <p style={{ fontSize: 14 }}>Chaque étudiant choisit son propre design et ses propres couleurs.</p>
        </div>
      </div>
    </div>
  );
}

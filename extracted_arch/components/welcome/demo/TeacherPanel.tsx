export default function TeacherPanel() {
  return (
    <div className="pnl">
      <h3>Espace professeur</h3>
      <p className="sub">Règles planifiées pour la séance de Lucas</p>
      <div className="btns" id="rules" />
      <h3 style={{ marginTop: 22, fontSize: 20 }}>Lecteurs NFC</h3>
      <p className="sub">Paiement par scan de la carte</p>
      <div className="btns" id="pay" />
    </div>
  );
}

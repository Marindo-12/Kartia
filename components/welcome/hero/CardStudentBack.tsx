/* Back face: same material + typography as the front, drawn in pure CSS.
   Colour follows the selected design automatically (see kartati-card.css, :has()).
   Keep id="lq": your JS fills it with <i class="on"> cells for the QR. */
export default function CardStudentBack() {
  return (
    <div className="face back student-back">
      <div className="sb-art">
        <div className="sb-band" aria-hidden="true" />
        <div className="student-back-qr" id="lq" role="img" aria-label="QR code étudiant" />
        <div className="sb-id" aria-label="Identité de l’étudiant">
          <strong>SARA B.</strong>
          <span>GI 2 · ENSA KHOURIBGA</span>
          <span className="sb-num">ID 0042</span>
        </div>
        <div className="sb-holo" aria-hidden="true" />
        <div className="sb-foot">
          <span>kartia.ensak.ma</span>
          <span>Ed25519 verified</span>
        </div>
        <div className="sb-logo" aria-hidden="true">KARTATI</div>
      </div>
    </div>
  );
}
export default function CardStudentBack() {
  return (
    <div className="face back student-back">
      <div className="student-back-band" />
      <div className="student-back-content">
        <div className="student-back-qr" id="lq" aria-label="QR code étudiant" />
        <div className="student-back-identity">
          <strong>SARA B.</strong>
          <span>GI 2 · ENSA KHOURIBGA</span>
          <span>ID 0042</span>
        </div>
      </div>
      <div className="student-back-footer">
        <span>kartia.ensak.ma</span>
        <span>Ed25519 Verified&nbsp; )))</span>
      </div>
    </div>
  );
}

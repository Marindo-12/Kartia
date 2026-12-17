const waves = [
  [120, 60, 170, 70], [126, 68, 172, 80], [132, 76, 174, 90], [138, 84, 176, 100],
  [144, 92, 178, 110], [150, 100, 180, 120], [156, 108, 182, 130],
];

export default function CardStudentBack() {
  return (
    <div className="face back lb">
      <svg className="wv" viewBox="0 0 300 190" preserveAspectRatio="none" fill="none" stroke="#b79b5a" strokeWidth=".35" opacity=".5" aria-hidden="true">
        {waves.map(([a, b, c, d]) => (
          <path key={a} d={`M0,${a} C80,${b} 150,${c} 300,${d}`} />
        ))}
      </svg>
      <div className="lbi">
        <div className="lt"><b>ENSA</b><span>Khouribga · Carte étudiante</span></div>
        <dl>
          <div><dt>Étudiant</dt><dd>Karim Tazi</dd></div>
          <div><dt>Filière</dt><dd>Génie Informatique</dd></div>
          <div><dt>Année</dt><dd>GI 3 · 2026-2027</dd></div>
        </dl>
        <div className="lq" id="lq" />
        <div className="lbal"><small>Solde de points</small><div className="bbv">1 890 pts</div></div>
      </div>
    </div>
  );
}

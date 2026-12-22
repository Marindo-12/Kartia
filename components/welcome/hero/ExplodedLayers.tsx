/* Les 4 couches cachées DERRIÈRE la vraie carte du hero (la face avant est la 5e couche).
   Invisibles tant que l'histoire n'a pas commencé (voir kartati-story.css). Composant serveur : pas de hooks. */

function qrCells() {
  const cells: [number, number][] = [];
  let seed = 7;
  for (let r = 0; r < 21; r++) {
    for (let c = 0; c < 21; c++) {
      const finder = (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7);
      let on: boolean;
      if (finder) {
        const rr = r > 13 ? r - 14 : r;
        const cc = c > 13 ? c - 14 : c;
        on = rr === 0 || rr === 6 || cc === 0 || cc === 6 || (rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4);
      } else {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        on = ((seed >> 16) & 1) === 0;
      }
      if (on) cells.push([r, c]);
    }
  }
  return cells;
}
const CELLS = qrCells();

function NfcArcs() {
  return (<><path d="M6 5c3 4 3 10 0 14" /><path d="M11 3c4.6 5.4 4.6 12.6 0 18" /><path d="M15 1c6 7 6 15 0 22" /></>);
}

export default function ExplodedLayers() {
  return (
    <>
      <div className="xl" data-k="1" aria-hidden="true">
        <svg className="xl-svg" viewBox="0 0 300 486">
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x={26 + i * 9} y={40 + i * 9} width={248 - i * 18} height={406 - i * 18} rx={16 - i}
              fill="none" stroke="#c7ef45" strokeOpacity={0.8 - i * 0.07} strokeWidth="1.4" />
          ))}
          <g transform="translate(118 203) scale(2.5)" fill="none" stroke="#c7ef45" strokeWidth="2.2" strokeLinecap="round"><NfcArcs /></g>
        </svg>
      </div>

      <div className="xl" data-k="2" aria-hidden="true">
        <svg className="xl-svg" viewBox="0 0 300 486">
          <g fill="none" stroke="#c7ef45" strokeOpacity=".55" strokeWidth="1.3">
            {Array.from({ length: 6 }, (_, i) => (
              <g key={i}>
                <path d={`M105 ${208 + i * 14} H${70 - i * 9} V${150 - i * 20}`} />
                <path d={`M195 ${208 + i * 14} H${230 + i * 9} V${150 - i * 20}`} />
                <path d={`M${112 + i * 15} 288 V${330 + i * 14} H${60 + i * 28} V440`} />
              </g>
            ))}
          </g>
          <rect x="105" y="198" width="90" height="90" rx="10" fill="#0f1a0c" stroke="#c7ef45" strokeWidth="2" />
          <text x="150" y="257" textAnchor="middle" fontSize="34" fontWeight="800" fill="#c7ef45" fontFamily="DM Sans, sans-serif">ID</text>
        </svg>
      </div>

      <div className="xl" data-k="3" aria-hidden="true">
        <svg className="xl-svg" viewBox="0 0 300 486">
          <g transform="translate(60 128) scale(8.5)" fill="#0b0b0b">
            {CELLS.map(([r, c]) => <rect key={`${r}-${c}`} x={c} y={r} width="1.02" height="1.02" />)}
          </g>
          <text x="150" y="445" textAnchor="middle" fontSize="13" letterSpacing="3" fill="#333" fontFamily="DM Sans, sans-serif">KARTIA.ENSAK.MA</text>
        </svg>
      </div>

      <div className="xl" data-k="4" aria-hidden="true">
        <svg className="xl-svg" viewBox="0 0 300 486">
          <text x="150" y="290" textAnchor="middle" fontSize="190" fontStyle="italic" fontWeight="300" fill="#55585c" fillOpacity=".55" fontFamily="Newsreader, Georgia, serif">K</text>
          <text x="150" y="430" textAnchor="middle" fontSize="12" letterSpacing="3" fill="#3d4044" fontFamily="DM Sans, sans-serif">ED25519 · SIGNED</text>
        </svg>
      </div>
    </>
  );
}
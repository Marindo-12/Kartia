export default function CardServiceBack() {
  return (
    <div className="face back pb">
      <div className="bh"><b>ENSA</b><span>Khouribga · Carte Kartia</span></div>
      <div className="bm">
        <div className="nfcb">
          <svg viewBox="0 0 40 40" fill="none" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M10 12a12 12 0 0 1 0 16M17 8a18 18 0 0 1 0 24M24 4a24 24 0 0 1 0 32" />
          </svg>
        </div>
        <small>Approchez la carte du lecteur</small>
        <div className="balp"><small>Solde disponible</small><div className="bbv">1 250 pts</div></div>
      </div>
      <div className="bf">Carte perdue ? Bloquez-la dans l’application.</div>
    </div>
  );
}

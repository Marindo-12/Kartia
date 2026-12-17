import Satin from "./Satin";

export default function DemoSection() {
  return (
    <section id="demo" className="satin-section">
      <div className="wrap satin-layout">
        <div className="satin-copy">
          <span className="satin-kicker rv">KARTIA · UNE CARTE, TOUT LE CAMPUS</span>
          <h2 className="rv">Le campus<br />à portée de <em>main.</em></h2>
          <p className="lead rv">
            Présences, paiements et bons plans : votre carte vous accompagne dans chaque moment de la vie étudiante.
          </p>
          <p className="satin-hint rv"><span aria-hidden="true">↗</span> Touchez et faites glisser l’image pour découvrir son mouvement.</p>
        </div>
        <div className="satin-frame rv">
          <Satin src="/images/section2.jpg" alt="Illustration de la vie étudiante sur le campus" />
          <span className="satin-frame-label" aria-hidden="true">KARTIA — CAMPUS, EN MOUVEMENT</span>
        </div>
      </div>
    </section>
  );
}

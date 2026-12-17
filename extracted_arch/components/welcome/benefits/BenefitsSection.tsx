import { benefits } from "@/data/welcome";

export default function BenefitsSection() {
  return (
    <section id="why" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <h2 className="rv">Pourquoi <em>Kartia</em></h2>
        <div className="cols rv">
          {benefits.map(({ number, title, body }) => (
            <div className="sp" key={number}>
              <span className="n">{number}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

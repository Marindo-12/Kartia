import Satin from "./Satin";

const features = [
  { icon: "✓", label: "Présences", text: "Émargement en un geste" },
  { icon: "◈", label: "Paiements", text: "Cantine, café, photocopies" },
  { icon: "✦", label: "Bons plans", text: "Réductions autour du campus" },
];

export default function DemoSection() {
  return (
    <section
      id="demo"
      className="relative isolate overflow-hidden bg-[#0a0a12] py-24 text-white sm:py-28 lg:py-36"
    >
      {/* Lueurs d'ambiance */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-indigo-600/25 blur-[120px]" />
        <div className="absolute -right-24 bottom-0 h-[28rem] w-[28rem] rounded-full bg-fuchsia-500/20 blur-[140px]" />
      </div>

      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        {/* Texte */}
        <div className="flex flex-col items-start">
          <span className="rv inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-white/70 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-300" />
            Kartia · Une carte, tout le campus
          </span>

          <h2 className="rv mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Le campus
            <br />à portée de{" "}
            <em className="bg-gradient-to-r from-indigo-300 via-violet-300 to-fuchsia-300 bg-clip-text pr-1 font-serif font-normal italic text-transparent">
              main.
            </em>
          </h2>

          <p className="rv mt-6 max-w-md text-base leading-relaxed text-white/65 sm:text-lg">
            Présences, paiements et bons plans : votre carte vous accompagne dans chaque moment de la vie étudiante.
          </p>

          <ul className="rv mt-10 grid w-full max-w-md gap-3">
            {features.map((f) => (
              <li
                key={f.label}
                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 backdrop-blur transition hover:border-white/25 hover:bg-white/[0.08]"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-400/30 to-fuchsia-400/30 text-base text-white">
                  {f.icon}
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold">{f.label}</span>
                  <span className="text-sm text-white/55">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>

          <p className="rv mt-8 flex items-center gap-2 text-sm text-white/50">
            <span aria-hidden="true" className="motion-safe:animate-pulse text-indigo-300">↗</span>
            Touchez et faites glisser l’image pour découvrir son mouvement.
          </p>
        </div>

        {/* Image satin */}
        <div className="rv relative">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] shadow-2xl shadow-indigo-950/60 ring-1 ring-white/15 sm:aspect-[5/4] lg:aspect-[4/5]">
            <Satin src="/images/section2.jpg" alt="Illustration de la vie étudiante sur le campus" />

            {/* Voile bas pour la lisibilité du label (ne bloque pas les gestes) */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-5 left-5 rounded-full border border-white/20 bg-black/30 px-4 py-1.5 text-[10px] font-medium uppercase tracking-[0.22em] text-white/85 backdrop-blur-md"
            >
              Kartia — Campus, en mouvement
            </span>
          </div>

          {/* Cadre décoratif décalé */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-4 -right-4 -z-10 h-full w-full rounded-[2rem] border border-white/10"
          />
        </div>
      </div>
    </section>
  );
}
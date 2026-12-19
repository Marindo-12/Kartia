import Satin from "./Satin";

const features = [
  { icon: "✓", label: "Présences", text: "Émargement en un geste" },
  { icon: "◈", label: "Paiements", text: "Cantine, café, photocopies" },
  { icon: "✦", label: "Bons plans", text: "Réductions autour du campus" },
];

export default function DemoSection() {
  return (
    <section id="demo" className="relative isolate overflow-hidden py-24 text-white sm:py-28 lg:py-36">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        {/* Texte */}
        <div className="flex flex-col items-start">
         

          <h2 className="rv mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Le campus
            <br />à portée de{" "}
            <em className="bg-gradient-to-r from-white to-white/40 bg-clip-text pr-1 font-serif font-normal italic text-transparent">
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
                className="flex items-center gap-4 rounded-2xl border border-white/15 px-4 py-3 transition hover:border-white/50"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/25 text-base">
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
            <span aria-hidden="true" className="motion-safe:animate-pulse">↗</span>
            Touchez et faites glisser l’image pour découvrir son mouvement.
          </p>
        </div>

        {/* Image fondue dans l'écran */}
        <div className="rv relative">
          {/* Halo blanc derrière l'image */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[85%] w-[85%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/25 blur-[110px]"
          />
          <div
            className="aspect-[4/5] w-full mix-blend-screen [mask-image:radial-gradient(ellipse_68%_68%_at_50%_50%,#000_40%,transparent_100%)] sm:aspect-[5/4] lg:aspect-[4/5]"
          >
            <Satin src="/images/section2.jpg" alt="Illustration de la vie étudiante sur le campus" />
          </div>
        </div>
      </div>
    </section>
  );
}
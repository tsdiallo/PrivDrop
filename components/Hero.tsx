import { getCmsContent } from "@/lib/cms";

export default async function Hero() {
  const { hero } = await getCmsContent();
  return (
    <section className="relative flex min-h-[620px] items-center overflow-hidden border-y border-border bg-surface">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_35%,#e4eeeb_0%,#ffffff_45%,#f6f4f0_100%)]"
      />
      <span
        aria-hidden
        className="absolute right-[-2rem] top-1/2 -translate-y-1/2 select-none font-display text-[22rem] font-extrabold leading-none text-accent/10 sm:right-8"
      >
        +
      </span>
      <div className="relative mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
        <p className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-accent">
          {hero.kicker}
        </p>
        <h1 className="max-w-3xl font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-7xl">
          {hero.title1}
          <br />
          <span className="text-accent">{hero.title2}</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-text-muted">{hero.subtitle}</p>
        <div className="mt-10 flex flex-wrap gap-4">
          <a
            href="#best-sellers"
            className="rounded-lg bg-accent px-7 py-3.5 font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Découvrir le catalogue
          </a>
          <a
            href="#categories"
            className="rounded-lg border border-border-strong bg-white px-7 py-3.5 font-semibold text-text transition-colors hover:border-accent hover:text-accent"
          >
            Voir les catégories
          </a>
        </div>
      </div>
    </section>
  );
}

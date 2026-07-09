export default function Hero() {
  return (
    <section className="relative flex min-h-[85vh] items-center overflow-hidden">
      {/* Visuel plein écran : placeholder en dégradé + kanji, à remplacer par la
          vidéo produit (≤ 3 Mo) lors de l'intégration des assets. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,#3b0d15_0%,#111013_55%,#0a0a0a_100%)]"
      />
      <span
        aria-hidden
        className="absolute right-[-4rem] top-1/2 -translate-y-1/2 select-none font-display text-[24rem] leading-none text-blood-600/15 sm:right-8"
      >
        戦
      </span>
      <div className="relative mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
        <p className="mb-4 text-sm uppercase tracking-[0.3em] text-gold-400">
          Drop limité — Édition Écarlate
        </p>
        <h1 className="max-w-3xl font-display text-6xl leading-[0.95] tracking-wide sm:text-8xl">
          Porte la légende.
          <br />
          <span className="text-blood-500">Rejoins le combat.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-bone-300">
          Figurines collector, streetwear et katanas déco inspirés des plus grands
          récits Shonen. Pièces sélectionnées, livraison suivie partout.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <a
            href="#best-sellers"
            className="rounded-full bg-blood-600 px-8 py-3 font-medium transition-transform hover:scale-[1.03] hover:bg-blood-500"
          >
            Découvrir la collection
          </a>
          <a
            href="#club"
            className="rounded-full border border-bone-300/40 px-8 py-3 font-medium text-bone-100 transition-colors hover:border-gold-400 hover:text-gold-400"
          >
            Rejoindre la légende
          </a>
        </div>
      </div>
    </section>
  );
}

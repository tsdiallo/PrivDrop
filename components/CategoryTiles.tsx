import { getCategories } from "@/lib/catalog";

export default async function CategoryTiles() {
  const categories = await getCategories();
  return (
    <section id="categories" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <h2 className="font-display text-4xl tracking-wide sm:text-5xl">Collections</h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {categories.map((cat) => (
          <a
            key={cat.slug}
            href={`/produits?cat=${cat.slug}`}
            className="group relative flex min-h-52 items-end overflow-hidden rounded-2xl border border-ink-700/60 p-6 transition-transform duration-300 hover:-translate-y-1"
            style={{
              background: `linear-gradient(135deg, ${cat.art.from}, ${cat.art.to} 80%)`,
            }}
          >
            <span
              aria-hidden
              className="absolute right-4 top-1/2 -translate-y-1/2 select-none font-display text-9xl text-bone-100/10 transition-transform duration-500 group-hover:scale-110"
            >
              {cat.art.glyph}
            </span>
            <div className="relative">
              <h3 className="font-display text-3xl tracking-wide">{cat.title}</h3>
              <p className="mt-1 text-sm text-bone-300">{cat.tagline}</p>
              <span className="mt-3 inline-block text-sm text-gold-400 transition-transform duration-300 group-hover:translate-x-1">
                Explorer →
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

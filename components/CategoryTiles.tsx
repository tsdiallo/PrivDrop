import { getCategories } from "@/lib/catalog";

export default async function CategoryTiles() {
  const categories = await getCategories();
  return (
    <section id="categories" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Nos catégories</h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {categories.map((cat) => (
          <a
            key={cat.slug}
            href={`/produits?cat=${cat.slug}`}
            className="group relative flex min-h-52 items-end overflow-hidden rounded-xl border border-border p-6 transition-all duration-300 hover:-translate-y-1 hover:border-border-strong hover:shadow-sm"
            style={{
              background: "linear-gradient(135deg, #ffffff, #e4eeeb 120%)",
            }}
          >
            <span
              aria-hidden
              className="absolute right-6 top-1/2 -translate-y-1/2 select-none font-display text-9xl font-extrabold text-accent/10 transition-transform duration-500 group-hover:scale-110"
            >
              +
            </span>
            <div className="relative">
              <h3 className="font-display text-2xl font-bold tracking-tight">{cat.title}</h3>
              <p className="mt-1 text-sm text-text-muted">{cat.tagline}</p>
              <span className="mt-3 inline-block text-sm font-semibold text-accent transition-transform duration-300 group-hover:translate-x-1">
                Explorer →
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

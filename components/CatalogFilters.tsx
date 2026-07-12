"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Category, SortKey } from "@/lib/products";

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "pertinence", label: "Pertinence" },
  { value: "prix-asc", label: "Prix croissant" },
  { value: "prix-desc", label: "Prix décroissant" },
  { value: "note", label: "Meilleures notes" },
  { value: "nouveaute", label: "Nouveautés" },
];

function buildHref(params: { q?: string; cat?: string; tri?: string }): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.cat) search.set("cat", params.cat);
  if (params.tri && params.tri !== "pertinence") search.set("tri", params.tri);
  const qs = search.toString();
  return qs ? `/produits?${qs}` : "/produits";
}

export default function CatalogFilters({
  q,
  cat,
  tri,
  count,
  categories,
}: {
  q?: string;
  cat?: string;
  tri: SortKey;
  count: number;
  categories: Category[];
}) {
  const router = useRouter();

  return (
    <div className="mt-8 space-y-4">
      <form action="/produits" className="flex gap-2 sm:hidden">
        {cat && <input type="hidden" name="cat" value={cat} />}
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Rechercher…"
          className="w-full rounded-full border border-ink-700 bg-ink-900 px-5 py-2.5 text-sm outline-none focus:border-gold-500"
        />
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={buildHref({ q, tri })}
          className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
            !cat
              ? "border-gold-500/60 bg-gold-500/10 text-gold-400"
              : "border-ink-700 text-bone-300 hover:border-ink-700/30 hover:text-bone-100"
          }`}
        >
          Tout
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={buildHref({ q, cat: c.slug, tri })}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              cat === c.slug
                ? "border-gold-500/60 bg-gold-500/10 text-gold-400"
                : "border-ink-700 text-bone-300 hover:border-ink-700/30 hover:text-bone-100"
            }`}
          >
            {c.title}
          </Link>
        ))}

        <span className="ml-auto flex items-center gap-3 text-sm text-bone-300">
          {count} résultat{count > 1 ? "s" : ""}
          <select
            value={tri}
            onChange={(e) => router.push(buildHref({ q, cat, tri: e.target.value }))}
            aria-label="Trier par"
            className="rounded-full border border-ink-700 bg-ink-900 px-3 py-1.5 text-sm outline-none focus:border-gold-500"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </span>
      </div>

      {q && (
        <p className="text-sm text-bone-300">
          Recherche : « <span className="text-bone-100">{q}</span> » —{" "}
          <Link href={buildHref({ cat, tri })} className="text-gold-400 hover:underline">
            effacer
          </Link>
        </p>
      )}
    </div>
  );
}

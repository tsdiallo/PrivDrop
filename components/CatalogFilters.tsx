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
    <div className="mt-10 space-y-5">
      <form action="/produits" className="flex gap-2 sm:hidden">
        {cat && <input type="hidden" name="cat" value={cat} />}
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Rechercher dans le catalogue…"
          className="w-full rounded-lg border border-border bg-white px-4 py-3 text-sm outline-none transition-colors placeholder:text-text-soft focus:border-accent"
        />
      </form>

      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-5">
        <Link
          href={buildHref({ q, tri })}
          className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
            !cat
              ? "border-accent bg-accent-soft text-accent"
              : "border-border bg-white text-text-muted hover:border-border-strong hover:text-text"
          }`}
        >
          Tout
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={buildHref({ q, cat: c.slug, tri })}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              cat === c.slug
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-white text-text-muted hover:border-border-strong hover:text-text"
            }`}
          >
            {c.title}
          </Link>
        ))}

        <span className="ml-auto flex w-full items-center justify-between gap-3 pt-2 text-sm text-text-muted sm:w-auto sm:justify-start sm:pt-0">
          {count} résultat{count > 1 ? "s" : ""}
          <select
            value={tri}
            onChange={(e) => router.push(buildHref({ q, cat, tri: e.target.value }))}
            aria-label="Trier par"
            className="min-h-10 rounded-lg border border-border bg-white px-3 py-2 text-sm font-medium text-text outline-none transition-colors focus:border-accent"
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
        <p className="text-sm text-text-muted">
          Recherche : « <span className="font-medium text-text">{q}</span> » —{" "}
          <Link href={buildHref({ cat, tri })} className="font-medium text-accent hover:underline">
            Effacer
          </Link>
        </p>
      )}
    </div>
  );
}

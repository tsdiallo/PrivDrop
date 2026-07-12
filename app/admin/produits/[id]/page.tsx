"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SourcingSection from "@/components/admin/SourcingSection";

// Éditeur produit : création (/admin/produits/nouveau) et édition.
// Suppression = archivage (le produit reste lié aux commandes passées).

interface VariantForm {
  id?: string;
  title: string;
  sku: string;
  priceEur: string;
  availability: string;
}

interface ImageForm {
  url: string;
  alt: string;
}

interface ProductForm {
  title: string;
  slug: string;
  status: string;
  categorySlug: string;
  priceEur: string;
  compareAtEur: string;
  availability: string;
  isNew: boolean;
  shortDescription: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  artFrom: string;
  artTo: string;
  artGlyph: string;
  images: ImageForm[];
  variants: VariantForm[];
}

const emptyForm: ProductForm = {
  title: "",
  slug: "",
  status: "draft",
  categorySlug: "",
  priceEur: "",
  compareAtEur: "",
  availability: "in_stock",
  isNew: true,
  shortDescription: "",
  description: "",
  seoTitle: "",
  seoDescription: "",
  artFrom: "#3b0d15",
  artTo: "#111013",
  artGlyph: "新",
  images: [],
  variants: [],
};

interface Category {
  slug: string;
  title: string;
}

const inputCls =
  "mt-1 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 text-sm outline-none transition-colors focus:border-gold-500";

export default function AdminProduitEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "nouveau";
  const router = useRouter();

  const [form, setForm] = useState<ProductForm | null>(isNew ? emptyForm : null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const listRes = await fetch("/api/admin/products");
      if (listRes.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const { categories: cats } = (await listRes.json()) as { categories: Category[] };
      setCategories(cats);

      if (!isNew) {
        const res = await fetch(`/api/admin/products/${id}`);
        if (!res.ok) {
          setError("Produit introuvable");
          return;
        }
        const { product } = (await res.json()) as {
          product: {
            title: string;
            slug: string;
            status: string;
            categorySlug: string;
            priceEur: number;
            compareAtEur: number | null;
            availability: string;
            isNew: boolean;
            shortDescription: string;
            description: string;
            seoTitle: string | null;
            seoDescription: string | null;
            art: { from: string; to: string; glyph: string };
            images: { url: string; alt: string }[];
            variants: {
              id: string;
              title: string;
              sku: string | null;
              priceEur: number | null;
              availability: string;
            }[];
          };
        };
        setForm({
          title: product.title,
          slug: product.slug,
          status: product.status,
          categorySlug: product.categorySlug,
          priceEur: String(product.priceEur),
          compareAtEur: product.compareAtEur !== null ? String(product.compareAtEur) : "",
          availability: product.availability,
          isNew: product.isNew,
          shortDescription: product.shortDescription,
          description: product.description,
          seoTitle: product.seoTitle ?? "",
          seoDescription: product.seoDescription ?? "",
          artFrom: product.art.from,
          artTo: product.art.to,
          artGlyph: product.art.glyph,
          images: product.images,
          variants: product.variants.map((v) => ({
            id: v.id,
            title: v.title,
            sku: v.sku ?? "",
            priceEur: v.priceEur !== null ? String(v.priceEur) : "",
            availability: v.availability,
          })),
        });
      }
    })().catch(() => setError("Chargement impossible"));
  }, [id, isNew, router]);

  function set<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    setForm((f) => (f ? { ...f, [key]: value } : f));
  }

  async function save() {
    if (!form) return;
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const payload = {
        title: form.title,
        slug: form.slug,
        status: form.status,
        categorySlug: form.categorySlug,
        priceEur: Number(form.priceEur),
        compareAtEur: form.compareAtEur ? Number(form.compareAtEur) : null,
        availability: form.availability,
        isNew: form.isNew,
        shortDescription: form.shortDescription,
        description: form.description,
        seoTitle: form.seoTitle || null,
        seoDescription: form.seoDescription || null,
        art: { from: form.artFrom, to: form.artTo, glyph: form.artGlyph },
        images: form.images.filter((i) => i.url.trim()),
        variants: form.variants
          .filter((v) => v.title.trim())
          .map((v) => ({
            ...(v.id ? { id: v.id } : {}),
            title: v.title,
            sku: v.sku || null,
            priceEur: v.priceEur ? Number(v.priceEur) : null,
            availability: v.availability,
          })),
      };
      const res = await fetch(isNew ? "/api/admin/products" : `/api/admin/products/${id}`, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string; product?: { id: string } };
      if (!res.ok || !data.product) {
        setError(data.error ?? "Enregistrement impossible");
        return;
      }
      if (isNew) {
        router.replace(`/admin/produits/${data.product.id}`);
      }
      setMessage("Enregistré ✓");
    } catch {
      setError("Connexion impossible, réessaie.");
    } finally {
      setBusy(false);
    }
  }

  async function archive() {
    if (!window.confirm("Archiver ce produit ? Il disparaîtra de la boutique.")) return;
    setBusy(true);
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) router.push("/admin/produits");
    else setError("Archivage impossible");
  }

  if (error && !form) {
    return (
      <div>
        <p className="text-blood-400">{error}</p>
        <Link href="/admin/produits" className="mt-4 inline-block text-gold-400 hover:underline">
          ← Retour aux produits
        </Link>
      </div>
    );
  }
  if (!form) return <p className="text-bone-300">Chargement…</p>;

  return (
    <div className="max-w-3xl pb-24">
      <Link href="/admin/produits" className="text-sm text-bone-300 hover:text-bone-100">
        ← Produits
      </Link>
      <h1 className="mt-2 font-display text-4xl tracking-wide">
        {isNew ? "Nouveau produit" : form.title || "Produit"}
      </h1>

      <section className="mt-8 space-y-4 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
        <h2 className="font-display text-2xl tracking-wide">Informations</h2>
        <label className="block text-sm">
          <span className="text-bone-300">Titre</span>
          <input
            type="text"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className={inputCls}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-bone-300">Slug (vide = généré du titre)</span>
            <input
              type="text"
              value={form.slug}
              onChange={(e) => set("slug", e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Catégorie</span>
            <select
              value={form.categorySlug}
              onChange={(e) => set("categorySlug", e.target.value)}
              className={inputCls}
            >
              <option value="">— Choisir —</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Statut</span>
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className={inputCls}
            >
              <option value="draft">Brouillon</option>
              <option value="published">Publié</option>
              <option value="archived">Archivé</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Disponibilité</span>
            <select
              value={form.availability}
              onChange={(e) => set("availability", e.target.value)}
              className={inputCls}
            >
              <option value="in_stock">En stock</option>
              <option value="low">Stock faible</option>
              <option value="soldout">Épuisé</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Prix de vente (€)</span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.priceEur}
              onChange={(e) => set("priceEur", e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Prix barré (€, optionnel)</span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.compareAtEur}
              onChange={(e) => set("compareAtEur", e.target.value)}
              className={inputCls}
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isNew}
            onChange={(e) => set("isNew", e.target.checked)}
            className="accent-[#c8102e]"
          />
          Badge « New »
        </label>
      </section>

      <section className="mt-6 space-y-4 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
        <h2 className="font-display text-2xl tracking-wide">Contenu</h2>
        <label className="block text-sm">
          <span className="text-bone-300">Description courte (listes, cartes)</span>
          <input
            type="text"
            maxLength={300}
            value={form.shortDescription}
            onChange={(e) => set("shortDescription", e.target.value)}
            className={inputCls}
          />
        </label>
        <label className="block text-sm">
          <span className="text-bone-300">Description longue</span>
          <textarea
            rows={5}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className={inputCls}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-bone-300">SEO — titre (70 car. max)</span>
            <input
              type="text"
              maxLength={70}
              value={form.seoTitle}
              onChange={(e) => set("seoTitle", e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">SEO — description (180 car. max)</span>
            <input
              type="text"
              maxLength={180}
              value={form.seoDescription}
              onChange={(e) => set("seoDescription", e.target.value)}
              className={inputCls}
            />
          </label>
        </div>
      </section>

      <section className="mt-6 space-y-4 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
        <h2 className="font-display text-2xl tracking-wide">Visuel</h2>
        <div className="flex items-center gap-4">
          <div
            className="flex size-24 shrink-0 items-center justify-center rounded-xl border border-ink-700/60"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${form.artFrom}, ${form.artTo} 75%)`,
            }}
          >
            <span aria-hidden className="font-display text-4xl text-bone-100/80">
              {form.artGlyph}
            </span>
          </div>
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              <span className="text-bone-300">Dégradé — début</span>
              <input
                type="text"
                value={form.artFrom}
                onChange={(e) => set("artFrom", e.target.value)}
                className={`${inputCls} font-mono`}
              />
            </label>
            <label className="block text-sm">
              <span className="text-bone-300">Dégradé — fin</span>
              <input
                type="text"
                value={form.artTo}
                onChange={(e) => set("artTo", e.target.value)}
                className={`${inputCls} font-mono`}
              />
            </label>
            <label className="block text-sm">
              <span className="text-bone-300">Glyphe</span>
              <input
                type="text"
                maxLength={4}
                value={form.artGlyph}
                onChange={(e) => set("artGlyph", e.target.value)}
                className={inputCls}
              />
            </label>
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-bone-300">Photos (URLs)</span>
            <button
              type="button"
              onClick={() => set("images", [...form.images, { url: "", alt: "" }])}
              className="text-sm text-gold-400 hover:underline"
            >
              + Ajouter une image
            </button>
          </div>
          {form.images.map((img, i) => (
            <div key={i} className="mt-2 flex gap-2">
              <input
                type="url"
                placeholder="https://…"
                value={img.url}
                onChange={(e) =>
                  set(
                    "images",
                    form.images.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)),
                  )
                }
                className={`${inputCls} mt-0 flex-1`}
              />
              <input
                type="text"
                placeholder="Texte alternatif"
                value={img.alt}
                onChange={(e) =>
                  set(
                    "images",
                    form.images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)),
                  )
                }
                className={`${inputCls} mt-0 w-48`}
              />
              <button
                type="button"
                aria-label="Retirer l'image"
                onClick={() => set("images", form.images.filter((_, j) => j !== i))}
                className="shrink-0 rounded-full border border-ink-700 px-3 text-bone-300 hover:border-blood-500 hover:text-blood-400"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 space-y-4 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl tracking-wide">Variantes</h2>
          <button
            type="button"
            onClick={() =>
              set("variants", [
                ...form.variants,
                { title: "", sku: "", priceEur: "", availability: "in_stock" },
              ])
            }
            className="text-sm text-gold-400 hover:underline"
          >
            + Ajouter une variante
          </button>
        </div>
        {form.variants.length === 0 && (
          <p className="text-sm text-bone-300">
            Aucune variante : le produit se vend tel quel. Ajoute des variantes pour les
            tailles, couleurs, formats…
          </p>
        )}
        {form.variants.map((v, i) => (
          <div key={v.id ?? `new-${i}`} className="grid gap-2 sm:grid-cols-[1fr_8rem_8rem_9rem_2.5rem]">
            <input
              type="text"
              placeholder="Nom (ex. M, Rouge…)"
              value={v.title}
              onChange={(e) =>
                set(
                  "variants",
                  form.variants.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)),
                )
              }
              className={`${inputCls} mt-0`}
            />
            <input
              type="text"
              placeholder="SKU"
              value={v.sku}
              onChange={(e) =>
                set(
                  "variants",
                  form.variants.map((x, j) => (j === i ? { ...x, sku: e.target.value } : x)),
                )
              }
              className={`${inputCls} mt-0 font-mono`}
            />
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Prix (€)"
              title="Vide = prix du produit"
              value={v.priceEur}
              onChange={(e) =>
                set(
                  "variants",
                  form.variants.map((x, j) => (j === i ? { ...x, priceEur: e.target.value } : x)),
                )
              }
              className={`${inputCls} mt-0`}
            />
            <select
              value={v.availability}
              onChange={(e) =>
                set(
                  "variants",
                  form.variants.map((x, j) =>
                    j === i ? { ...x, availability: e.target.value } : x,
                  ),
                )
              }
              className={`${inputCls} mt-0`}
            >
              <option value="in_stock">En stock</option>
              <option value="low">Stock faible</option>
              <option value="soldout">Épuisé</option>
            </select>
            <button
              type="button"
              aria-label="Retirer la variante"
              onClick={() => set("variants", form.variants.filter((_, j) => j !== i))}
              className="rounded-full border border-ink-700 text-bone-300 hover:border-blood-500 hover:text-blood-400"
            >
              ✕
            </button>
          </div>
        ))}
      </section>

      {!isNew && (
        <SourcingSection
          productId={id}
          priceEur={Number(form.priceEur) || 0}
          variants={form.variants.map((v) => ({ id: v.id, title: v.title }))}
        />
      )}

      <div className="sticky bottom-4 mt-8 flex items-center gap-4 rounded-2xl border border-ink-700/60 bg-ink-900/95 p-4 backdrop-blur">
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="rounded-full bg-blood-600 px-8 py-2.5 font-medium transition-colors hover:bg-blood-500 disabled:cursor-wait disabled:bg-ink-700 disabled:text-bone-300"
        >
          {busy ? "Enregistrement…" : "Enregistrer"}
        </button>
        {!isNew && form.slug && (
          <Link
            href={`/produits/${form.slug}`}
            target="_blank"
            className="text-sm text-bone-300 hover:text-bone-100"
          >
            Voir sur la boutique ↗
          </Link>
        )}
        {!isNew && (
          <button
            type="button"
            onClick={() => void archive()}
            disabled={busy}
            className="ml-auto text-sm text-bone-300 transition-colors hover:text-blood-400"
          >
            Archiver
          </button>
        )}
        {message && <span className="text-sm text-gold-400">{message}</span>}
        {error && <span className="text-sm text-blood-400">{error}</span>}
      </div>
    </div>
  );
}

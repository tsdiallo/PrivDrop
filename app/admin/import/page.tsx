"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Assistant d'import : colle l'URL fournisseur, saisis les coûts, le prix
// de vente est suggéré par la règle de markup. Crée le produit (brouillon
// par défaut) + son lien de sourcing en une opération.

interface Supplier {
  id: string;
  name: string;
  active: boolean;
}

interface Category {
  slug: string;
  title: string;
}

const inputCls =
  "mt-1 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 text-sm outline-none transition-colors focus:border-gold-500";

function detectType(url: string): string | null {
  try {
    const host = new URL(url).hostname;
    if (host.includes("aliexpress")) return "AliExpress";
    if (host.includes("alibaba")) return "Alibaba";
    if (host.includes("cjdropshipping")) return "CJdropshipping";
    if (host.includes("zendrop")) return "Zendrop";
    return null;
  } catch {
    return null;
  }
}

export default function AdminImportPage() {
  const router = useRouter();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [markup, setMarkup] = useState(2.5);
  const [form, setForm] = useState({
    url: "",
    supplierId: "",
    title: "",
    categorySlug: "",
    costEur: "",
    shippingCostEur: "",
    leadTimeDays: "",
    supplierSku: "",
    priceEur: "",
    description: "",
    variants: "",
    publish: false,
  });
  const [priceTouched, setPriceTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; title: string } | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [fetching, setFetching] = useState(false);
  const [fetchStatus, setFetchStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function prefillFromApi() {
    setFetching(true);
    setFetchStatus(null);
    try {
      const res = await fetch("/api/admin/import/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: form.url }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        source?: string;
        reason?: string;
        prefill?: {
          title: string;
          description: string;
          costEur: number | null;
          supplierSku: string;
          images: string[];
          variants: string[];
          note: string;
        };
      };
      if (!data.ok || !data.prefill) {
        setFetchStatus({ ok: false, text: `${data.source ?? ""} : ${data.reason ?? "échec"}` });
        return;
      }
      const p = data.prefill;
      setForm((f) => ({
        ...f,
        title: p.title || f.title,
        description: p.description || f.description,
        costEur: p.costEur !== null ? String(p.costEur) : f.costEur,
        supplierSku: p.supplierSku || f.supplierSku,
        variants: p.variants.join(", ") || f.variants,
      }));
      setImages(p.images);
      setFetchStatus({
        ok: true,
        text: `Pré-rempli depuis ${data.source} — ${p.images.length} image(s) récupérée(s). ${p.note}`,
      });
    } catch {
      setFetchStatus({ ok: false, text: "Connexion au connecteur impossible" });
    } finally {
      setFetching(false);
    }
  }

  useEffect(() => {
    (async () => {
      const [sRes, pRes] = await Promise.all([
        fetch("/api/admin/suppliers"),
        fetch("/api/admin/products"),
      ]);
      if (sRes.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const sData = (await sRes.json()) as {
        suppliers: Supplier[];
        pricing: { markup: number };
      };
      setSuppliers(sData.suppliers.filter((s) => s.active));
      setMarkup(sData.pricing.markup);
      setCategories(((await pRes.json()) as { categories: Category[] }).categories);
    })().catch(() => setError("Chargement impossible"));
  }, [router]);

  const totalCost = (Number(form.costEur) || 0) + (Number(form.shippingCostEur) || 0);
  const suggested = totalCost > 0 ? Math.max(Math.ceil(totalCost * markup) - 0.1, 0.9) : null;
  const price = priceTouched ? Number(form.priceEur) || 0 : (suggested ?? 0);
  const margin = price > 0 && totalCost > 0 ? Math.round(((price - totalCost) / price) * 100) : null;
  const sourceType = detectType(form.url);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: form.url,
          supplierId: form.supplierId,
          title: form.title,
          categorySlug: form.categorySlug,
          costEur: Number(form.costEur),
          shippingCostEur: Number(form.shippingCostEur) || 0,
          leadTimeDays: form.leadTimeDays ? Number(form.leadTimeDays) : null,
          supplierSku: form.supplierSku,
          priceEur: price,
          description: form.description,
          variants: form.variants
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean),
          images: images.map((url) => ({ url, alt: form.title })),
          publish: form.publish,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        product?: { id: string; title: string };
      };
      if (!res.ok || !data.product) {
        setError(data.error ?? "Import impossible");
        return;
      }
      setCreated({ id: data.product.id, title: form.title });
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl tracking-wide">Produit importé ⚔️</h1>
        <p className="mt-3 text-bone-300">
          « {created.title} » est créé {form.publish ? "et publié" : "en brouillon"} avec son
          lien de sourcing.
        </p>
        <div className="mt-6 flex gap-4">
          <Link
            href={`/admin/produits/${created.id}`}
            className="rounded-full bg-blood-600 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-blood-500"
          >
            Ouvrir la fiche produit
          </Link>
          <button
            type="button"
            onClick={() => {
              setCreated(null);
              setForm((f) => ({
                ...f,
                url: "",
                title: "",
                costEur: "",
                shippingCostEur: "",
                supplierSku: "",
                priceEur: "",
                description: "",
                variants: "",
              }));
              setPriceTouched(false);
              setImages([]);
              setFetchStatus(null);
            }}
            className="rounded-full border border-gold-500/50 px-6 py-2.5 text-sm text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
          >
            Importer un autre produit
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-4xl tracking-wide">Import produit</h1>
      <p className="mt-2 text-sm text-bone-300">
        Colle l&apos;URL du produit chez ton fournisseur — avec tes clés{" "}
        <Link href="/admin/integrations" className="text-gold-400 hover:underline">
          CJdropshipping
        </Link>{" "}
        (e-mail + API key), « Pré-remplir via l&apos;API » récupère titre, coût, images et
        variantes. Le prix de vente est suggéré par ta règle de markup (×{markup}) et le
        produit est créé en brouillon avec son sourcing. À savoir : DSers et Importify sont
        des apps Shopify sans API publique — leur équivalent ici est ce connecteur CJ, et
        l&apos;API officielle AliExpress (app développeur approuvée requise) pour la suite.
      </p>

      {suppliers.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-gold-500/30 bg-ink-900 p-5 text-sm">
          Commence par créer un fournisseur dans{" "}
          <Link href="/admin/fournisseurs" className="text-gold-400 hover:underline">
            Fournisseurs
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4">
          <label className="block text-sm">
            <span className="text-bone-300">URL du produit fournisseur</span>
            <div className="flex gap-2">
              <input
                type="url"
                required
                placeholder="https://cjdropshipping.com/product/…-p-000000.html"
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                className={`${inputCls} flex-1 font-mono text-xs`}
              />
              <button
                type="button"
                disabled={!form.url || fetching}
                onClick={() => void prefillFromApi()}
                className="mt-1 shrink-0 rounded-xl border border-gold-500/50 px-4 text-sm text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950 disabled:cursor-not-allowed disabled:border-ink-700 disabled:text-bone-300/50"
              >
                {fetching ? "Récupération…" : "Pré-remplir via l'API"}
              </button>
            </div>
            {sourceType && (
              <span className="mt-1 inline-block rounded-full bg-gold-500/15 px-2.5 py-0.5 text-xs text-gold-400">
                Source détectée : {sourceType}
              </span>
            )}
            {fetchStatus && (
              <p
                className={`mt-2 rounded-xl border px-3 py-2 text-xs ${
                  fetchStatus.ok
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                    : "border-gold-500/40 bg-gold-500/10 text-gold-400"
                }`}
              >
                {fetchStatus.text}
              </p>
            )}
            {images.length > 0 && (
              <p className="mt-1 text-xs text-bone-300">
                {images.length} image(s) fournisseur seront attachées au produit.
              </p>
            )}
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="text-bone-300">Fournisseur</span>
              <select
                required
                value={form.supplierId}
                onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))}
                className={inputCls}
              >
                <option value="">— Choisir —</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-bone-300">Catégorie locale</span>
              <select
                required
                value={form.categorySlug}
                onChange={(e) => setForm((f) => ({ ...f, categorySlug: e.target.value }))}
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
          </div>

          <label className="block text-sm">
            <span className="text-bone-300">Titre boutique (réécris, pas de copier-coller fournisseur)</span>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className={inputCls}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-4">
            <label className="block text-sm">
              <span className="text-bone-300">Coût produit (€)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.costEur}
                onChange={(e) => setForm((f) => ({ ...f, costEur: e.target.value }))}
                className={inputCls}
              />
            </label>
            <label className="block text-sm">
              <span className="text-bone-300">Coût livraison (€)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.shippingCostEur}
                onChange={(e) => setForm((f) => ({ ...f, shippingCostEur: e.target.value }))}
                className={inputCls}
              />
            </label>
            <label className="block text-sm">
              <span className="text-bone-300">Délai (jours)</span>
              <input
                type="number"
                min="0"
                value={form.leadTimeDays}
                onChange={(e) => setForm((f) => ({ ...f, leadTimeDays: e.target.value }))}
                className={inputCls}
              />
            </label>
            <label className="block text-sm">
              <span className="text-bone-300">SKU fournisseur</span>
              <input
                type="text"
                value={form.supplierSku}
                onChange={(e) => setForm((f) => ({ ...f, supplierSku: e.target.value }))}
                className={`${inputCls} font-mono`}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-gold-500/30 bg-ink-900 p-4">
            <label className="block text-sm">
              <span className="text-bone-300">Prix de vente (€)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={priceTouched ? form.priceEur : (suggested ?? "")}
                onChange={(e) => {
                  setPriceTouched(true);
                  setForm((f) => ({ ...f, priceEur: e.target.value }));
                }}
                className={`${inputCls} w-36`}
              />
            </label>
            <p className="text-sm text-bone-300">
              {suggested !== null && <>Suggéré : {suggested.toFixed(2)} € (coût ×{markup})</>}
              {margin !== null && (
                <span
                  className={`ml-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    margin < 30
                      ? "bg-blood-600/15 text-blood-400"
                      : "bg-emerald-500/15 text-emerald-400"
                  }`}
                >
                  Marge {margin} %
                </span>
              )}
            </p>
          </div>

          <label className="block text-sm">
            <span className="text-bone-300">Description e-commerce (réécrite proprement)</span>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className={inputCls}
            />
          </label>

          <label className="block text-sm">
            <span className="text-bone-300">Variantes (séparées par des virgules : S, M, L…)</span>
            <input
              type="text"
              value={form.variants}
              onChange={(e) => setForm((f) => ({ ...f, variants: e.target.value }))}
              className={inputCls}
            />
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.publish}
              onChange={(e) => setForm((f) => ({ ...f, publish: e.target.checked }))}
              className="accent-[#c8102e]"
            />
            Publier immédiatement (sinon brouillon)
          </label>

          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-blood-600 px-8 py-3 font-medium transition-colors hover:bg-blood-500 disabled:cursor-wait disabled:bg-ink-700 disabled:text-bone-300"
          >
            {busy ? "Import…" : "Importer le produit"}
          </button>
          {error && <p className="text-sm text-blood-400">{error}</p>}
        </form>
      )}

      {suppliers.length > 0 && (
        <AutoImportSection
          suppliers={suppliers}
          categories={categories}
          defaultSupplierId={form.supplierId}
          defaultCategorySlug={form.categorySlug}
        />
      )}
    </div>
  );
}

// --- Import automatique en lot -------------------------------------------

interface AutoResult {
  url: string;
  ok: boolean;
  detail: string;
  productId?: string;
}

function AutoImportSection({
  suppliers,
  categories,
  defaultSupplierId,
  defaultCategorySlug,
}: {
  suppliers: Supplier[];
  categories: Category[];
  defaultSupplierId: string;
  defaultCategorySlug: string;
}) {
  const [urls, setUrls] = useState("");
  const [supplierId, setSupplierId] = useState(defaultSupplierId);
  const [categorySlug, setCategorySlug] = useState(defaultCategorySlug);
  const [publish, setPublish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<AutoResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResults(null);
    try {
      const res = await fetch("/api/admin/import/auto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          urls: urls
            .split("\n")
            .map((u) => u.trim())
            .filter(Boolean),
          supplierId,
          categorySlug,
          publish,
        }),
      });
      const data = (await res.json()) as { error?: string; results?: AutoResult[] };
      if (!res.ok || !data.results) {
        setError(data.error ?? "Import automatique impossible");
        return;
      }
      setResults(data.results);
    } catch {
      setError("Connexion impossible, réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-12 rounded-2xl border border-gold-500/30 bg-ink-900 p-5">
      <h2 className="font-display text-2xl tracking-wide">Import automatique (lot)</h2>
      <p className="mt-1 text-sm text-bone-300">
        Une URL CJdropshipping par ligne (20 max) : chaque produit est créé tout seul —
        titre, coût, images et variantes récupérés via l&apos;API, prix de vente = coût ×
        markup. En brouillon par défaut pour relecture avant publication.
      </p>
      <form onSubmit={run} className="mt-4 space-y-3">
        <textarea
          required
          rows={4}
          value={urls}
          onChange={(e) => setUrls(e.target.value)}
          placeholder={"https://cjdropshipping.com/product/…-p-111.html\nhttps://cjdropshipping.com/product/…-p-222.html"}
          className={`${inputCls} mt-0 font-mono text-xs`}
        />
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm">
            <span className="text-bone-300">Fournisseur</span>
            <select
              required
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className={inputCls}
            >
              <option value="">— Choisir —</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Catégorie</span>
            <select
              required
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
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
          <label className="flex items-center gap-2 pb-2.5 text-sm">
            <input
              type="checkbox"
              checked={publish}
              onChange={(e) => setPublish(e.target.checked)}
              className="accent-[#c8102e]"
            />
            Publier directement
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-blood-600 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-blood-500 disabled:cursor-wait disabled:bg-ink-700 disabled:text-bone-300"
          >
            {busy ? "Import en cours…" : "Lancer l'import automatique"}
          </button>
        </div>
      </form>
      {error && <p className="mt-3 text-sm text-blood-400">{error}</p>}
      {results && (
        <ul className="mt-4 space-y-2 text-sm">
          {results.map((r) => (
            <li
              key={r.url}
              className={`rounded-xl border px-3 py-2 ${
                r.ok
                  ? "border-emerald-500/40 bg-emerald-500/10"
                  : "border-blood-600/40 bg-blood-600/10"
              }`}
            >
              <span className="font-mono text-xs text-bone-300">{r.url}</span>
              <br />
              {r.ok && r.productId ? (
                <>
                  ✓ {r.detail} —{" "}
                  <Link
                    href={`/admin/produits/${r.productId}`}
                    className="text-gold-400 hover:underline"
                  >
                    ouvrir la fiche
                  </Link>
                </>
              ) : (
                <>✗ {r.detail}</>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

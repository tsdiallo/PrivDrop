"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// Sourcing fournisseur d'un produit : liens (URL source, SKU, coûts, délai,
// MOQ, mapping variantes) avec marge calculée en direct.

interface SupplierOption {
  id: string;
  name: string;
  active: boolean;
}

interface LinkData {
  id: string;
  supplierId: string;
  supplierName: string;
  url: string;
  supplierSku: string;
  costEur: number;
  shippingCostEur: number;
  leadTimeDays: number | null;
  moq: number;
  variantMapping: Record<string, string>;
  notes: string;
  isPrimary: boolean;
}

interface VariantRef {
  id?: string;
  title: string;
}

const emptyForm = {
  supplierId: "",
  url: "",
  supplierSku: "",
  costEur: "",
  shippingCostEur: "",
  leadTimeDays: "",
  moq: "1",
  notes: "",
  isPrimary: true,
  variantMapping: {} as Record<string, string>,
};

const inputCls =
  "mt-1 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 text-sm outline-none transition-colors focus:border-gold-500";

export default function SourcingSection({
  productId,
  priceEur,
  variants,
}: {
  productId: string;
  priceEur: number;
  variants: VariantRef[];
}) {
  const [links, setLinks] = useState<LinkData[] | null>(null);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const [linksRes, suppliersRes] = await Promise.all([
        fetch(`/api/admin/products/${productId}/sourcing`),
        fetch("/api/admin/suppliers"),
      ]);
      if (linksRes.ok) {
        setLinks(((await linksRes.json()) as { links: LinkData[] }).links);
      }
      if (suppliersRes.ok) {
        const data = (await suppliersRes.json()) as { suppliers: SupplierOption[] };
        setSuppliers(data.suppliers.filter((s) => s.active));
      }
    })().catch(() => setLinks([]));
  }, [productId]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${productId}/sourcing`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId: form.supplierId,
          url: form.url,
          supplierSku: form.supplierSku,
          costEur: Number(form.costEur),
          shippingCostEur: Number(form.shippingCostEur) || 0,
          leadTimeDays: form.leadTimeDays ? Number(form.leadTimeDays) : null,
          moq: Number(form.moq) || 1,
          variantMapping: form.variantMapping,
          notes: form.notes,
          isPrimary: form.isPrimary,
        }),
      });
      const data = (await res.json()) as { error?: string; links?: LinkData[] };
      if (!res.ok || !data.links) {
        setError(data.error ?? "Enregistrement impossible");
        return;
      }
      setLinks(data.links);
      setForm(emptyForm);
      setShowForm(false);
    } finally {
      setBusy(false);
    }
  }

  async function removeLink(linkId: string) {
    if (!window.confirm("Supprimer ce lien de sourcing ?")) return;
    const res = await fetch(`/api/admin/products/${productId}/sourcing?linkId=${linkId}`, {
      method: "DELETE",
    });
    if (res.ok) setLinks(((await res.json()) as { links: LinkData[] }).links);
  }

  function edit(link: LinkData) {
    setForm({
      supplierId: link.supplierId,
      url: link.url,
      supplierSku: link.supplierSku,
      costEur: String(link.costEur),
      shippingCostEur: String(link.shippingCostEur),
      leadTimeDays: link.leadTimeDays !== null ? String(link.leadTimeDays) : "",
      moq: String(link.moq),
      notes: link.notes,
      isPrimary: link.isPrimary,
      variantMapping: link.variantMapping,
    });
    setShowForm(true);
  }

  const marginOf = (cost: number) =>
    priceEur > 0 ? Math.round(((priceEur - cost) / priceEur) * 100) : null;

  return (
    <section className="mt-6 space-y-4 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl tracking-wide">Sourcing fournisseur</h2>
        <button
          type="button"
          onClick={() => {
            setForm(emptyForm);
            setShowForm((v) => !v);
          }}
          className="text-sm text-gold-400 hover:underline"
        >
          {showForm ? "Annuler" : "+ Lier un fournisseur"}
        </button>
      </div>

      {links === null ? (
        <p className="text-sm text-bone-300">Chargement…</p>
      ) : links.length === 0 && !showForm ? (
        <p className="text-sm text-bone-300">
          Aucun sourcing : la marge de ce produit est inconnue. Lie-le à un fournisseur (
          <Link href="/admin/fournisseurs" className="text-gold-400 hover:underline">
            gérer les fournisseurs
          </Link>
          ).
        </p>
      ) : (
        links.map((link) => {
          const total = link.costEur + link.shippingCostEur;
          const margin = marginOf(total);
          return (
            <div key={link.id} className="rounded-xl border border-ink-700/60 bg-ink-950 p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{link.supplierName}</span>
                {link.isPrimary && (
                  <span className="rounded-full bg-gold-500/15 px-2.5 py-0.5 text-xs font-semibold text-gold-400">
                    Principal
                  </span>
                )}
                {margin !== null && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      margin < 30
                        ? "bg-blood-600/15 text-blood-400"
                        : "bg-emerald-500/15 text-emerald-400"
                    }`}
                  >
                    Marge {margin} %
                  </span>
                )}
                <span className="ml-auto text-bone-300">
                  {total.toFixed(2)} € ({link.costEur.toFixed(2)} + {link.shippingCostEur.toFixed(2)} port)
                </span>
              </div>
              <p className="mt-1.5 text-xs text-bone-300">
                {link.supplierSku && <>SKU {link.supplierSku} · </>}
                {link.leadTimeDays !== null && <>~{link.leadTimeDays} j · </>}
                MOQ {link.moq} ·{" "}
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gold-400 hover:underline"
                >
                  page fournisseur ↗
                </a>
              </p>
              {Object.keys(link.variantMapping).length > 0 && (
                <p className="mt-1 text-xs text-bone-300/70">
                  Mapping variantes :{" "}
                  {variants
                    .filter((v) => v.id && link.variantMapping[v.id])
                    .map((v) => `${v.title} → ${link.variantMapping[v.id!]}`)
                    .join(" · ")}
                </p>
              )}
              {link.notes && <p className="mt-1 text-xs text-bone-300/70">{link.notes}</p>}
              <div className="mt-2 flex gap-4 text-xs">
                <button type="button" onClick={() => edit(link)} className="text-gold-400 hover:underline">
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={() => void removeLink(link.id)}
                  className="text-bone-300 hover:text-blood-400"
                >
                  Supprimer
                </button>
              </div>
            </div>
          );
        })
      )}

      {showForm && (
        <form onSubmit={save} className="space-y-3 rounded-xl border border-gold-500/30 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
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
              <span className="text-bone-300">URL produit fournisseur</span>
              <input
                type="url"
                required
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                className={`${inputCls} font-mono text-xs`}
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-5">
            <label className="block text-sm">
              <span className="text-bone-300">Coût (€)</span>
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
              <span className="text-bone-300">Port (€)</span>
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
              <span className="text-bone-300">Délai (j)</span>
              <input
                type="number"
                min="0"
                value={form.leadTimeDays}
                onChange={(e) => setForm((f) => ({ ...f, leadTimeDays: e.target.value }))}
                className={inputCls}
              />
            </label>
            <label className="block text-sm">
              <span className="text-bone-300">MOQ</span>
              <input
                type="number"
                min="1"
                value={form.moq}
                onChange={(e) => setForm((f) => ({ ...f, moq: e.target.value }))}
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

          {variants.filter((v) => v.id).length > 0 && (
            <div>
              <span className="text-sm text-bone-300">
                Mapping variantes (référence fournisseur par variante)
              </span>
              <div className="mt-1 grid gap-2 sm:grid-cols-2">
                {variants
                  .filter((v) => v.id)
                  .map((v) => (
                    <label key={v.id} className="flex items-center gap-2 text-sm">
                      <span className="w-24 shrink-0 text-bone-300">{v.title}</span>
                      <input
                        type="text"
                        placeholder="Réf. fournisseur"
                        value={form.variantMapping[v.id!] ?? ""}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            variantMapping: { ...f.variantMapping, [v.id!]: e.target.value },
                          }))
                        }
                        className={`${inputCls} mt-0 font-mono text-xs`}
                      />
                    </label>
                  ))}
              </div>
            </div>
          )}

          <label className="block text-sm">
            <span className="text-bone-300">Notes internes</span>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isPrimary}
              onChange={(e) => setForm((f) => ({ ...f, isPrimary: e.target.checked }))}
              className="accent-[#c8102e]"
            />
            Fournisseur principal (utilisé pour la marge)
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-blood-600 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-blood-500 disabled:bg-ink-700 disabled:text-bone-300"
          >
            Enregistrer le sourcing
          </button>
          {error && <p className="text-sm text-blood-400">{error}</p>}
        </form>
      )}
    </section>
  );
}

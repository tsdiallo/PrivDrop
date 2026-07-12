"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Fournisseurs : fiches (type, délais, fiabilité, notes, statut) et règles
// de marge globales (markup par défaut, seuil d'alerte).

interface Supplier {
  id: string;
  name: string;
  type: string;
  website: string;
  contact: string;
  leadTimeDays: number | null;
  reliability: number;
  active: boolean;
  notes: string;
  linkCount: number;
}

interface Pricing {
  markup: number;
  minMarginPct: number;
}

const typeLabel: Record<string, string> = {
  aliexpress: "AliExpress",
  alibaba: "Alibaba",
  cj: "CJdropshipping",
  zendrop: "Zendrop",
  autre: "Autre",
};

const emptyForm = {
  id: "",
  name: "",
  type: "aliexpress",
  website: "",
  contact: "",
  leadTimeDays: "",
  reliability: "3",
  active: true,
  notes: "",
};

const inputCls =
  "mt-1 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 text-sm outline-none transition-colors focus:border-gold-500";

export default function AdminFournisseursPage() {
  const router = useRouter();
  const [suppliers, setSuppliers] = useState<Supplier[] | null>(null);
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/suppliers")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const data = (await res.json()) as { suppliers: Supplier[]; pricing: Pricing };
        setSuppliers(data.suppliers);
        setPricing(data.pricing);
      })
      .catch(() => setError("Chargement impossible"));
  }, [router]);

  async function saveSupplier(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = {
        ...(form.id ? { id: form.id } : {}),
        name: form.name,
        type: form.type,
        website: form.website,
        contact: form.contact,
        leadTimeDays: form.leadTimeDays ? Number(form.leadTimeDays) : null,
        reliability: Number(form.reliability),
        active: form.active,
        notes: form.notes,
      };
      const res = await fetch("/api/admin/suppliers", {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string; suppliers?: Supplier[] };
      if (!res.ok || !data.suppliers) {
        setError(data.error ?? "Enregistrement impossible");
        return;
      }
      setSuppliers(data.suppliers);
      setForm(emptyForm);
      setShowForm(false);
    } finally {
      setBusy(false);
    }
  }

  async function syncNow() {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/sync", { method: "POST" });
      const data = (await res.json()) as {
        error?: string;
        report?: { scanned: number; updated: number; skipped: { reason: string }[] };
      };
      if (!res.ok || !data.report) {
        setError(data.error ?? "Synchronisation impossible");
        return;
      }
      const r = data.report;
      setMessage(
        `Sync : ${r.scanned} lien(s), ${r.updated} coût(s) mis à jour, ${r.skipped.length} ignoré(s)${
          r.skipped[0] ? ` — ${r.skipped[0].reason}` : ""
        }`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function savePricing(e: React.FormEvent) {
    e.preventDefault();
    if (!pricing) return;
    setBusy(true);
    setMessage(null);
    setError(null);
    const res = await fetch("/api/admin/suppliers", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pricing }),
    });
    setBusy(false);
    if (res.ok) setMessage("Règles enregistrées ✓");
    else setError(((await res.json()) as { error?: string }).error ?? "Erreur");
  }

  if (!suppliers) return <p className="text-bone-300">{error ?? "Chargement…"}</p>;

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl tracking-wide">Fournisseurs</h1>
        <button
          type="button"
          onClick={() => {
            setForm(emptyForm);
            setShowForm((v) => !v);
          }}
          className="rounded-full bg-blood-600 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-blood-500"
        >
          {showForm ? "Annuler" : "+ Nouveau fournisseur"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void syncNow()}
          title="Rafraîchit les coûts depuis les API fournisseurs (CJ). Automatisable via /api/cron/sync-suppliers + CRON_SECRET."
          className="rounded-full border border-gold-500/50 px-6 py-2.5 text-sm text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950 disabled:cursor-wait disabled:border-ink-700 disabled:text-bone-300"
        >
          {busy ? "Sync…" : "⟳ Synchroniser les coûts"}
        </button>
      </div>

      {pricing && (
        <form
          onSubmit={savePricing}
          className="mt-6 flex flex-wrap items-end gap-4 rounded-2xl border border-gold-500/30 bg-ink-900 p-5"
        >
          <div>
            <p className="font-medium">Règles de marge globales</p>
            <p className="mt-1 text-xs text-bone-300">
              Markup appliqué au coût à l&apos;import · seuil d&apos;alerte de marge
            </p>
          </div>
          <label className="text-sm">
            <span className="text-bone-300">Markup par défaut (×)</span>
            <input
              type="number"
              step="0.1"
              min="1"
              value={pricing.markup}
              onChange={(e) => setPricing({ ...pricing, markup: Number(e.target.value) })}
              className={`${inputCls} w-28`}
            />
          </label>
          <label className="text-sm">
            <span className="text-bone-300">Marge min. (%)</span>
            <input
              type="number"
              min="0"
              max="95"
              value={pricing.minMarginPct}
              onChange={(e) =>
                setPricing({ ...pricing, minMarginPct: Number(e.target.value) })
              }
              className={`${inputCls} w-28`}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-full border border-gold-500/50 px-6 py-2.5 text-sm text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
          >
            Enregistrer
          </button>
          {message && <span className="text-sm text-gold-400">{message}</span>}
        </form>
      )}

      {showForm && (
        <form
          onSubmit={saveSupplier}
          className="mt-6 grid gap-3 rounded-2xl border border-ink-700/60 bg-ink-900 p-5 sm:grid-cols-2"
        >
          <label className="block text-sm">
            <span className="text-bone-300">Nom</span>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Type</span>
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              className={inputCls}
            >
              {Object.entries(typeLabel).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Site / boutique source</span>
            <input
              type="text"
              value={form.website}
              onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Contact (e-mail, WeChat…)</span>
            <input
              type="text"
              value={form.contact}
              onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Délai moyen (jours)</span>
            <input
              type="number"
              min="0"
              value={form.leadTimeDays}
              onChange={(e) => setForm((f) => ({ ...f, leadTimeDays: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Fiabilité (1–5)</span>
            <select
              value={form.reliability}
              onChange={(e) => setForm((f) => ({ ...f, reliability: e.target.value }))}
              className={inputCls}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {"★".repeat(n)}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="text-bone-300">Notes internes</span>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              className="accent-[#c8102e]"
            />
            Fournisseur actif
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-blood-600 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-blood-500 sm:justify-self-start"
          >
            {form.id ? "Mettre à jour" : "Créer le fournisseur"}
          </button>
        </form>
      )}
      {error && <p className="mt-3 text-sm text-blood-400">{error}</p>}

      <div className="mt-6 space-y-3">
        {suppliers.length === 0 && !showForm && (
          <div className="rounded-2xl border border-dashed border-ink-700 p-10 text-center text-sm text-bone-300">
            Aucun fournisseur. Crée ta première fiche pour relier tes produits à leur source.
          </div>
        )}
        {suppliers.map((s) => (
          <article key={s.id} className="rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-medium">{s.name}</p>
              <span className="rounded-full bg-ink-700 px-2.5 py-0.5 text-xs text-bone-300">
                {typeLabel[s.type] ?? s.type}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  s.active
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-ink-700 text-bone-300/60"
                }`}
              >
                {s.active ? "Actif" : "Inactif"}
              </span>
              <span className="text-sm text-gold-400">{"★".repeat(s.reliability)}</span>
              <span className="ml-auto text-sm text-bone-300">
                {s.linkCount} produit{s.linkCount > 1 ? "s" : ""} lié
                {s.linkCount > 1 ? "s" : ""}
              </span>
            </div>
            <p className="mt-2 text-sm text-bone-300">
              {s.leadTimeDays !== null && <>Délai ~{s.leadTimeDays} j · </>}
              {s.website && <>{s.website} · </>}
              {s.contact}
            </p>
            {s.notes && <p className="mt-1 text-sm text-bone-300/70">{s.notes}</p>}
            <button
              type="button"
              onClick={() => {
                setForm({
                  id: s.id,
                  name: s.name,
                  type: s.type,
                  website: s.website,
                  contact: s.contact,
                  leadTimeDays: s.leadTimeDays !== null ? String(s.leadTimeDays) : "",
                  reliability: String(s.reliability),
                  active: s.active,
                  notes: s.notes,
                });
                setShowForm(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="mt-3 text-sm text-gold-400 hover:underline"
            >
              Modifier
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

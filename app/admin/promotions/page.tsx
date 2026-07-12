"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Coupons : remises fixes ou en pourcentage, panier minimum, période de
// validité, limite d'utilisation, activation/désactivation.

interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minSubtotalEur: number;
  startsAt: string | null;
  endsAt: string | null;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
}

const emptyForm = {
  id: "",
  code: "",
  type: "percent" as "percent" | "fixed",
  value: "",
  minSubtotalEur: "",
  startsAt: "",
  endsAt: "",
  maxUses: "",
  active: true,
};

const inputCls =
  "mt-1 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 text-sm outline-none transition-colors focus:border-gold-500";

export default function AdminPromotionsPage() {
  const router = useRouter();
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/coupons")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setCoupons(((await res.json()) as { coupons: Coupon[] }).coupons);
      })
      .catch(() => setCoupons([]));
  }, [router]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(form.id ? { id: form.id } : {}),
          code: form.code,
          type: form.type,
          value: Number(form.value),
          minSubtotalEur: Number(form.minSubtotalEur) || 0,
          startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
          endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
          maxUses: form.maxUses ? Number(form.maxUses) : null,
          active: form.active,
        }),
      });
      const data = (await res.json()) as { error?: string; coupons?: Coupon[] };
      if (!res.ok || !data.coupons) {
        setError(data.error ?? "Enregistrement impossible");
        return;
      }
      setCoupons(data.coupons);
      setForm(emptyForm);
      setShowForm(false);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(coupon: Coupon) {
    const res = await fetch("/api/admin/coupons", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: coupon.id,
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        minSubtotalEur: coupon.minSubtotalEur,
        startsAt: coupon.startsAt,
        endsAt: coupon.endsAt,
        maxUses: coupon.maxUses,
        active: !coupon.active,
      }),
    });
    if (res.ok) setCoupons(((await res.json()) as { coupons: Coupon[] }).coupons);
  }

  if (!coupons) return <p className="text-bone-300">Chargement…</p>;

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl tracking-wide">Promotions</h1>
        <button
          type="button"
          onClick={() => {
            setForm(emptyForm);
            setShowForm((v) => !v);
          }}
          className="rounded-full bg-blood-600 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-blood-500"
        >
          {showForm ? "Annuler" : "+ Nouveau coupon"}
        </button>
      </div>
      <p className="mt-2 text-sm text-bone-300">
        Les codes se saisissent au checkout ; la remise s&apos;applique au sous-total, jamais
        aux frais de port, et se revalide côté serveur au paiement.
      </p>

      {showForm && (
        <form
          onSubmit={save}
          className="mt-6 grid gap-3 rounded-2xl border border-ink-700/60 bg-ink-900 p-5 sm:grid-cols-3"
        >
          <label className="block text-sm">
            <span className="text-bone-300">Code</span>
            <input
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
              placeholder="LEGENDE"
              className={`${inputCls} font-mono uppercase`}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Type</span>
            <select
              value={form.type}
              onChange={(e) =>
                setForm((f) => ({ ...f, type: e.target.value as "percent" | "fixed" }))
              }
              className={inputCls}
            >
              <option value="percent">Pourcentage (%)</option>
              <option value="fixed">Montant fixe (€)</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Valeur</span>
            <input
              type="number"
              required
              step="0.01"
              min="0.01"
              max="90"
              value={form.value}
              onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Panier min. (€)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.minSubtotalEur}
              onChange={(e) => setForm((f) => ({ ...f, minSubtotalEur: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Début (optionnel)</span>
            <input
              type="date"
              value={form.startsAt}
              onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Fin (optionnel)</span>
            <input
              type="date"
              value={form.endsAt}
              onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Utilisations max (optionnel)</span>
            <input
              type="number"
              min="1"
              value={form.maxUses}
              onChange={(e) => setForm((f) => ({ ...f, maxUses: e.target.value }))}
              className={inputCls}
            />
          </label>
          <label className="flex items-center gap-2 self-end pb-2.5 text-sm">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              className="accent-[#c8102e]"
            />
            Actif
          </label>
          <button
            type="submit"
            disabled={busy}
            className="self-end rounded-full bg-blood-600 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-blood-500 disabled:bg-ink-700 disabled:text-bone-300"
          >
            {form.id ? "Mettre à jour" : "Créer le coupon"}
          </button>
        </form>
      )}
      {error && <p className="mt-3 text-sm text-blood-400">{error}</p>}

      <div className="mt-6 space-y-3">
        {coupons.length === 0 && !showForm && (
          <div className="rounded-2xl border border-dashed border-ink-700 p-10 text-center text-sm text-bone-300">
            Aucun coupon. Crée ton premier code (ex. LEGENDE, -10 %).
          </div>
        )}
        {coupons.map((c) => (
          <article
            key={c.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink-700/60 bg-ink-900 p-4 text-sm"
          >
            <span className="font-mono text-base font-semibold">{c.code}</span>
            <span className="rounded-full bg-gold-500/15 px-2.5 py-0.5 text-xs font-semibold text-gold-400">
              {c.type === "percent" ? `-${c.value} %` : `-${c.value.toFixed(2)} €`}
            </span>
            {c.minSubtotalEur > 0 && (
              <span className="text-bone-300">dès {c.minSubtotalEur} €</span>
            )}
            {c.endsAt && (
              <span className="text-bone-300">
                jusqu&apos;au {new Date(c.endsAt).toLocaleDateString("fr-FR")}
              </span>
            )}
            <span className="text-bone-300">
              {c.usedCount}
              {c.maxUses ? `/${c.maxUses}` : ""} utilisé{c.usedCount > 1 ? "s" : ""}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                c.active ? "bg-emerald-500/15 text-emerald-400" : "bg-ink-700 text-bone-300/60"
              }`}
            >
              {c.active ? "Actif" : "Inactif"}
            </span>
            <div className="ml-auto flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setForm({
                    id: c.id,
                    code: c.code,
                    type: c.type,
                    value: String(c.value),
                    minSubtotalEur: c.minSubtotalEur ? String(c.minSubtotalEur) : "",
                    startsAt: c.startsAt ? c.startsAt.slice(0, 10) : "",
                    endsAt: c.endsAt ? c.endsAt.slice(0, 10) : "",
                    maxUses: c.maxUses !== null ? String(c.maxUses) : "",
                    active: c.active,
                  });
                  setShowForm(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="text-gold-400 hover:underline"
              >
                Modifier
              </button>
              <button
                type="button"
                onClick={() => void toggle(c)}
                className="text-bone-300 hover:text-bone-100"
              >
                {c.active ? "Désactiver" : "Activer"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

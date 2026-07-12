"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Paramètres boutique : frais de port, seuil de livraison offerte, délais
// affichés. Appliqués immédiatement au panier et au checkout.

interface Config {
  shippingEur: number;
  freeShippingThresholdEur: number;
  deliveryEstimate: string;
}

const inputCls =
  "mt-1 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 text-sm outline-none transition-colors focus:border-gold-500";

export default function AdminParametresPage() {
  const router = useRouter();
  const [config, setConfig] = useState<Config | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/shop-config")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setConfig(((await res.json()) as { config: Config }).config);
      })
      .catch(() => setError("Chargement impossible"));
  }, [router]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!config) return;
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/shop-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = (await res.json()) as { error?: string; config?: Config };
      if (!res.ok || !data.config) {
        setError(data.error ?? "Enregistrement impossible");
        return;
      }
      setConfig(data.config);
      setMessage("Paramètres enregistrés ✓");
    } finally {
      setBusy(false);
    }
  }

  if (!config) return <p className="text-bone-300">{error ?? "Chargement…"}</p>;

  return (
    <div className="max-w-lg">
      <h1 className="font-display text-4xl tracking-wide">Paramètres boutique</h1>
      <p className="mt-2 text-sm text-bone-300">
        Appliqués immédiatement au panier, au checkout et aux e-mails. Devise : EUR (prix
        TTC) — le multi-devises arrive avec l&apos;internationalisation.
      </p>

      <form onSubmit={save} className="mt-8 space-y-4 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
        <label className="block text-sm">
          <span className="text-bone-300">Frais de port (€)</span>
          <input
            type="number"
            step="0.1"
            min="0"
            required
            value={config.shippingEur}
            onChange={(e) => setConfig({ ...config, shippingEur: Number(e.target.value) })}
            className={inputCls}
          />
        </label>
        <label className="block text-sm">
          <span className="text-bone-300">Livraison offerte à partir de (€)</span>
          <input
            type="number"
            step="1"
            min="0"
            required
            value={config.freeShippingThresholdEur}
            onChange={(e) =>
              setConfig({ ...config, freeShippingThresholdEur: Number(e.target.value) })
            }
            className={inputCls}
          />
        </label>
        <label className="block text-sm">
          <span className="text-bone-300">Délai de livraison affiché</span>
          <input
            type="text"
            required
            value={config.deliveryEstimate}
            onChange={(e) => setConfig({ ...config, deliveryEstimate: e.target.value })}
            className={inputCls}
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-blood-600 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-blood-500 disabled:bg-ink-700 disabled:text-bone-300"
        >
          Enregistrer
        </button>
        {message && <span className="ml-3 text-sm text-gold-400">{message}</span>}
        {error && <span className="ml-3 text-sm text-blood-400">{error}</span>}
      </form>
    </div>
  );
}

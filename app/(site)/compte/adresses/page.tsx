"use client";

import { useState } from "react";
import { useAccount } from "@/lib/use-account";
import type { PublicUser } from "@/lib/users-server";

const emptyForm = { label: "", name: "", address: "", city: "", country: "", phone: "" };

const fields: { key: keyof typeof emptyForm; label: string; span?: boolean }[] = [
  { key: "label", label: "Nom de l'adresse (Maison, Bureau…)" },
  { key: "name", label: "Destinataire" },
  { key: "address", label: "Adresse", span: true },
  { key: "city", label: "Ville" },
  { key: "country", label: "Pays" },
  { key: "phone", label: "Téléphone", span: true },
];

export default function AdressesPage() {
  const { user, loading, setUser } = useAccount();
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function call(input: RequestInfo, init: RequestInit) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(input, init);
      const data = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Une erreur est survenue");
        return false;
      }
      setUser(data.user);
      return true;
    } catch {
      setError("Connexion impossible, réessaie.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addAddress(e: React.FormEvent) {
    e.preventDefault();
    const ok = await call("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (ok) {
      setForm(emptyForm);
      setShowForm(false);
    }
  }

  if (loading) return <p className="text-bone-300">Chargement…</p>;

  const addresses = user?.addresses ?? [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl tracking-wide sm:text-5xl">Adresses</h1>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="rounded-full border border-gold-500/50 px-5 py-2 text-sm text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
        >
          {showForm ? "Annuler" : "+ Nouvelle adresse"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={addAddress}
          className="mt-6 grid gap-3 rounded-2xl border border-ink-700/60 bg-ink-900 p-5 sm:grid-cols-2"
        >
          {fields.map((field) => (
            <label key={field.key} className={`block text-sm ${field.span ? "sm:col-span-2" : ""}`}>
              <span className="text-bone-300">{field.label}</span>
              <input
                type="text"
                required
                value={form[field.key]}
                onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 outline-none transition-colors focus:border-gold-500"
              />
            </label>
          ))}
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-blood-600 px-6 py-2.5 font-medium transition-colors hover:bg-blood-500 disabled:bg-ink-700 disabled:text-bone-300 sm:col-span-2 sm:justify-self-start"
          >
            Enregistrer l&apos;adresse
          </button>
        </form>
      )}
      {error && <p className="mt-3 text-sm text-blood-400">{error}</p>}

      {addresses.length === 0 && !showForm ? (
        <div className="mt-8 rounded-2xl border border-dashed border-ink-700 p-10 text-center">
          <p className="font-medium">Aucune adresse enregistrée</p>
          <p className="mt-2 text-sm text-bone-300">
            Ajoute une adresse pour un passage en caisse éclair.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`rounded-2xl border bg-ink-900 p-5 ${
                addr.isDefault ? "border-gold-500/50" : "border-ink-700/60"
              }`}
            >
              <div className="flex items-center gap-2">
                <p className="font-medium">{addr.label}</p>
                {addr.isDefault && (
                  <span className="rounded-full bg-gold-500/15 px-2 py-0.5 text-[11px] font-semibold text-gold-400">
                    Par défaut
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm">{addr.name}</p>
              <p className="text-sm text-bone-300">
                {addr.address}
                <br />
                {addr.city}, {addr.country}
                <br />
                {addr.phone}
              </p>
              <div className="mt-4 flex gap-4 text-sm">
                {!addr.isDefault && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void call("/api/account/addresses", {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: addr.id, isDefault: true }),
                      })
                    }
                    className="text-gold-400 hover:underline"
                  >
                    Définir par défaut
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void call(`/api/account/addresses?id=${addr.id}`, { method: "DELETE" })
                  }
                  className="text-bone-300 hover:text-blood-400"
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

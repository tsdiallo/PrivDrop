"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Équipe d'administration (réservé au rôle owner) : comptes individuels
// avec rôles owner / manager / support.

interface Admin {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  createdAt: string;
}

const roleLabel: Record<string, string> = {
  owner: "Owner — tout, clés API et équipe",
  manager: "Manager — catalogue, promos, contenu",
  support: "Support — commandes, retours, clients",
};

const emptyForm = { email: "", name: "", password: "", role: "support" };

const inputCls =
  "mt-1 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 text-sm outline-none transition-colors focus:border-gold-500";

export default function AdminEquipePage() {
  const router = useRouter();
  const [admins, setAdmins] = useState<Admin[] | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/admins")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        setAdmins(((await res.json()) as { admins: Admin[] }).admins);
      })
      .catch(() => setAdmins([]));
  }, [router]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string; admins?: Admin[] };
      if (!res.ok || !data.admins) {
        setError(data.error ?? "Création impossible");
        return;
      }
      setAdmins(data.admins);
      setForm(emptyForm);
    } finally {
      setBusy(false);
    }
  }

  async function patch(id: string, body: { role?: string; active?: boolean }) {
    const res = await fetch("/api/admin/admins", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    if (res.ok) setAdmins(((await res.json()) as { admins: Admin[] }).admins);
  }

  if (forbidden) {
    return (
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl tracking-wide">Équipe</h1>
        <p className="mt-4 rounded-2xl border border-blood-600/40 bg-blood-600/10 p-4 text-sm text-blood-400">
          Réservé au rôle owner. Connecte-toi avec le compte propriétaire (ou le mot de passe
          historique) pour gérer l&apos;équipe.
        </p>
      </div>
    );
  }
  if (!admins) return <p className="text-bone-300">Chargement…</p>;

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl tracking-wide">Équipe</h1>
      <p className="mt-2 text-sm text-bone-300">
        Comptes individuels du back office. Le mot de passe historique reste un accès owner de
        secours — définis-le fort dans Intégrations API → Sécurité.
      </p>

      <form
        onSubmit={create}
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
          <span className="text-bone-300">E-mail</span>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            className={inputCls}
          />
        </label>
        <label className="block text-sm">
          <span className="text-bone-300">Mot de passe (8 car. min.)</span>
          <input
            type="password"
            required
            minLength={8}
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            className={inputCls}
          />
        </label>
        <label className="block text-sm">
          <span className="text-bone-300">Rôle</span>
          <select
            value={form.role}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            className={inputCls}
          >
            {Object.entries(roleLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-blood-600 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-blood-500 disabled:bg-ink-700 disabled:text-bone-300 sm:justify-self-start"
        >
          Créer le compte
        </button>
        {error && <p className="self-center text-sm text-blood-400">{error}</p>}
      </form>

      <div className="mt-6 space-y-3">
        {admins.length === 0 && (
          <div className="rounded-2xl border border-dashed border-ink-700 p-8 text-center text-sm text-bone-300">
            Aucun compte individuel — seul l&apos;accès owner historique existe.
          </div>
        )}
        {admins.map((a) => (
          <article
            key={a.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink-700/60 bg-ink-900 p-4 text-sm"
          >
            <div className="min-w-0">
              <p className="font-medium">{a.name}</p>
              <p className="text-xs text-bone-300">{a.email}</p>
            </div>
            <select
              value={a.role}
              onChange={(e) => void patch(a.id, { role: e.target.value })}
              className="rounded-full border border-ink-700 bg-ink-950 px-3 py-1.5 text-xs outline-none focus:border-gold-500"
            >
              <option value="owner">Owner</option>
              <option value="manager">Manager</option>
              <option value="support">Support</option>
            </select>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                a.active ? "bg-emerald-500/15 text-emerald-400" : "bg-ink-700 text-bone-300/60"
              }`}
            >
              {a.active ? "Actif" : "Désactivé"}
            </span>
            <button
              type="button"
              onClick={() => void patch(a.id, { active: !a.active })}
              className="ml-auto text-xs text-bone-300 hover:text-blood-400"
            >
              {a.active ? "Désactiver" : "Réactiver"}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

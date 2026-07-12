"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAccount } from "@/lib/use-account";
import type { PublicUser } from "@/lib/users-server";

export default function ParametresPage() {
  const router = useRouter();
  const { user, loading, setUser } = useAccount();
  const [name, setName] = useState<string | null>(null);
  const [passwords, setPasswords] = useState({ current: "", next: "" });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(body: Record<string, string>) {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Une erreur est survenue");
        return;
      }
      setUser(data.user);
      setMessage("Enregistré ✓");
      setPasswords({ current: "", next: "" });
    } catch {
      setError("Connexion impossible, réessaie.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/");
  }

  if (loading || !user) return <p className="text-bone-300">Chargement…</p>;

  const field =
    "mt-1 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 outline-none transition-colors focus:border-gold-500";

  return (
    <div className="max-w-lg">
      <h1 className="font-display text-4xl tracking-wide sm:text-5xl">Paramètres</h1>

      <section className="mt-8 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
        <h2 className="font-display text-2xl tracking-wide">Profil</h2>
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save({ name: name ?? user.name });
          }}
        >
          <label className="block text-sm">
            <span className="text-bone-300">Nom complet</span>
            <input
              type="text"
              required
              minLength={2}
              value={name ?? user.name}
              onChange={(e) => setName(e.target.value)}
              className={field}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">E-mail (identifiant de connexion)</span>
            <input type="email" value={user.email} disabled className={`${field} opacity-60`} />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-blood-600 px-6 py-2.5 font-medium transition-colors hover:bg-blood-500 disabled:bg-ink-700 disabled:text-bone-300"
          >
            Enregistrer
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
        <h2 className="font-display text-2xl tracking-wide">Mot de passe</h2>
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save({ currentPassword: passwords.current, newPassword: passwords.next });
          }}
        >
          <label className="block text-sm">
            <span className="text-bone-300">Mot de passe actuel</span>
            <input
              type="password"
              required
              value={passwords.current}
              onChange={(e) => setPasswords((p) => ({ ...p, current: e.target.value }))}
              className={field}
            />
          </label>
          <label className="block text-sm">
            <span className="text-bone-300">Nouveau mot de passe (8 caractères min.)</span>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.next}
              onChange={(e) => setPasswords((p) => ({ ...p, next: e.target.value }))}
              className={field}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-blood-600 px-6 py-2.5 font-medium transition-colors hover:bg-blood-500 disabled:bg-ink-700 disabled:text-bone-300"
          >
            Changer le mot de passe
          </button>
        </form>
      </section>

      {(message || error) && (
        <p className={`mt-4 text-sm ${error ? "text-blood-400" : "text-gold-400"}`}>
          {error ?? message}
        </p>
      )}

      <button
        type="button"
        onClick={() => void logout()}
        className="mt-8 text-sm text-bone-300 transition-colors hover:text-blood-400"
      >
        Se déconnecter
      </button>
    </div>
  );
}

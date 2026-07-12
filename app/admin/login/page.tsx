"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError("Identifiants incorrects");
        return;
      }
      router.push("/admin");
    } catch {
      setError("Connexion impossible, réessaie.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-sm flex-col justify-center">
      <h1 className="font-display text-4xl tracking-wide">Back office</h1>
      <p className="mt-2 text-sm text-bone-300">
        Accès réservé. Mot de passe par défaut : <code className="text-gold-400">privdrop</code>{" "}
        — change-le dans Intégrations API → Sécurité dès la première connexion.
      </p>
      <form onSubmit={login} className="mt-8 space-y-4">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-mail (vide = compte owner historique)"
          className="w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-3 outline-none transition-colors focus:border-gold-500"
        />
        <input
          type="password"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mot de passe"
          className="w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-3 outline-none transition-colors focus:border-gold-500"
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-blood-600 py-3 font-medium transition-colors hover:bg-blood-500 disabled:bg-ink-700 disabled:text-bone-300"
        >
          {submitting ? "Connexion…" : "Entrer"}
        </button>
        {error && <p className="text-center text-sm text-blood-400">{error}</p>}
      </form>
    </div>
  );
}

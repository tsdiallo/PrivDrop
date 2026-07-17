"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function ConnexionForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/compte";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        setError(((await res.json()) as { error?: string }).error ?? "Une erreur est survenue");
        return;
      }
      router.push(next);
    } catch {
      setError("Connexion impossible, vérifiez votre réseau.");
    } finally {
      setSubmitting(false);
    }
  }

  const field =
    "w-full rounded-lg border border-border bg-white px-4 py-3 outline-none transition-colors placeholder:text-text-soft focus:border-accent";

  return (
    <div className="mx-auto max-w-md px-4 py-20 sm:px-6">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        {mode === "login" ? "Connectez-vous" : "Créez votre compte"}
      </h1>
      <p className="mt-3 text-text-muted">
        {mode === "login"
          ? "Accédez au suivi de vos commandes et à vos favoris."
          : "Suivez vos commandes, gérez vos adresses et retrouvez vos favoris."}
      </p>

      <div className="mt-8 flex rounded-lg border border-border bg-white p-1 text-sm">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`flex-1 rounded-md py-2 font-medium transition-colors ${
              mode === m ? "bg-accent text-white" : "text-text-muted hover:text-text"
            }`}
          >
            {m === "login" ? "Connexion" : "Créer un compte"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "register" && (
          <input
            type="text"
            required
            placeholder="Nom complet"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className={field}
          />
        )}
        <input
          type="email"
          required
          placeholder="E-mail"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className={field}
        />
        <input
          type="password"
          required
          minLength={mode === "register" ? 8 : undefined}
          placeholder={mode === "register" ? "Mot de passe (8 caractères min.)" : "Mot de passe"}
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          className={field}
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-accent py-3 font-semibold text-white transition-colors hover:bg-accent-hover disabled:bg-surface-subtle disabled:text-text-soft"
        >
          {submitting ? "Un instant…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
        </button>
        {error && <p className="text-center text-sm text-red-700">{error}</p>}
      </form>
    </div>
  );
}

export default function ConnexionPage() {
  return (
    <Suspense>
      <ConnexionForm />
    </Suspense>
  );
}

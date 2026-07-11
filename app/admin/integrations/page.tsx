"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Page « Intégrations API » : colle ici toutes les clés dont la plateforme a
// besoin (paiements, fournisseurs, marketing, livraison). Les valeurs sont
// stockées côté serveur et ne reviennent jamais en clair au navigateur —
// seul un aperçu masqué est affiché.

interface SettingStatus {
  key: string;
  label: string;
  help: string;
  isPublic?: boolean;
  source: "store" | "env" | null;
  preview: string | null;
}

interface Group {
  id: string;
  title: string;
  description: string;
  settings: SettingStatus[];
}

export default function IntegrationsPage() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [defaultPassword, setDefaultPassword] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/settings");
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = (await res.json()) as { groups: Group[]; defaultPassword: boolean };
      setGroups(data.groups);
      setDefaultPassword(data.defaultPassword);
    })().catch(() => setError("Impossible de charger les réglages."));
  }, [router]);

  async function save() {
    if (Object.keys(drafts).length === 0) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values: drafts }),
      });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!res.ok) {
        setError("Enregistrement impossible, réessaie.");
        return;
      }
      const data = (await res.json()) as { groups: Group[] };
      setGroups(data.groups);
      setDrafts({});
      setMessage("Clés enregistrées ✓");
    } catch {
      setError("Connexion impossible, réessaie.");
    } finally {
      setSaving(false);
    }
  }

  if (!groups) {
    return <p className="text-bone-300">{error ?? "Chargement…"}</p>;
  }

  const dirty = Object.keys(drafts).length > 0;

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl tracking-wide">Intégrations API</h1>
      <p className="mt-2 text-sm text-bone-300">
        Colle ici les clés des services utilisés par la plateforme. Elles sont stockées côté
        serveur (jamais renvoyées en clair) et prennent le dessus sur les variables
        d&apos;environnement. Laisser un champ intact ne change rien ; enregistrer un champ vidé
        supprime la clé.
      </p>

      {defaultPassword && (
        <p className="mt-4 rounded-xl border border-blood-600/50 bg-blood-600/10 px-4 py-3 text-sm text-blood-400">
          ⚠️ Le back office utilise encore le mot de passe par défaut. Définis un mot de passe
          administrateur dans la section « Sécurité » ci-dessous avant toute mise en ligne.
        </p>
      )}

      {groups.map((group) => (
        <section key={group.id} className="mt-10">
          <h2 className="font-display text-2xl tracking-wide">{group.title}</h2>
          <p className="mt-1 text-sm text-bone-300">{group.description}</p>
          <div className="mt-4 space-y-4 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
            {group.settings.map((setting) => (
              <div key={setting.key}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label htmlFor={setting.key} className="text-sm font-medium">
                    {setting.label}
                  </label>
                  {setting.source ? (
                    <span className="text-xs text-bone-300">
                      Configurée{setting.source === "env" ? " (variable d'env.)" : ""} ·{" "}
                      <code className="text-gold-400">{setting.preview}</code>
                    </span>
                  ) : (
                    <span className="text-xs text-bone-300/60">Non configurée</span>
                  )}
                </div>
                <input
                  id={setting.key}
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={drafts[setting.key] ?? ""}
                  onChange={(e) =>
                    setDrafts((prev) => ({ ...prev, [setting.key]: e.target.value }))
                  }
                  placeholder={
                    setting.source ? "Coller une nouvelle valeur pour remplacer" : "Coller la clé"
                  }
                  className="mt-1.5 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 font-mono text-sm outline-none transition-colors placeholder:font-sans focus:border-gold-500"
                />
                <p className="mt-1 text-xs text-bone-300/70">{setting.help}</p>
              </div>
            ))}
          </div>
        </section>
      ))}

      <div className="sticky bottom-4 mt-10 flex items-center gap-4 rounded-2xl border border-ink-700/60 bg-ink-900/95 p-4 backdrop-blur">
        <button
          type="button"
          onClick={() => void save()}
          disabled={!dirty || saving}
          className="rounded-full bg-blood-600 px-8 py-2.5 font-medium transition-colors hover:bg-blood-500 disabled:cursor-not-allowed disabled:bg-ink-700 disabled:text-bone-300"
        >
          {saving ? "Enregistrement…" : "Enregistrer les clés"}
        </button>
        {dirty && !saving && (
          <span className="text-sm text-bone-300">
            {Object.keys(drafts).length} champ(s) modifié(s)
          </span>
        )}
        {message && <span className="text-sm text-gold-400">{message}</span>}
        {error && <span className="text-sm text-blood-400">{error}</span>}
      </div>
    </div>
  );
}

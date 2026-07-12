"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Contenu de la boutique : hero de la home, bandeau défilant, FAQ.
// La home se régénère sous 60 s après enregistrement.

interface Content {
  marquee: string[];
  hero: { kicker: string; title1: string; title2: string; subtitle: string };
  faq: { q: string; a: string }[];
}

const inputCls =
  "mt-1 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-2.5 text-sm outline-none transition-colors focus:border-gold-500";

export default function AdminContenuPage() {
  const router = useRouter();
  const [content, setContent] = useState<Content | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/cms")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setContent(((await res.json()) as { content: Content }).content);
      })
      .catch(() => setError("Chargement impossible"));
  }, [router]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!content) return;
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...content,
          marquee: content.marquee.filter((m) => m.trim()),
          faq: content.faq.filter((f) => f.q.trim() && f.a.trim()),
        }),
      });
      const data = (await res.json()) as { error?: string; content?: Content };
      if (!res.ok || !data.content) {
        setError(data.error ?? "Enregistrement impossible");
        return;
      }
      setContent(data.content);
      setMessage("Contenu enregistré ✓ (home régénérée sous 60 s)");
    } finally {
      setBusy(false);
    }
  }

  if (!content) return <p className="text-bone-300">{error ?? "Chargement…"}</p>;

  return (
    <div className="max-w-3xl pb-24">
      <h1 className="font-display text-4xl tracking-wide">Contenu</h1>

      <form onSubmit={save}>
        <section className="mt-8 space-y-3 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
          <h2 className="font-display text-2xl tracking-wide">Hero (haut de la home)</h2>
          <label className="block text-sm">
            <span className="text-bone-300">Sur-titre</span>
            <input
              type="text"
              value={content.hero.kicker}
              onChange={(e) =>
                setContent({ ...content, hero: { ...content.hero, kicker: e.target.value } })
              }
              className={inputCls}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="text-bone-300">Titre ligne 1</span>
              <input
                type="text"
                required
                value={content.hero.title1}
                onChange={(e) =>
                  setContent({ ...content, hero: { ...content.hero, title1: e.target.value } })
                }
                className={inputCls}
              />
            </label>
            <label className="block text-sm">
              <span className="text-bone-300">Titre ligne 2 (rouge)</span>
              <input
                type="text"
                value={content.hero.title2}
                onChange={(e) =>
                  setContent({ ...content, hero: { ...content.hero, title2: e.target.value } })
                }
                className={inputCls}
              />
            </label>
          </div>
          <label className="block text-sm">
            <span className="text-bone-300">Sous-titre</span>
            <textarea
              rows={2}
              value={content.hero.subtitle}
              onChange={(e) =>
                setContent({ ...content, hero: { ...content.hero, subtitle: e.target.value } })
              }
              className={inputCls}
            />
          </label>
        </section>

        <section className="mt-6 space-y-3 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
          <h2 className="font-display text-2xl tracking-wide">Bandeau défilant</h2>
          <p className="text-xs text-bone-300">
            Un message par ligne (avis, promos, réassurance) — ils défilent en boucle.
          </p>
          <textarea
            rows={6}
            value={content.marquee.join("\n")}
            onChange={(e) => setContent({ ...content, marquee: e.target.value.split("\n") })}
            className={inputCls}
          />
        </section>

        <section className="mt-6 space-y-3 rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl tracking-wide">FAQ</h2>
            <button
              type="button"
              onClick={() => setContent({ ...content, faq: [...content.faq, { q: "", a: "" }] })}
              className="text-sm text-gold-400 hover:underline"
            >
              + Ajouter une question
            </button>
          </div>
          {content.faq.map((f, i) => (
            <div key={i} className="rounded-xl border border-ink-700/60 p-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Question"
                  value={f.q}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      faq: content.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)),
                    })
                  }
                  className={`${inputCls} mt-0 flex-1`}
                />
                <button
                  type="button"
                  aria-label="Retirer la question"
                  onClick={() =>
                    setContent({ ...content, faq: content.faq.filter((_, j) => j !== i) })
                  }
                  className="shrink-0 rounded-full border border-ink-700 px-3 text-bone-300 hover:border-blood-500 hover:text-blood-400"
                >
                  ✕
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="Réponse"
                value={f.a}
                onChange={(e) =>
                  setContent({
                    ...content,
                    faq: content.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)),
                  })
                }
                className={inputCls}
              />
            </div>
          ))}
        </section>

        <div className="sticky bottom-4 mt-8 flex items-center gap-4 rounded-2xl border border-ink-700/60 bg-ink-900/95 p-4 backdrop-blur">
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-blood-600 px-8 py-2.5 font-medium transition-colors hover:bg-blood-500 disabled:cursor-wait disabled:bg-ink-700 disabled:text-bone-300"
          >
            {busy ? "Enregistrement…" : "Enregistrer le contenu"}
          </button>
          {message && <span className="text-sm text-gold-400">{message}</span>}
          {error && <span className="text-sm text-blood-400">{error}</span>}
        </div>
      </form>
    </div>
  );
}

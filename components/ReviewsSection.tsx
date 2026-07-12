"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Stars from "./Stars";

// Avis clients d'une fiche produit : agrégat, liste, et formulaire pour le
// client connecté (un avis par produit, re-poster remplace l'ancien).

interface Review {
  id: string;
  userId: string;
  userName: string;
  stars: number;
  text: string;
  verified: boolean;
  createdAt: string;
}

export default function ReviewsSection({ productId }: { productId: string }) {
  const pathname = usePathname();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`)
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { reviews: Review[]; myUserId: string | null };
        setReviews(data.reviews);
        setMyUserId(data.myUserId);
      })
      .catch(() => setReviews([]));
  }, [productId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (stars === 0) {
      setError("Choisis une note en étoiles");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, stars, text }),
      });
      const data = (await res.json()) as {
        reviews?: Review[];
        myUserId?: string;
        error?: string;
      };
      if (!res.ok || !data.reviews) {
        setError(data.error ?? "Une erreur est survenue");
        return;
      }
      setReviews(data.reviews);
      setMyUserId(data.myUserId ?? null);
      setText("");
      setStars(0);
      setMessage("Merci pour ton avis ⚔️");
    } catch {
      setError("Connexion impossible, réessaie.");
    } finally {
      setBusy(false);
    }
  }

  const average =
    reviews && reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length
      : null;
  const mine = reviews?.find((r) => r.userId === myUserId);

  return (
    <section id="avis" className="scroll-mt-24 pt-20">
      <div className="flex flex-wrap items-baseline gap-4">
        <h2 className="font-display text-3xl tracking-wide sm:text-4xl">Avis clients</h2>
        {average !== null && (
          <Stars stars={Math.round(average * 10) / 10} count={reviews!.length} />
        )}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div>
          {reviews === null ? (
            <p className="text-bone-300">Chargement…</p>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink-700 p-8 text-center text-sm text-bone-300">
              Aucun avis pour l&apos;instant — sois la première légende à donner le tien.
            </div>
          ) : (
            <ul className="space-y-4">
              {reviews.map((review) => (
                <li
                  key={review.id}
                  className="rounded-2xl border border-ink-700/60 bg-ink-900 p-5"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium">{review.userName}</span>
                    {review.verified && (
                      <span className="rounded-full bg-gold-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-gold-400">
                        Achat vérifié
                      </span>
                    )}
                    {review.userId === myUserId && (
                      <span className="rounded-full bg-ink-700 px-2.5 py-0.5 text-[11px] text-bone-300">
                        Ton avis
                      </span>
                    )}
                    <span className="ml-auto text-xs text-bone-300">
                      {new Date(review.createdAt).toLocaleDateString("fr-FR", {
                        dateStyle: "medium",
                      })}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <Stars stars={review.stars} size="text-xs" />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-bone-300">{review.text}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
          {myUserId === null ? (
            <div className="text-sm">
              <p className="font-medium">Tu as testé ce produit ?</p>
              <p className="mt-1 text-bone-300">
                Connecte-toi pour laisser ton avis et aider la communauté.
              </p>
              <Link
                href={`/compte/connexion?next=${encodeURIComponent(`${pathname}#avis`)}`}
                className="mt-4 inline-block rounded-full border border-gold-500/50 px-6 py-2 text-gold-400 transition-colors hover:bg-gold-500 hover:text-ink-950"
              >
                Se connecter
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="text-sm">
              <p className="font-medium">{mine ? "Modifier ton avis" : "Laisser un avis"}</p>
              <div
                className="mt-3 flex gap-1 text-2xl"
                role="radiogroup"
                aria-label="Note en étoiles"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={stars === n}
                    aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
                    onClick={() => setStars(n)}
                    onMouseEnter={() => setHover(n)}
                    onMouseLeave={() => setHover(0)}
                    className={`transition-colors ${
                      n <= (hover || stars) ? "text-gold-400" : "text-ink-700"
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={mine ? mine.text : "Qualité, délais, ressenti… raconte."}
                className="mt-3 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-3 outline-none transition-colors placeholder:text-bone-300/50 focus:border-gold-500"
              />
              <button
                type="submit"
                disabled={busy}
                className="mt-3 w-full rounded-full bg-blood-600 py-2.5 font-medium transition-colors hover:bg-blood-500 disabled:bg-ink-700 disabled:text-bone-300"
              >
                {busy ? "Envoi…" : "Publier"}
              </button>
              {error && <p className="mt-2 text-center text-blood-400">{error}</p>}
              {message && <p className="mt-2 text-center text-gold-400">{message}</p>}
            </form>
          )}
        </aside>
      </div>
    </section>
  );
}

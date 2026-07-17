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
      setError("Choisissez une note en étoiles");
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
      setMessage("Merci pour votre avis.");
    } catch {
      setError("Connexion impossible, réessayez.");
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
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Avis clients</h2>
        {average !== null && (
          <Stars stars={Math.round(average * 10) / 10} count={reviews!.length} />
        )}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div>
          {reviews === null ? (
            <p className="text-text-muted">Chargement…</p>
          ) : reviews.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-strong bg-white p-8 text-center text-sm text-text-muted">
              Aucun avis pour l&apos;instant. Soyez la première personne à partager votre expérience.
            </div>
          ) : (
            <ul className="space-y-4">
              {reviews.map((review) => (
                <li
                  key={review.id}
                  className="rounded-xl border border-border bg-white p-5"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium">{review.userName}</span>
                    {review.verified && (
                      <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                        Achat vérifié
                      </span>
                    )}
                    {review.userId === myUserId && (
                      <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] text-text-muted">
                        Votre avis
                      </span>
                    )}
                    <span className="ml-auto text-xs text-text-muted">
                      {new Date(review.createdAt).toLocaleDateString("fr-FR", {
                        dateStyle: "medium",
                      })}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <Stars stars={review.stars} size="text-xs" />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-text-muted">{review.text}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="h-fit rounded-xl border border-border bg-white p-5">
          {myUserId === null ? (
            <div className="text-sm">
              <p className="font-medium">Vous avez testé ce produit ?</p>
              <p className="mt-1 text-text-muted">
                Connectez-vous pour laisser votre avis et aider les autres clients.
              </p>
              <Link
                href={`/compte/connexion?next=${encodeURIComponent(`${pathname}#avis`)}`}
                className="mt-4 inline-block rounded-lg border border-accent px-6 py-2 font-medium text-accent transition-colors hover:bg-accent-soft"
              >
                Se connecter
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="text-sm">
              <p className="font-medium">{mine ? "Modifier votre avis" : "Laisser un avis"}</p>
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
                      n <= (hover || stars) ? "text-rating" : "text-border-strong"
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
                placeholder={mine ? mine.text : "Qualité, délais, utilisation… partagez votre expérience."}
                className="mt-3 w-full rounded-lg border border-border bg-white px-4 py-3 outline-none transition-colors placeholder:text-text-soft focus:border-accent"
              />
              <button
                type="submit"
                disabled={busy}
                className="mt-3 w-full rounded-lg bg-accent py-2.5 font-semibold text-white transition-colors hover:bg-accent-hover disabled:bg-surface-subtle disabled:text-text-soft"
              >
                {busy ? "Envoi…" : "Publier"}
              </button>
              {error && <p className="mt-2 text-center text-red-700">{error}</p>}
              {message && <p className="mt-2 text-center text-accent">{message}</p>}
            </form>
          )}
        </aside>
      </div>
    </section>
  );
}

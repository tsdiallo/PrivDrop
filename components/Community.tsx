"use client";

import { useState } from "react";

export default function Community() {
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);

  return (
    <section id="club" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-[linear-gradient(135deg,#ffffff,#e4eeeb)] p-8 text-center sm:p-14">
        <span
          aria-hidden
          className="absolute -right-6 -top-10 select-none font-display text-[10rem] font-extrabold text-accent/10"
        >
          +
        </span>
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Les bons plans <span className="text-accent">PrivDrop</span>
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-text-muted">
          Recevez nos meilleures offres, les nouveautés et -10 % sur votre première
          commande. Peu d&apos;emails, uniquement l&apos;essentiel.
        </p>
        {joined ? (
          <p className="mt-8 font-medium text-accent">
            Merci ! Votre avantage arrive dans votre boîte mail.
          </p>
        ) : (
          <form
            className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              // Brancher ici Klaviyo / l'API newsletter lors de l'intégration.
              if (email.trim()) setJoined(true);
            }}
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="votre@email.com"
              className="w-full rounded-lg border border-border-strong bg-white px-5 py-3 text-sm outline-none transition-colors placeholder:text-text-soft focus:border-accent"
            />
            <button
              type="submit"
              className="rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              Je m&apos;inscris
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

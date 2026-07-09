"use client";

import { useState } from "react";

export default function Community() {
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);

  return (
    <section id="club" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-gold-500/30 bg-[linear-gradient(135deg,#1a181d,#0a0a0a)] p-8 text-center sm:p-14">
        <span
          aria-hidden
          className="absolute -right-6 -top-10 select-none font-display text-[10rem] text-gold-500/10"
        >
          伝
        </span>
        <h2 className="font-display text-4xl tracking-wide sm:text-5xl">
          Le club <span className="text-gold-400">Légende</span>
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-bone-300">
          Accès anticipé aux drops, éditions réservées aux membres et -10 % sur ta
          première commande. Zéro spam, que du légendaire.
        </p>
        {joined ? (
          <p className="mt-8 font-medium text-gold-400">
            Bienvenue dans la légende — surveille ta boîte mail. ⚔️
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
              placeholder="ton@email.com"
              className="w-full rounded-full border border-ink-700 bg-ink-950 px-5 py-3 text-sm outline-none transition-colors placeholder:text-bone-300/50 focus:border-gold-500"
            />
            <button
              type="submit"
              className="rounded-full bg-gold-500 px-6 py-3 text-sm font-semibold text-ink-950 transition-colors hover:bg-gold-400"
            >
              Rejoindre
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

"use client";

// Hook client de session utilisateur : charge /api/auth/me une fois et
// expose l'utilisateur + un setter pour refléter les mutations (adresses,
// favoris, profil) renvoyées par les API du compte.

import { useEffect, useState } from "react";
import type { PublicUser } from "./users-server";

export interface AccountState {
  user: PublicUser | null;
  loading: boolean;
  setUser: (user: PublicUser | null) => void;
}

export function useAccount(): AccountState {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then(async (res) => {
        if (cancelled) return;
        if (res.ok) setUser(((await res.json()) as { user: PublicUser }).user);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { user, loading, setUser };
}

"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAccount } from "@/lib/use-account";
import type { PublicUser } from "@/lib/users-server";

export default function WishlistButton({ productId }: { productId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, setUser } = useAccount();
  const active = user?.wishlist.includes(productId) ?? false;

  async function toggle() {
    if (!user) {
      router.push(`/compte/connexion?next=${encodeURIComponent(pathname)}`);
      return;
    }
    const res = await fetch("/api/account/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    if (res.ok) setUser(((await res.json()) as { user: PublicUser }).user);
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      aria-pressed={active}
      title={active ? "Retirer des favoris" : "Ajouter aux favoris"}
      className={`flex size-12 shrink-0 items-center justify-center rounded-full border text-xl transition-colors ${
        active
          ? "border-blood-500 bg-blood-600/15 text-blood-400"
          : "border-ink-700 text-bone-300 hover:border-blood-500 hover:text-blood-400"
      }`}
    >
      {active ? "♥" : "♡"}
      <span className="sr-only">{active ? "Retirer des favoris" : "Ajouter aux favoris"}</span>
    </button>
  );
}

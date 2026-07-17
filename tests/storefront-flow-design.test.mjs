import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function source(path) {
  return readFile(path, "utf8");
}

test("product detail uses the calm general marketplace presentation", async () => {
  const paths = [
    "app/(site)/produits/[slug]/page.tsx",
    "components/AddToCart.tsx",
    "components/WishlistButton.tsx",
    "components/ReviewsSection.tsx",
  ];
  const combined = (await Promise.all(paths.map(source))).join("\n");

  assert.match(combined, /max-w-7xl/);
  assert.match(combined, /bg-white/);
  assert.doesNotMatch(combined, /label:\s*"(?:New|Sale)"|panoplie|légende|Choisis une option/i);
});

test("checkout and confirmation use professional neutral copy and controls", async () => {
  const [checkout, confirmation] = await Promise.all([
    source("app/(site)/commande/page.tsx"),
    source("app/(site)/commande/confirmation/page.tsx"),
  ]);

  assert.match(checkout, /accent-\[#285f5a\]/);
  assert.match(checkout, /bg-white/);
  assert.doesNotMatch(checkout, /reliques|ton réseau/i);
  assert.match(confirmation, /Merci pour votre commande/);
  assert.doesNotMatch(confirmation, /légende/i);
});

test("customer account presents calm professional French copy", async () => {
  const paths = [
    "app/(site)/compte/layout.tsx",
    "app/(site)/compte/page.tsx",
    "app/(site)/compte/connexion/page.tsx",
    "app/(site)/compte/commandes/page.tsx",
  ];
  const combined = (await Promise.all(paths.map(source))).join("\n");

  assert.match(combined, /bg-white/);
  assert.doesNotMatch(combined, /Ton arsenal|Rejoins-nous|Bon retour/i);
});

test("admin surfaces use the shared light operational theme", async () => {
  const paths = [
    "app/admin/layout.tsx",
    "components/admin/AdminNav.tsx",
    "app/admin/page.tsx",
    "app/admin/produits/page.tsx",
  ];
  const combined = (await Promise.all(paths.map(source))).join("\n");

  assert.match(combined, /bg-surface-subtle/);
  assert.match(combined, /bg-white/);
  assert.doesNotMatch(combined, /bg-blood|text-gold|bg-ink-900/);
});

test("public information copy no longer describes a niche catalogue", async () => {
  const info = await source("app/(site)/infos/[page]/page.tsx");

  assert.doesNotMatch(info, /shonen|manga|katana|figurine/i);
  assert.match(info, /partenaires identifiés/i);
});

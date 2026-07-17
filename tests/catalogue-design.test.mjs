import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function source(path) {
  return readFile(path, "utf8");
}

test("catalogue presents PrivDrop as a general marketplace", async () => {
  const page = await source("app/(site)/produits/page.tsx");

  assert.match(page, /title: "Catalogue — PrivDrop"/);
  assert.match(page, /Tous les produits/);
  assert.match(page, /max-w-7xl/);
  assert.doesNotMatch(page, /shonen|katana|figurine|arsenal|choisis ton camp/i);
});

test("catalogue filters use calm accessible marketplace controls", async () => {
  const filters = await source("components/CatalogFilters.tsx");

  assert.match(filters, /bg-white/);
  assert.match(filters, /focus:border-accent/);
  assert.match(filters, /bg-accent-soft/);
  assert.doesNotMatch(filters, /bg-ink-900|focus:border-gold/);
});

test("ratings keep a distinct restrained amber token", async () => {
  const [css, stars] = await Promise.all([
    source("app/globals.css"),
    source("components/Stars.tsx"),
  ]);

  assert.match(css, /--color-rating:\s*#e79b16/i);
  assert.match(stars, /text-rating/);
});

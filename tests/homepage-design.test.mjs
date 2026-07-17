import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function source(path) {
  return readFile(path, "utf8");
}

test("homepage theme uses the approved calm marketplace palette", async () => {
  const css = await source("app/globals.css");

  assert.match(css, /--color-page:\s*#f6f4f0/i);
  assert.match(css, /--color-accent:\s*#285f5a/i);
  assert.doesNotMatch(css, /#1463ff/i);
});

test("homepage reserves the approved top and in-content advertising slots", async () => {
  const page = await source("app/(site)/page.tsx");

  assert.match(page, /import AdSlot from "@\/components\/AdSlot"/);
  assert.match(page, /<AdSlot placement="top"/);
  assert.match(page, /<AdSlot placement="in-content"/);
});

test("storefront presentation no longer hardcodes the former niche identity", async () => {
  const paths = [
    "app/layout.tsx",
    "app/globals.css",
    "components/Header.tsx",
    "components/Hero.tsx",
    "components/BestSellers.tsx",
    "components/Mission.tsx",
    "components/Community.tsx",
    "components/Footer.tsx",
    "components/CartDrawer.tsx",
  ];
  const combined = (await Promise.all(paths.map(source)))
    .join("\n")
    // Existing destinations are functional catalogue selectors, not displayed copy.
    .replace(/href:\s*"[^"]+"/g, 'href: "[preserved]"');

  assert.doesNotMatch(
    combined,
    /shonen|manga|katana|rōnin|arsenal|légende attend|club légende|[戦道伝]/i,
  );
});

test("root layout uses Plus Jakarta Sans for marketplace headings", async () => {
  const layout = await source("app/layout.tsx");

  assert.match(layout, /Plus_Jakarta_Sans/);
  assert.match(layout, /Marketplace généraliste/);
});

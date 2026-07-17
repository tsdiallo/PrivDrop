import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { assertNeonPreviewEnvironment } from "./neon-preview-guard.mjs";

const previewEnv = {
  PRIVDROP_TEST_TARGET: "neon-preview",
  DATABASE_URL:
    "postgresql://user:password@ep-square-fire-aqcbcc78-pooler.us-east-2.aws.neon.tech/neondb",
  DIRECT_URL:
    "postgresql://user:password@ep-square-fire-aqcbcc78.us-east-2.aws.neon.tech/neondb",
};

test("integration suite validates the approved Neon Preview endpoint", async () => {
  const source = await readFile("tests/database.integration.test.mjs", "utf8");

  assert.match(source, /assertNeonPreviewEnvironment\(process\.env\)/);
});

test("catalogue text search is case-insensitive on PostgreSQL", async () => {
  const source = await readFile("lib/catalog.ts", "utf8");
  const insensitiveFilters = source.match(/mode:\s*["']insensitive["']/g) ?? [];

  assert.equal(insensitiveFilters.length, 3);
});

test("Preview guard accepts only the approved pooled and direct endpoint pair", () => {
  assert.doesNotThrow(() => assertNeonPreviewEnvironment(previewEnv));
});

test("Preview guard rejects the Neon main endpoint even with the Preview marker", () => {
  assert.throws(
    () =>
      assertNeonPreviewEnvironment({
        ...previewEnv,
        DATABASE_URL:
          "postgresql://user:password@ep-divine-fire-aqpj63qy-pooler.us-east-2.aws.neon.tech/neondb",
        DIRECT_URL:
          "postgresql://user:password@ep-divine-fire-aqpj63qy.us-east-2.aws.neon.tech/neondb",
      }),
    /approved Neon Preview endpoint/,
  );
});

test("Preview guard rejects missing or malformed connection URLs", () => {
  assert.throws(
    () => assertNeonPreviewEnvironment({ ...previewEnv, DIRECT_URL: "" }),
    /valid Preview database URLs/,
  );
});

test("Preview guard rejects a lookalike hostname outside Neon", () => {
  assert.throws(
    () =>
      assertNeonPreviewEnvironment({
        ...previewEnv,
        DIRECT_URL:
          "postgresql://user:password@ep-square-fire-aqcbcc78.example/neondb",
      }),
    /approved Neon Preview endpoint/,
  );
});

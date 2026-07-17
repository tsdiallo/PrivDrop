export function assertNeonPreviewEnvironment(env) {
  if (env.PRIVDROP_TEST_TARGET !== "neon-preview") {
    throw new Error(
      "Integration tests require PRIVDROP_TEST_TARGET=neon-preview.",
    );
  }

  let pooled;
  let direct;
  try {
    pooled = new URL(env.DATABASE_URL);
    direct = new URL(env.DIRECT_URL);
  } catch {
    throw new Error("Integration tests require valid Preview database URLs.");
  }

  const pooledEndpoint = "ep-square-fire-aqcbcc78-pooler";
  const directEndpoint = "ep-square-fire-aqcbcc78";
  const isPostgres = (url) =>
    url.protocol === "postgresql:" || url.protocol === "postgres:";
  const matchesEndpoint = (hostname, endpoint) =>
    hostname.startsWith(`${endpoint}.`) && hostname.endsWith(".neon.tech");

  if (
    !isPostgres(pooled) ||
    !isPostgres(direct) ||
    !matchesEndpoint(pooled.hostname, pooledEndpoint) ||
    !matchesEndpoint(direct.hostname, directEndpoint)
  ) {
    throw new Error(
      "Integration tests require the approved Neon Preview endpoint pair.",
    );
  }
}

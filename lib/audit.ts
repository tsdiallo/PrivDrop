// Journal d'activité admin : chaque mutation critique (produit, fournisseur,
// commande, réglages) laisse une trace qui/quoi/avant/après.

import { db } from "./db";

export interface AuditEntry {
  id: string;
  createdAt: string;
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  summary: string;
}

export async function logAudit(input: {
  action: "create" | "update" | "archive" | "status" | "settings" | "import";
  entity: "product" | "supplier" | "link" | "order" | "settings";
  entityId: string;
  summary: string;
  before?: unknown;
  after?: unknown;
}): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        action: input.action,
        entity: input.entity,
        entityId: input.entityId,
        summary: input.summary,
        before: input.before !== undefined ? JSON.stringify(input.before) : null,
        after: input.after !== undefined ? JSON.stringify(input.after) : null,
      },
    });
  } catch (err) {
    // Le journal ne doit jamais faire échouer l'action métier.
    console.error("audit:", err);
  }
}

export async function listAudit(limit = 100): Promise<AuditEntry[]> {
  const rows = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map((r) => ({
    id: r.id,
    createdAt: r.createdAt.toISOString(),
    actor: r.actor,
    action: r.action,
    entity: r.entity,
    entityId: r.entityId,
    summary: r.summary,
  }));
}

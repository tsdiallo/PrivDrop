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
  actor?: string;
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
        actor: input.actor?.trim() || "admin",
        action: input.action,
        entity: input.entity,
        entityId: input.entityId,
        summary: input.summary,
        before: input.before !== undefined ? JSON.stringify(input.before) : null,
        after: input.after !== undefined ? JSON.stringify(input.after) : null,
      },
    });
  } catch (error) {
    console.error("audit:", error);
  }
}

export async function listAudit(limit = 100): Promise<AuditEntry[]> {
  const rows = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    actor: row.actor,
    action: row.action,
    entity: row.entity,
    entityId: row.entityId,
    summary: row.summary,
  }));
}

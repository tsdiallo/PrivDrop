// Synchronisation des coûts fournisseurs. Les connecteurs exposent encore
// des euros côté domaine ; PostgreSQL conserve le coût en centimes.

import { db } from "./db";
import { logAudit } from "./audit";
import { fetchSupplierProduct } from "./connectors";
import { centsToEur, eurToCents } from "./money";

export interface SyncReport {
  scanned: number;
  updated: number;
  unchanged: number;
  skipped: { url: string; reason: string }[];
}

export async function syncSupplierCosts(): Promise<SyncReport> {
  const links = await db.supplierProductLink.findMany({
    where: { supplier: { active: true } },
    include: { product: { select: { title: true } } },
  });

  const report: SyncReport = { scanned: links.length, updated: 0, unchanged: 0, skipped: [] };
  for (const link of links) {
    const result = await fetchSupplierProduct(link.url);
    if (!result.ok) {
      report.skipped.push({ url: link.url, reason: `${result.source} : ${result.reason}` });
      continue;
    }
    const newCostEur = result.prefill.costEur;
    if (newCostEur === null) {
      report.skipped.push({ url: link.url, reason: "Coût absent de la réponse fournisseur" });
      continue;
    }
    const newCostCents = eurToCents(newCostEur);
    if (newCostCents === link.costCents) {
      await db.supplierProductLink.update({
        where: { id: link.id },
        data: { lastSyncedAt: new Date() },
      });
      report.unchanged += 1;
      continue;
    }
    const previousCostEur = centsToEur(link.costCents);
    await db.supplierProductLink.update({
      where: { id: link.id },
      data: { costCents: newCostCents, lastSyncedAt: new Date() },
    });
    await logAudit({
      action: "update",
      entity: "link",
      entityId: link.productId,
      summary: `Sync fournisseur : ${link.product.title} — coût ${previousCostEur} € → ${newCostEur} €`,
      before: { costEur: previousCostEur },
      after: { costEur: newCostEur },
    });
    report.updated += 1;
  }

  await logAudit({
    action: "update",
    entity: "settings",
    entityId: "sync",
    summary: `Synchronisation fournisseurs : ${report.scanned} lien(s), ${report.updated} coût(s) mis à jour, ${report.skipped.length} ignoré(s)`,
    after: {
      updated: report.updated,
      unchanged: report.unchanged,
      skipped: report.skipped.length,
    },
  });
  return report;
}

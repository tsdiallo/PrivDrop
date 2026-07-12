// Synchronisation des coûts fournisseurs : pour chaque lien de sourcing
// dont la source dispose d'un connecteur (CJ aujourd'hui), le coût est
// rafraîchi depuis l'API. La marge affichée dans l'admin se recalcule
// d'elle-même (elle dérive du lien principal) et les alertes suivent.
// Le prix de VENTE n'est jamais modifié automatiquement : une baisse de
// marge se signale, elle ne se répercute pas en silence sur la boutique.

import { db } from "./db";
import { logAudit } from "./audit";
import { fetchSupplierProduct } from "./connectors";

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
    const newCost = result.prefill.costEur;
    if (newCost === null) {
      report.skipped.push({ url: link.url, reason: "Coût absent de la réponse fournisseur" });
      continue;
    }
    if (Math.abs(newCost - link.costEur) < 0.005) {
      await db.supplierProductLink.update({
        where: { id: link.id },
        data: { lastSyncedAt: new Date() },
      });
      report.unchanged += 1;
      continue;
    }
    await db.supplierProductLink.update({
      where: { id: link.id },
      data: { costEur: newCost, lastSyncedAt: new Date() },
    });
    await logAudit({
      action: "update",
      entity: "link",
      entityId: link.productId,
      summary: `Sync fournisseur : ${link.product.title} — coût ${link.costEur} € → ${newCost} €`,
      before: { costEur: link.costEur },
      after: { costEur: newCost },
    });
    report.updated += 1;
  }

  await logAudit({
    action: "update",
    entity: "settings",
    entityId: "sync",
    summary: `Synchronisation fournisseurs : ${report.scanned} lien(s), ${report.updated} coût(s) mis à jour, ${report.skipped.length} ignoré(s)`,
    after: { updated: report.updated, unchanged: report.unchanged, skipped: report.skipped.length },
  });

  return report;
}

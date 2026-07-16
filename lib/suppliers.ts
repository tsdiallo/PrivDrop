// Fournisseurs et liens produit↔fournisseur (sourcing dropshipping).

import { db } from "./db";
import { logAudit } from "./audit";
import { centsToEur, eurToCents } from "./money";

export interface SupplierData {
  id: string;
  name: string;
  type: string;
  website: string;
  contact: string;
  leadTimeDays: number | null;
  reliability: number;
  active: boolean;
  notes: string;
  linkCount: number;
}

export interface SupplierLinkData {
  id: string;
  supplierId: string;
  supplierName: string;
  url: string;
  supplierSku: string;
  costEur: number;
  shippingCostEur: number;
  leadTimeDays: number | null;
  moq: number;
  variantMapping: Record<string, string>;
  notes: string;
  isPrimary: boolean;
}

export type SupplierInput = Omit<SupplierData, "id" | "linkCount">;

export async function listSuppliers(): Promise<SupplierData[]> {
  const rows = await db.supplier.findMany({
    include: { _count: { select: { links: true } } },
    orderBy: { createdAt: "asc" },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    website: row.website,
    contact: row.contact,
    leadTimeDays: row.leadTimeDays,
    reliability: row.reliability,
    active: row.active,
    notes: row.notes,
    linkCount: row._count.links,
  }));
}

export async function createSupplier(input: SupplierInput): Promise<SupplierData> {
  const row = await db.supplier.create({ data: input });
  await logAudit({
    action: "create",
    entity: "supplier",
    entityId: row.id,
    summary: `Fournisseur créé : ${row.name} (${row.type})`,
    after: input,
  });
  return { ...input, id: row.id, linkCount: 0 };
}

export async function updateSupplier(
  id: string,
  input: SupplierInput,
): Promise<SupplierData | undefined> {
  const before = await db.supplier.findUnique({ where: { id } });
  if (!before) return undefined;
  await db.supplier.update({ where: { id }, data: input });
  await logAudit({
    action: "update",
    entity: "supplier",
    entityId: id,
    summary: `Fournisseur modifié : ${input.name}`,
    before,
    after: input,
  });
  const count = await db.supplierProductLink.count({ where: { supplierId: id } });
  return { ...input, id, linkCount: count };
}

function mapLink(row: {
  id: string;
  supplierId: string;
  supplier: { name: string };
  url: string;
  supplierSku: string;
  costCents: number;
  shippingCostCents: number;
  leadTimeDays: number | null;
  moq: number;
  variantMapping: string;
  notes: string;
  isPrimary: boolean;
}): SupplierLinkData {
  let mapping: Record<string, string> = {};
  try {
    mapping = JSON.parse(row.variantMapping) as Record<string, string>;
  } catch {
    mapping = {};
  }
  return {
    id: row.id,
    supplierId: row.supplierId,
    supplierName: row.supplier.name,
    url: row.url,
    supplierSku: row.supplierSku,
    costEur: centsToEur(row.costCents),
    shippingCostEur: centsToEur(row.shippingCostCents),
    leadTimeDays: row.leadTimeDays,
    moq: row.moq,
    variantMapping: mapping,
    notes: row.notes,
    isPrimary: row.isPrimary,
  };
}

export async function listProductLinks(productId: string): Promise<SupplierLinkData[]> {
  const rows = await db.supplierProductLink.findMany({
    where: { productId },
    include: { supplier: true },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
  });
  return rows.map(mapLink);
}

export interface LinkInput {
  supplierId: string;
  url: string;
  supplierSku: string;
  costEur: number;
  shippingCostEur: number;
  leadTimeDays: number | null;
  moq: number;
  variantMapping: Record<string, string>;
  notes: string;
  isPrimary: boolean;
}

export async function upsertProductLink(
  productId: string,
  input: LinkInput,
): Promise<SupplierLinkData[]> {
  const data = {
    url: input.url,
    supplierSku: input.supplierSku,
    costCents: eurToCents(input.costEur),
    shippingCostCents: eurToCents(input.shippingCostEur),
    leadTimeDays: input.leadTimeDays,
    moq: input.moq,
    variantMapping: JSON.stringify(input.variantMapping),
    notes: input.notes,
    isPrimary: input.isPrimary,
  };
  if (input.isPrimary) {
    await db.supplierProductLink.updateMany({
      where: { productId },
      data: { isPrimary: false },
    });
  }
  const before = await db.supplierProductLink.findUnique({
    where: { productId_supplierId: { productId, supplierId: input.supplierId } },
  });
  await db.supplierProductLink.upsert({
    where: { productId_supplierId: { productId, supplierId: input.supplierId } },
    update: data,
    create: { ...data, productId, supplierId: input.supplierId },
  });
  await logAudit({
    action: before ? "update" : "create",
    entity: "link",
    entityId: productId,
    summary: `Sourcing ${before ? "modifié" : "ajouté"} — coût ${input.costEur} € (+ ${input.shippingCostEur} € port)`,
    before: before ?? undefined,
    after: data,
  });
  return listProductLinks(productId);
}

export async function deleteProductLink(
  productId: string,
  linkId: string,
): Promise<SupplierLinkData[] | undefined> {
  const existing = await db.supplierProductLink.findFirst({
    where: { id: linkId, productId },
  });
  if (!existing) return undefined;
  await db.supplierProductLink.delete({ where: { id: linkId } });
  await logAudit({
    action: "update",
    entity: "link",
    entityId: productId,
    summary: "Sourcing supprimé",
    before: existing,
  });
  return listProductLinks(productId);
}

export async function primaryCostByProduct(): Promise<Map<string, number>> {
  const rows = await db.supplierProductLink.findMany({
    where: { isPrimary: true },
    select: { productId: true, costCents: true, shippingCostCents: true },
  });
  return new Map(
    rows.map((row) => [row.productId, centsToEur(row.costCents + row.shippingCostCents)]),
  );
}

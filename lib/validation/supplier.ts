// Schémas de validation des fournisseurs, liens de sourcing et import.

import { z } from "zod";

export const supplierInputSchema = z.object({
  name: z.string().trim().min(2, "Nom du fournisseur requis").max(120),
  type: z.enum(["aliexpress", "alibaba", "cj", "zendrop", "autre"]),
  website: z.string().trim().max(300).default(""),
  contact: z.string().trim().max(300).default(""),
  leadTimeDays: z.number().int().min(0).max(365).nullable(),
  reliability: z.number().int().min(1).max(5),
  active: z.boolean(),
  notes: z.string().trim().max(2000).default(""),
});
export type SupplierInputPayload = z.infer<typeof supplierInputSchema>;

export const linkInputSchema = z.object({
  supplierId: z.string().min(1, "Fournisseur requis"),
  url: z.string().url("URL fournisseur invalide"),
  supplierSku: z.string().trim().max(120).default(""),
  costEur: z.number().min(0, "Coût produit requis"),
  shippingCostEur: z.number().min(0).default(0),
  leadTimeDays: z.number().int().min(0).max(365).nullable(),
  moq: z.number().int().min(1).max(100000).default(1),
  variantMapping: z.record(z.string(), z.string()).default({}),
  notes: z.string().trim().max(2000).default(""),
  isPrimary: z.boolean().default(true),
});
export type LinkInputPayload = z.infer<typeof linkInputSchema>;

export const pricingRulesSchema = z.object({
  markup: z.number().min(1, "Le markup doit être ≥ 1").max(20),
  minMarginPct: z.number().min(0).max(95),
});

export const importInputSchema = z.object({
  url: z.string().url("URL fournisseur invalide"),
  supplierId: z.string().min(1, "Fournisseur requis"),
  title: z.string().trim().min(3, "Titre requis").max(200),
  categorySlug: z.string().min(1, "Catégorie requise"),
  costEur: z.number().min(0.01, "Coût produit requis"),
  shippingCostEur: z.number().min(0).default(0),
  leadTimeDays: z.number().int().min(0).max(365).nullable(),
  supplierSku: z.string().trim().max(120).default(""),
  priceEur: z.number().positive("Prix de vente requis"),
  description: z.string().trim().min(10, "Description trop courte"),
  variants: z.array(z.string().trim().min(1).max(60)).max(50).default([]),
  images: z
    .array(z.object({ url: z.string().url(), alt: z.string().max(200).default("") }))
    .max(12)
    .default([]),
  publish: z.boolean().default(false),
});
export type ImportInputPayload = z.infer<typeof importInputSchema>;

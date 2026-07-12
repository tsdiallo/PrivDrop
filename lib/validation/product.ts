// Schéma de validation du formulaire produit (admin), partagé par l'API.

import { z } from "zod";

export const availabilityEnum = z.enum(["in_stock", "low", "soldout"]);
export const statusEnum = z.enum(["draft", "published", "archived"]);

export const productInputSchema = z.object({
  title: z.string().trim().min(3, "Titre trop court").max(200),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]*$/, "Slug : minuscules, chiffres et tirets uniquement")
    .max(120)
    .default(""),
  status: statusEnum,
  categorySlug: z.string().min(1, "Catégorie requise"),
  priceEur: z.number().positive("Prix de vente requis"),
  compareAtEur: z.number().positive().nullable(),
  availability: availabilityEnum,
  isNew: z.boolean(),
  shortDescription: z.string().trim().max(300).default(""),
  description: z.string().trim().min(10, "Description trop courte"),
  seoTitle: z.string().trim().max(70).nullable(),
  seoDescription: z.string().trim().max(180).nullable(),
  art: z.object({
    from: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur hex attendue"),
    to: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur hex attendue"),
    glyph: z.string().trim().min(1).max(4),
  }),
  images: z
    .array(z.object({ url: z.string().url("URL d'image invalide"), alt: z.string().max(200) }))
    .max(12),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().trim().min(1, "Nom de variante requis").max(60),
        sku: z.string().trim().max(60).nullable(),
        priceEur: z.number().positive().nullable(),
        availability: availabilityEnum,
      }),
    )
    .max(50),
});

export type ProductInput = z.infer<typeof productInputSchema>;

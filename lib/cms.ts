// Contenu éditable de la boutique (marquee, hero, FAQ) — stocké en JSON
// dans Setting, avec le contenu historique en repli. Édité depuis
// Back office → Contenu ; la home est en ISR 60 s.

import { db } from "./db";

export interface CmsContent {
  marquee: string[];
  hero: { kicker: string; title1: string; title2: string; subtitle: string };
  faq: { q: string; a: string }[];
}

export const DEFAULT_CMS: CmsContent = {
  marquee: [
    "★★★★★ « Qualité de figurine irréprochable » — Aïcha, Dakar",
    "Livraison suivie 10–20 j",
    "Paiement Orange Money · MTN MoMo · Wave",
    "-10 % avec le code LEGENDE",
    "★★★★★ « Le hoodie Rōnin est devenu mon uniforme » — Théo, Paris",
    "Retours gratuits 30 jours",
    "Paiement sécurisé CB · Apple Pay · PayPal",
  ],
  hero: {
    kicker: "Drop limité — Édition Écarlate",
    title1: "Porte la légende.",
    title2: "Rejoins le combat.",
    subtitle:
      "Figurines collector, streetwear et katanas déco inspirés des plus grands récits Shonen. Pièces sélectionnées, livraison suivie partout.",
  },
  faq: [
    {
      q: "Quels sont les délais de livraison ?",
      a: "10 à 20 jours ouvrés selon la destination, avec numéro de suivi communiqué dès l'expédition.",
    },
    {
      q: "Quels moyens de paiement acceptez-vous ?",
      a: "Carte bancaire (Visa, Mastercard), Apple Pay, Google Pay, PayPal, et le mobile money en Afrique francophone : Orange Money, MTN MoMo et Wave.",
    },
    {
      q: "Comment suivre ma commande ?",
      a: "Depuis ton espace client → Mes commandes : chaque commande affiche son avancement et son numéro de suivi cliquable.",
    },
    {
      q: "Puis-je retourner un article ?",
      a: "Oui, sous 30 jours après réception, non utilisé et dans son emballage d'origine — la demande se fait depuis le détail de ta commande.",
    },
    {
      q: "Les produits sont-ils officiels ?",
      a: "Nous vendons exclusivement des produits officiels sous licence ou des créations originales inspirées de l'esthétique Shonen — jamais de contrefaçon.",
    },
  ],
};

const KEY = "CMS_CONTENT";

export async function getCmsContent(): Promise<CmsContent> {
  const row = await db.setting.findUnique({ where: { key: KEY } });
  if (!row) return DEFAULT_CMS;
  try {
    const parsed = JSON.parse(row.value) as Partial<CmsContent>;
    return {
      marquee: parsed.marquee?.length ? parsed.marquee : DEFAULT_CMS.marquee,
      hero: { ...DEFAULT_CMS.hero, ...parsed.hero },
      faq: parsed.faq?.length ? parsed.faq : DEFAULT_CMS.faq,
    };
  } catch {
    return DEFAULT_CMS;
  }
}

export async function saveCmsContent(content: CmsContent): Promise<void> {
  await db.setting.upsert({
    where: { key: KEY },
    update: { value: JSON.stringify(content) },
    create: { key: KEY, value: JSON.stringify(content) },
  });
}

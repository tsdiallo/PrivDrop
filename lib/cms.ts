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
    "★★★★★ « Service rapide et produits conformes » — Aïcha, Dakar",
    "Livraison suivie 10–20 j",
    "Paiement Orange Money · MTN MoMo · Wave",
    "-10 % sur votre première commande",
    "★★★★★ « Une commande simple du début à la fin » — Théo, Paris",
    "Retours gratuits 30 jours",
    "Paiement sécurisé CB · Apple Pay · PayPal",
  ],
  hero: {
    kicker: "Des milliers de produits, une seule adresse",
    title1: "Tout ce qu’il vous faut.",
    title2: "Livré simplement.",
    subtitle:
      "High-tech, maison, mode, beauté et loisirs : une sélection claire, des prix accessibles et une livraison suivie partout.",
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
      a: "Depuis votre espace client → Mes commandes : chaque commande affiche son avancement et son numéro de suivi cliquable.",
    },
    {
      q: "Puis-je retourner un article ?",
      a: "Oui, sous 30 jours après réception, non utilisé et dans son emballage d'origine — la demande se fait depuis le détail de ta commande.",
    },
    {
      q: "Comment les produits sont-ils sélectionnés ?",
      a: "Nous privilégions les références utiles, bien présentées et proposées par des partenaires identifiés, avec des informations produit transparentes.",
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

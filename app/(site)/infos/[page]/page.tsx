import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCmsContent } from "@/lib/cms";

// La FAQ est servie par le contenu éditable (Back office → Contenu) ;
// régénération toutes les 60 s.
export const revalidate = 60;

// Pages légales et d'information. Contenu statique en Phase A ; passera
// dans le CMS administrable en Phase D. À faire relire par un conseil
// juridique avant mise en production.

interface PageDef {
  title: string;
  sections: { heading: string; body: string }[];
}

const pages: Record<string, PageDef> = {
  cgv: {
    title: "Conditions générales de vente",
    sections: [
      {
        heading: "1. Objet",
        body: "Les présentes conditions régissent les ventes conclues sur la boutique PrivDrop entre le client et l'éditeur du site. Toute commande implique leur acceptation sans réserve.",
      },
      {
        heading: "2. Prix et paiement",
        body: "Les prix sont affichés en euros, toutes taxes comprises. Le paiement s'effectue en ligne par carte bancaire, portefeuille électronique, PayPal ou mobile money (Orange Money, MTN MoMo, Wave) selon le pays. La commande n'est définitive qu'après confirmation de l'encaissement par le prestataire de paiement.",
      },
      {
        heading: "3. Livraison",
        body: "Les délais indicatifs sont de 10 à 20 jours ouvrés selon la destination. Un numéro de suivi est communiqué dès la prise en charge du colis. Les délais annoncés courent à compter de la confirmation du paiement.",
      },
      {
        heading: "4. Rétractation et retours",
        body: "Conformément à la politique de retour, le client dispose de 30 jours après réception pour retourner un article dans son état d'origine. Voir la page Livraison & retours pour la procédure.",
      },
      {
        heading: "5. Service client",
        body: "Pour toute question ou réclamation, utiliser la page Contact. Une réponse est apportée sous 48 h ouvrées.",
      },
    ],
  },
  "livraison-retours": {
    title: "Livraison & retours",
    sections: [
      {
        heading: "Livraison",
        body: "Expédition sous 24 à 72 h ouvrées après confirmation du paiement. Délais indicatifs : Europe 10–15 jours, Afrique de l'Ouest 10–20 jours selon le transporteur. Livraison offerte dès 80 € d'achat, sinon 6,90 €.",
      },
      {
        heading: "Suivi",
        body: "Chaque commande dispose d'un numéro de suivi consultable depuis l'espace client (Mes commandes) et sur 17TRACK.",
      },
      {
        heading: "Retours sous 30 jours",
        body: "Tu disposes de 30 jours après réception pour changer d'avis. L'article doit être retourné non utilisé, dans son emballage d'origine. Contacte le support depuis ton espace client pour obtenir l'adresse de retour ; le remboursement intervient sous 14 jours après réception du colis.",
      },
    ],
  },
  "mentions-legales": {
    title: "Mentions légales",
    sections: [
      {
        heading: "Éditeur",
        body: "PrivDrop — [Raison sociale, forme juridique, capital, RCS et adresse du siège à compléter avant mise en production].",
      },
      {
        heading: "Hébergement",
        body: "[Nom et coordonnées de l'hébergeur à compléter au déploiement].",
      },
      {
        heading: "Propriété intellectuelle",
        body: "PrivDrop commercialise exclusivement des produits officiels sous licence ou des créations originales « inspirées ». Aucun nom, logo ou visuel de franchise déposée n'est utilisé. Toute reproduction du contenu du site est interdite sans autorisation.",
      },
    ],
  },
  confidentialite: {
    title: "Politique de confidentialité",
    sections: [
      {
        heading: "Données collectées",
        body: "Compte client (nom, e-mail, mot de passe haché), adresses de livraison, historique de commandes et avis. Ces données servent uniquement au traitement des commandes et à la relation client.",
      },
      {
        heading: "Paiements",
        body: "Aucune donnée bancaire n'est stockée par PrivDrop : les paiements sont traités par des prestataires certifiés (Stripe, CinetPay, PayPal).",
      },
      {
        heading: "Tes droits (RGPD)",
        body: "Tu peux accéder, rectifier ou supprimer tes données à tout moment depuis les paramètres de ton compte, ou en contactant le support. Les données sont conservées le temps de la relation commerciale et des obligations légales.",
      },
    ],
  },
  faq: {
    title: "Questions fréquentes",
    sections: [
      {
        heading: "Quels sont les délais de livraison ?",
        body: "10 à 20 jours ouvrés selon la destination, avec numéro de suivi communiqué dès l'expédition. Le détail par région est sur la page Livraison & retours.",
      },
      {
        heading: "Quels moyens de paiement acceptez-vous ?",
        body: "Carte bancaire (Visa, Mastercard), Apple Pay, Google Pay, PayPal, et le mobile money en Afrique francophone : Orange Money, MTN MoMo et Wave.",
      },
      {
        heading: "Comment suivre ma commande ?",
        body: "Depuis ton espace client → Mes commandes : chaque commande affiche son avancement et son numéro de suivi cliquable.",
      },
      {
        heading: "Puis-je retourner un article ?",
        body: "Oui, sous 30 jours après réception, non utilisé et dans son emballage d'origine. La procédure est décrite sur la page Livraison & retours.",
      },
      {
        heading: "Les produits sont-ils officiels ?",
        body: "Nous sélectionnons des références proposées par des partenaires identifiés et présentées avec des informations produit transparentes.",
      },
    ],
  },
};

interface Props {
  params: Promise<{ page: string }>;
}

export function generateStaticParams() {
  return Object.keys(pages).map((page) => ({ page }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  const def = pages[page];
  return def ? { title: `${def.title} — PrivDrop` } : {};
}

export default async function InfoPage({ params }: Props) {
  const { page } = await params;
  let def = pages[page];
  if (page === "faq") {
    const { faq } = await getCmsContent();
    def = {
      title: "Questions fréquentes",
      sections: faq.map((f) => ({ heading: f.q, body: f.a })),
    };
  }
  if (!def) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{def.title}</h1>
      <div className="mt-10 space-y-8">
        {def.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="font-display text-2xl font-bold tracking-tight text-accent">
              {section.heading}
            </h2>
            <p className="mt-2 leading-relaxed text-text-muted">{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

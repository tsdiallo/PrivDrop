// Réglages de la plateforme (clés API des intégrations), stockés en base
// (table Setting). Priorité de lecture : valeur saisie dans le back office
// > variable d'environnement.

import { db } from "./db";

export interface SettingDef {
  key: string;
  label: string;
  help: string;
  /** Identifiant public (affichable en clair) plutôt que secret. */
  isPublic?: boolean;
}

export interface SettingGroup {
  id: string;
  title: string;
  description: string;
  settings: SettingDef[];
}

// Registre de toutes les clés API attendues par la plateforme.
// Pour brancher un nouveau service : ajouter une entrée ici, elle apparaît
// automatiquement dans Back office → Intégrations API.
export const settingGroups: SettingGroup[] = [
  {
    id: "paiements",
    title: "Paiements",
    description:
      "Encaissement CB / wallets (Stripe), mobile money Afrique francophone (CinetPay) et PayPal. Sans clés, le checkout tourne en mode démo.",
    settings: [
      {
        key: "STRIPE_SECRET_KEY",
        label: "Stripe — Clé secrète",
        help: "dashboard.stripe.com → Développeurs → Clés API (sk_live_… ou sk_test_…)",
      },
      {
        key: "STRIPE_PUBLISHABLE_KEY",
        label: "Stripe — Clé publiable",
        help: "Même écran que la clé secrète (pk_live_… ou pk_test_…)",
        isPublic: true,
      },
      {
        key: "STRIPE_WEBHOOK_SECRET",
        label: "Stripe — Secret du webhook",
        help: "dashboard.stripe.com → Développeurs → Webhooks (whsec_…), pour vérifier checkout.session.completed",
      },
      {
        key: "CINETPAY_API_KEY",
        label: "CinetPay — API key",
        help: "app.cinetpay.com → Intégrations. Active Orange Money, MTN MoMo, Wave.",
      },
      {
        key: "CINETPAY_SITE_ID",
        label: "CinetPay — Site ID",
        help: "Identifiant du site marchand CinetPay",
        isPublic: true,
      },
      {
        key: "PAYPAL_CLIENT_ID",
        label: "PayPal — Client ID",
        help: "developer.paypal.com → My Apps & Credentials",
        isPublic: true,
      },
      {
        key: "PAYPAL_CLIENT_SECRET",
        label: "PayPal — Client secret",
        help: "Même écran que le Client ID",
      },
    ],
  },
  {
    id: "dropshipping",
    title: "Fournisseurs & dropshipping",
    description:
      "Import produits, synchronisation stocks/prix et transmission automatique des commandes aux fournisseurs.",
    settings: [
      {
        key: "CJ_EMAIL",
        label: "CJdropshipping — E-mail du compte",
        help: "L'e-mail de connexion CJ, exigé avec l'API key pour obtenir le jeton",
        isPublic: true,
      },
      {
        key: "CJ_API_KEY",
        label: "CJdropshipping — API key",
        help: "cjdropshipping.com → My CJ → Authorization → API. Active le pré-remplissage de l'import.",
      },
      {
        key: "ALIEXPRESS_APP_KEY",
        label: "AliExpress / DSers — App key",
        help: "openservice.aliexpress.com (app dropshipping)",
        isPublic: true,
      },
      {
        key: "ALIEXPRESS_APP_SECRET",
        label: "AliExpress / DSers — App secret",
        help: "Même console que l'App key",
      },
      {
        key: "ZENDROP_API_KEY",
        label: "Zendrop — API key",
        help: "app.zendrop.com → Settings → API (fournisseurs US/EU rapides)",
      },
    ],
  },
  {
    id: "marketing",
    title: "Marketing & analytics",
    description:
      "E-mails automatisés (paniers abandonnés, bienvenue) et pixels de conversion pour les campagnes.",
    settings: [
      {
        key: "KLAVIYO_API_KEY",
        label: "Klaviyo — Private API key",
        help: "klaviyo.com → Settings → API Keys (pk_…)",
      },
      {
        key: "META_PIXEL_ID",
        label: "Meta — Pixel ID",
        help: "business.facebook.com → Gestionnaire d'événements",
        isPublic: true,
      },
      {
        key: "TIKTOK_PIXEL_ID",
        label: "TikTok — Pixel ID",
        help: "ads.tiktok.com → Assets → Events",
        isPublic: true,
      },
      {
        key: "GA4_MEASUREMENT_ID",
        label: "Google Analytics 4 — Measurement ID",
        help: "analytics.google.com → Admin → Flux de données (G-…)",
        isPublic: true,
      },
    ],
  },
  {
    id: "emails",
    title: "E-mails transactionnels",
    description:
      "Confirmation de commande et avis d'expédition envoyés automatiquement via Resend (resend.com — offre gratuite). Sans clés, les envois sont simplement ignorés.",
    settings: [
      {
        key: "RESEND_API_KEY",
        label: "Resend — API key",
        help: "resend.com → API Keys (re_…)",
      },
      {
        key: "EMAIL_FROM",
        label: "Expéditeur",
        help: "Adresse vérifiée chez Resend, ex. PrivDrop <commandes@ton-domaine.com>",
        isPublic: true,
      },
    ],
  },
  {
    id: "livraison",
    title: "Livraison & suivi",
    description: "Suivi des colis multi-transporteurs affiché sur le compte client.",
    settings: [
      {
        key: "TRACK17_API_KEY",
        label: "17TRACK — API key",
        help: "api.17track.net → Settings → Security → API Key",
      },
    ],
  },
  {
    id: "securite",
    title: "Sécurité du back office",
    description:
      "Mot de passe d'accès à ce back office. Tant qu'il n'est pas défini (ici ou via ADMIN_PASSWORD), le mot de passe par défaut « privdrop » est accepté — à changer avant toute mise en ligne.",
    settings: [
      {
        key: "ADMIN_PASSWORD",
        label: "Mot de passe administrateur",
        help: "Utilisé pour se connecter à /admin",
      },
      {
        key: "CRON_SECRET",
        label: "Secret des tâches planifiées",
        help: "Protège /api/cron/sync-suppliers (synchronisation automatique des coûts fournisseurs). Choisis une longue chaîne aléatoire.",
      },
    ],
  },
];

export const allSettingDefs: SettingDef[] = settingGroups.flatMap((g) => g.settings);

/** Valeur d'un réglage : back office d'abord, variable d'environnement sinon. */
export async function getSecret(key: string): Promise<string | undefined> {
  const row = await db.setting.findUnique({ where: { key } });
  return row?.value || process.env[key] || undefined;
}

export type SettingSource = "store" | "env" | null;

export interface SettingStatus extends SettingDef {
  source: SettingSource;
  /** Aperçu masqué de la valeur configurée (jamais la valeur complète). */
  preview: string | null;
}

function mask(value: string, isPublic: boolean | undefined): string {
  if (isPublic) return value;
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

/** État de toutes les clés, valeurs masquées — sûr à renvoyer au navigateur. */
export async function getSettingStatuses(): Promise<
  { id: string; title: string; description: string; settings: SettingStatus[] }[]
> {
  const rows = await db.setting.findMany();
  const store = new Map(rows.map((r) => [r.key, r.value]));
  return settingGroups.map((group) => ({
    id: group.id,
    title: group.title,
    description: group.description,
    settings: group.settings.map((def) => {
      const fromStore = store.get(def.key);
      const fromEnv = process.env[def.key];
      const value = fromStore || fromEnv;
      return {
        ...def,
        source: fromStore ? "store" : fromEnv ? "env" : null,
        preview: value ? mask(value, def.isPublic) : null,
      };
    }),
  }));
}

/** Enregistre les valeurs saisies ; une chaîne vide supprime la clé. */
export async function saveSettings(values: Record<string, string>): Promise<void> {
  const known = new Set(allSettingDefs.map((d) => d.key));
  for (const [key, value] of Object.entries(values)) {
    if (!known.has(key) || typeof value !== "string") continue;
    const trimmed = value.trim();
    if (trimmed) {
      await db.setting.upsert({
        where: { key },
        update: { value: trimmed },
        create: { key, value: trimmed },
      });
    } else {
      await db.setting.deleteMany({ where: { key } });
    }
  }
}

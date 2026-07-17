import { db } from "./db";

export interface SettingDef {
  key: string;
  label: string;
  help: string;
  isPublic?: boolean;
}

export interface SettingGroup {
  id: string;
  title: string;
  description: string;
  settings: SettingDef[];
}

export const settingGroups: SettingGroup[] = [
  {
    id: "paiements",
    title: "Paiements",
    description:
      "Encaissement CB et wallets via Stripe, puis mobile money Afrique francophone via CinetPay.",
    settings: [
      {
        key: "STRIPE_SECRET_KEY",
        label: "Stripe — Clé secrète",
        help: "Variable Vercel STRIPE_SECRET_KEY (sk_live_… ou sk_test_…)",
      },
      {
        key: "STRIPE_PUBLISHABLE_KEY",
        label: "Stripe — Clé publiable",
        help: "Clé publique Stripe (pk_live_… ou pk_test_…)",
        isPublic: true,
      },
      {
        key: "STRIPE_WEBHOOK_SECRET",
        label: "Stripe — Secret du webhook",
        help: "Variable Vercel STRIPE_WEBHOOK_SECRET (whsec_…)",
      },
      {
        key: "CINETPAY_API_KEY",
        label: "CinetPay — API key",
        help: "Variable Vercel CINETPAY_API_KEY",
      },
      {
        key: "CINETPAY_SITE_ID",
        label: "CinetPay — Site ID",
        help: "Identifiant du site marchand CinetPay",
        isPublic: true,
      },
    ],
  },
  {
    id: "dropshipping",
    title: "Fournisseurs & dropshipping",
    description: "Import produits, synchronisation des stocks, prix et coûts fournisseurs.",
    settings: [
      {
        key: "CJ_EMAIL",
        label: "CJdropshipping — E-mail du compte",
        help: "E-mail du compte CJ",
        isPublic: true,
      },
      {
        key: "CJ_API_KEY",
        label: "CJdropshipping — API key",
        help: "Variable Vercel CJ_API_KEY",
      },
      {
        key: "ALIEXPRESS_APP_KEY",
        label: "AliExpress / DSers — App key",
        help: "App key AliExpress",
        isPublic: true,
      },
      {
        key: "ALIEXPRESS_APP_SECRET",
        label: "AliExpress / DSers — App secret",
        help: "Variable Vercel ALIEXPRESS_APP_SECRET",
      },
      {
        key: "ZENDROP_API_KEY",
        label: "Zendrop — API key",
        help: "Variable Vercel ZENDROP_API_KEY",
      },
    ],
  },
  {
    id: "marketing",
    title: "Marketing & analytics",
    description: "Pixels et identifiants publics des outils marketing.",
    settings: [
      {
        key: "KLAVIYO_API_KEY",
        label: "Klaviyo — Private API key",
        help: "Variable Vercel KLAVIYO_API_KEY",
      },
      {
        key: "META_PIXEL_ID",
        label: "Meta — Pixel ID",
        help: "Identifiant du pixel Meta",
        isPublic: true,
      },
      {
        key: "TIKTOK_PIXEL_ID",
        label: "TikTok — Pixel ID",
        help: "Identifiant du pixel TikTok",
        isPublic: true,
      },
      {
        key: "GA4_MEASUREMENT_ID",
        label: "Google Analytics 4 — Measurement ID",
        help: "Identifiant G-…",
        isPublic: true,
      },
    ],
  },
  {
    id: "emails",
    title: "E-mails transactionnels",
    description: "Confirmations et avis d’expédition envoyés via Resend.",
    settings: [
      {
        key: "RESEND_API_KEY",
        label: "Resend — API key",
        help: "Variable Vercel RESEND_API_KEY",
      },
      {
        key: "EMAIL_FROM",
        label: "Expéditeur",
        help: "Adresse vérifiée chez Resend",
        isPublic: true,
      },
    ],
  },
  {
    id: "livraison",
    title: "Livraison & suivi",
    description: "Suivi des colis multi-transporteurs.",
    settings: [
      {
        key: "TRACK17_API_KEY",
        label: "17TRACK — API key",
        help: "Variable Vercel TRACK17_API_KEY",
      },
    ],
  },
  {
    id: "securite",
    title: "Sécurité du back office",
    description: "Secrets administratifs fournis par l’environnement d’exécution.",
    settings: [
      {
        key: "ADMIN_PASSWORD",
        label: "Mot de passe administrateur historique",
        help: "Variable Vercel ADMIN_PASSWORD",
      },
      {
        key: "CRON_SECRET",
        label: "Secret des tâches planifiées",
        help: "Variable Vercel CRON_SECRET",
      },
    ],
  },
];

export const allSettingDefs: SettingDef[] = settingGroups.flatMap((group) => group.settings);
const definitions = new Map(allSettingDefs.map((definition) => [definition.key, definition]));

function databaseValueAllowed(key: string): boolean {
  return process.env.NODE_ENV !== "production" || definitions.get(key)?.isPublic === true;
}

export async function getSecret(key: string): Promise<string | undefined> {
  const fromEnvironment = process.env[key]?.trim();
  if (fromEnvironment) return fromEnvironment;
  if (!databaseValueAllowed(key)) return undefined;
  const row = await db.setting.findUnique({ where: { key } });
  return row?.value || undefined;
}

export type SettingSource = "store" | "env" | null;

export interface SettingStatus extends SettingDef {
  source: SettingSource;
  preview: string | null;
}

function mask(value: string, isPublic: boolean | undefined): string {
  if (isPublic) return value;
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

export async function getSettingStatuses(): Promise<
  { id: string; title: string; description: string; settings: SettingStatus[] }[]
> {
  const rows = await db.setting.findMany();
  const store = new Map(rows.map((row) => [row.key, row.value]));
  return settingGroups.map((group) => ({
    id: group.id,
    title: group.title,
    description: group.description,
    settings: group.settings.map((definition) => {
      const fromEnvironment = process.env[definition.key]?.trim();
      const fromStore = databaseValueAllowed(definition.key)
        ? store.get(definition.key)
        : undefined;
      const value = fromEnvironment || fromStore;
      return {
        ...definition,
        source: fromEnvironment ? "env" : fromStore ? "store" : null,
        preview: value ? mask(value, definition.isPublic) : null,
      };
    }),
  }));
}

export async function saveSettings(values: Record<string, string>): Promise<void> {
  for (const [key, value] of Object.entries(values)) {
    const definition = definitions.get(key);
    if (!definition || typeof value !== "string") continue;
    const trimmed = value.trim();
    if (process.env.NODE_ENV === "production" && !definition.isPublic && trimmed) {
      throw new Error(`${key} doit être configuré dans les variables d'environnement Vercel`);
    }
    if (!databaseValueAllowed(key)) {
      await db.setting.deleteMany({ where: { key } });
      continue;
    }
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

// Envoi d'e-mails transactionnels via l'API Resend (https://resend.com) —
// clé RESEND_API_KEY + expéditeur EMAIL_FROM dans Intégrations API.
// Sans configuration, l'envoi est ignoré et journalisé : un e-mail manquant
// ne doit jamais faire échouer une commande.

import { getSecret } from "./settings";

export interface MailResult {
  sent: boolean;
  reason?: string;
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
}): Promise<MailResult> {
  const [apiKey, from] = await Promise.all([
    getSecret("RESEND_API_KEY"),
    getSecret("EMAIL_FROM"),
  ]);
  if (!apiKey || !from) {
    console.log(`mailer: non configuré, e-mail « ${input.subject} » → ${input.to} ignoré`);
    return { sent: false, reason: "RESEND_API_KEY / EMAIL_FROM non configurés" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [input.to], subject: input.subject, html: input.html }),
    });
    if (!res.ok) {
      const detail = await res.text();
      console.error(`mailer: Resend ${res.status} — ${detail.slice(0, 300)}`);
      return { sent: false, reason: `Resend ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error("mailer:", err);
    return { sent: false, reason: "Réseau indisponible" };
  }
}

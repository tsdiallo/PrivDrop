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
    console.warn(`mailer: non configuré, e-mail « ${input.subject} » non envoyé`);
    return { sent: false, reason: "RESEND_API_KEY / EMAIL_FROM non configurés" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error(`mailer: Resend ${response.status} — ${detail.slice(0, 300)}`);
      return { sent: false, reason: `Resend ${response.status}` };
    }
    return { sent: true };
  } catch (error) {
    console.error("mailer:", error);
    return {
      sent: false,
      reason: error instanceof Error ? error.message.slice(0, 300) : "Réseau indisponible",
    };
  }
}

import "server-only";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** null skips the studio copy. Omit to copy EMAIL_STUDIO. */
  bcc?: string | null;
  attachments?: { filename: string; content: string }[];
};

export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

export async function sendEmail(input: SendEmailInput): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) return { ok: false, error: "Email is not configured." };

  const to = input.to.trim();
  if (!to.includes("@")) return { ok: false, error: "Missing recipient." };

  const replyTo = input.replyTo?.trim() || process.env.EMAIL_REPLY_TO?.trim();
  const studio = process.env.EMAIL_STUDIO?.trim();
  const bcc =
    input.bcc === null
      ? undefined
      : input.bcc?.trim() || (studio && studio.toLowerCase() !== to.toLowerCase() ? studio : undefined);

  const payload = {
    to: [to],
    subject: input.subject,
    html: input.html,
    text: input.text,
    reply_to: replyTo || undefined,
    bcc: bcc ? [bcc] : undefined,
    attachments: input.attachments?.length ? input.attachments : undefined,
  };

  const first = await postResend(apiKey, { ...payload, from });
  if (first.ok) return { ok: true };

  const fromDomainUnverified = /domain is not verified/i.test(first.error);
  if (fromDomainUnverified && !from.includes("resend.dev")) {
    const retry = await postResend(apiKey, {
      ...payload,
      from: "Makutharama <onboarding@resend.dev>",
    });
    if (retry.ok) return { ok: true };
    logMailError(retry.error);
    return { ok: false, error: retry.error };
  }

  logMailError(first.error);
  return { ok: false, error: first.error };
}

function logMailError(error: string) {
  if (/only send testing emails/i.test(error)) return;
  console.error("[mail]", error);
}

async function postResend(
  apiKey: string,
  body: Record<string, unknown>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as { message?: string } | null;
      return { ok: false, error: payload?.message || `Email provider returned ${res.status}.` };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Email send failed." };
  }
}

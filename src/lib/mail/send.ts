import "server-only";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** null skips the studio copy. Omit to copy EMAIL_STUDIO. */
  bcc?: string | null;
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

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: input.subject,
        html: input.html,
        text: input.text,
        reply_to: replyTo || undefined,
        bcc: bcc ? [bcc] : undefined,
      }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      const error = body?.message || `Email provider returned ${res.status}.`;
      console.error("[mail]", error);
      return { ok: false, error };
    }
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Email send failed.";
    console.error("[mail]", message);
    return { ok: false, error: message };
  }
}

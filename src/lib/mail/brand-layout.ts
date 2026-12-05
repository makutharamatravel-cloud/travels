import "server-only";

export const PARCHMENT = "#f5f0e8";
export const CHARCOAL = "#2c2824";
export const GOLD = "#9a7b4f";
const CARD = "#fffdf8";
const LINE = "#e7dfd2";

export function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function whatsappDigits(): string {
  return (process.env.NEXT_PUBLIC_WHATSAPP ?? "628212345779").replace(/\D/g, "") || "628212345779";
}

export function whatsappLabel(): string {
  const digits = whatsappDigits();
  if (digits.startsWith("62")) {
    const local = digits.slice(2);
    if (local.length === 10) return `+62 ${local.slice(0, 4)}-${local.slice(4, 7)}-${local.slice(7)}`;
    return `+62 ${local}`;
  }
  return `+${digits}`;
}

export function whatsappHref(): string {
  return `https://wa.me/${whatsappDigits()}`;
}

export function emailRow(label: string, value: string): string {
  return `<tr>
    <td style="padding:8px 12px 8px 0;width:42%;font-family:Arial,sans-serif;font-size:12px;letter-spacing:0.04em;text-transform:uppercase;color:${GOLD};vertical-align:top;">${esc(label)}</td>
    <td style="padding:8px 0;font-family:Georgia,serif;font-size:15px;line-height:1.45;color:${CHARCOAL};">${esc(value).replaceAll("\n", "<br/>")}</td>
  </tr>`;
}

export function emailSection(title: string, rows: string): string {
  return `<h2 style="margin:28px 0 8px;font-family:Georgia,serif;font-size:18px;font-weight:normal;color:${CHARCOAL};">${esc(title)}</h2>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${LINE};">${rows}</table>`;
}

export function emailQuote(text: string): string {
  return `<p style="margin:16px 0 0;padding:16px 18px;background:${PARCHMENT};border-left:3px solid ${GOLD};font-family:Georgia,serif;font-size:15px;line-height:1.65;color:${CHARCOAL};">${esc(text).replaceAll("\n", "<br/>")}</p>`;
}

export function brandEmailHtml(inner: string): string {
  const wa = whatsappLabel();
  return `<!doctype html>
<html>
<body style="margin:0;padding:0;background:${PARCHMENT};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PARCHMENT};padding:28px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:${CARD};border:1px solid ${LINE};">
        <tr><td style="background:${CHARCOAL};padding:28px 32px 24px;">
          <p style="margin:0;font-family:Georgia,serif;font-size:13px;letter-spacing:0.28em;text-transform:uppercase;color:${GOLD};">Makutharama Travel</p>
          <p style="margin:8px 0 0;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:#f5f0e8;">Official Travel Agency of Makutharama Puppet Studio</p>
        </td></tr>
        <tr><td style="padding:28px 32px 36px;">
          ${inner}
        </td></tr>
        <tr><td style="background:${CHARCOAL};padding:22px 32px;">
          <p style="margin:0;font-family:Georgia,serif;font-size:14px;color:${GOLD};">Makutharama Travel</p>
          <p style="margin:6px 0 0;font-family:Arial,sans-serif;font-size:12px;line-height:1.55;color:#f5f0e8;">Official Travel Agency of Makutharama Puppet Studio</p>
          <p style="margin:8px 0 0;font-family:Arial,sans-serif;font-size:12px;line-height:1.55;color:#f5f0e8;">Address: Kerta Niaga Kota Tua, Jl. Kali Besar Tim. Gedung No.8, RT.3/RW.6, Pinangsia, Kec. Taman Sari, Kota Jakarta Barat, Daerah Khusus Ibukota Jakarta 11230</p>
          <p style="margin:8px 0 0;font-family:Arial,sans-serif;font-size:12px;line-height:1.55;color:#f5f0e8;">WhatsApp: <a href="${esc(whatsappHref())}" style="color:${GOLD};text-decoration:none;">${esc(wa)}</a> &nbsp;|&nbsp; Website: <a href="https://www.makutharamatravel.com" style="color:${GOLD};text-decoration:none;">www.makutharamatravel.com</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function mailParagraph(text: string): string {
  return `<p style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${CHARCOAL};">${esc(text)}</p>`;
}

export function mailGreeting(text: string): string {
  return `<p style="margin:0 0 12px;font-family:Georgia,serif;font-size:22px;line-height:1.35;color:${CHARCOAL};">${esc(text)}</p>`;
}

export function mailSignoff(localeId: boolean): string {
  return `<p style="margin:22px 0 0;font-family:Georgia,serif;font-size:16px;color:${CHARCOAL};">${localeId ? "Salam hangat," : "Warm regards,"}<br/>Makutharama Travel Team</p>`;
}

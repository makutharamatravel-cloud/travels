# Email (Resend)

The site uses [Resend](https://resend.com) for transactional mail (bookings, contact form, guest reviews).

## Required `.env.local`

```env
RESEND_API_KEY=re_...
EMAIL_FROM=Makutharama <noreply@your-verified-domain.com>
EMAIL_STUDIO=hello@makutharama.com
EMAIL_REPLY_TO=hello@makutharama.com
```

## Common issue: Gmail in `EMAIL_FROM`

**You cannot use `@gmail.com` (or `@yahoo.com`, etc.) as `EMAIL_FROM` on Resend.** Gmail is not your domain on Resend, so sends are rejected silently in the app log (`[mail] guest feedback studio: …`).

**Options:**

1. **Testing** — In Resend dashboard, use the test sender (e.g. `onboarding@resend.dev`) and only send to the email address on your Resend account.
2. **Production** — Add and verify your real domain in Resend (e.g. `makutharama.com`), then set:
   ```env
   EMAIL_FROM=Makutharama <noreply@makutharama.com>
   ```

Restart `npm run dev` after changing env.

## What triggers email

| Flow | Guest copy | Studio copy (`EMAIL_STUDIO`) |
|------|------------|------------------------------|
| Contact form | Optional receipt | Full message |
| Guest review `/feedback` | Optional if email filled | Rating + review text |

Failures do **not** block saving to Google Sheets.
/** Warn when deployed on Vercel without inline service account JSON (file paths do not work). */
export function AdminVercelSheetsBanner() {
  const onVercel = Boolean(process.env.VERCEL);
  const hasInline = Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim());
  const hasSheetId = Boolean(process.env.GOOGLE_SHEETS_ID?.trim());

  if (!onVercel || (hasInline && hasSheetId)) {
    return null;
  }

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 sm:px-6">
      <div
        className="mx-auto max-w-6xl rounded-lg border border-amber-300 bg-amber-50/80 px-4 py-3 text-sm text-amber-950 lg:max-w-none lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0"
        role="status"
      >
      <p className="font-semibold">Google Sheets belum siap di Vercel</p>
      <p className="mt-1 leading-relaxed text-amber-900/90">
        Tambahkan environment variables (Production):{" "}
        <code className="text-xs">GOOGLE_SHEETS_ID</code> dan{" "}
        <code className="text-xs">GOOGLE_SERVICE_ACCOUNT_JSON</code> — isi JSON service account satu baris
        (bukan path file). Share spreadsheet ke email <code className="text-xs">client_email</code> di JSON
        sebagai Editor. Setelah itu redeploy, lalu cek{" "}
        <a className="font-medium underline" href="/api/health/sheets">
          /api/health/sheets
        </a>
        .
      </p>
      </div>
    </div>
  );
}
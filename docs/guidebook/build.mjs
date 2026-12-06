import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { css } from "./lib/css.mjs";
import { body } from "./lib/body.mjs";

const ROOT = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

function front(lang) {
  const id = lang === "id";
  const t = (a, b) => (id ? a : b);
  return `
<section class="cover" style="background-image:url('screenshots/01-home-hero.png')">
  <div class="cover-inner">
    <p class="eyebrow">Makutharama Travel · The Grand Voyage</p>
    <div class="rule"></div>
    <h1>${t("Panduan Penggunaan Website & Administrasi", "Website & Administration User Guide")}</h1>
    <p class="sub">${t(
      "Panduan resmi bagi pengunjung dan administrator yang mengelola Makutharama Travel.",
      "The official guide for visitors and for administrators who operate Makutharama Travel.",
    )}</p>
    <div class="meta">
      <span>${t("Edisi 1.0", "Edition 1.0")}</span>
      <span>${t("6 Desember 2026", "6 December 2026")}</span>
      <span>${t("Dokumen internal", "Internal document")}</span>
    </div>
  </div>
</section>
<section>
  <p class="kicker">${t("Informasi dokumen", "Document information")}</p>
  <h2>${t("Makutharama Travel", "Makutharama Travel")}</h2>
  <table>
    <tbody>
      <tr><th>${t("Judul", "Title")}</th><td>${t("Panduan Penggunaan Website & Administrasi", "Website & Administration User Guide")}</td></tr>
      <tr><th>${t("Edisi", "Edition")}</th><td>1.0</td></tr>
      <tr><th>${t("Tanggal", "Date")}</th><td>${t("6 Desember 2026", "6 December 2026")}</td></tr>
      <tr><th>${t("Situs yang diaudit", "Site audited")}</th><td>https://www.makutharamatravel.com/</td></tr>
      <tr><th>${t("Pembaca", "Readers")}</th><td>${t("Pengunjung, dan administrator yang memegang kata sandi resmi", "Visitors, and administrators who hold the official password")}</td></tr>
      <tr><th>${t("Sifat", "Status")}</th><td>${t("Internal. Bukan brosur penjualan.", "Internal. Not a sales brochure.")}</td></tr>
    </tbody>
  </table>
  <div class="callout warn"><strong class="lbl">${t("Keamanan", "Security")}</strong><p>${t(
    "Dokumen ini tidak memuat kata sandi, kunci API, token, atau nomor rekening. Kata sandi admin tinggal di variabel ADMIN_PASSWORD pada server. Minta nilainya kepada pengelola sistem, jangan kepada panduan ini.",
    "This document contains no password, API key, token, or account number. The admin password lives in the ADMIN_PASSWORD variable on the server. Ask the system owner for the value, not this guide.",
  )}</p></div>
  <h3>${t("Riwayat edisi", "Edition history")}</h3>
  <table class="small">
    <thead><tr><th>${t("Edisi", "Edition")}</th><th>${t("Tanggal", "Date")}</th><th>${t("Catatan", "Note")}</th></tr></thead>
    <tbody><tr><td>1.0</td><td>${t("6 Desember 2026", "6 December 2026")}</td><td>${t("Disusun dari penelusuran situs produksi dan Admin Panel yang sedang tayang.", "Prepared from a walkthrough of the production site and the Admin Panel that was online.")}</td></tr></tbody>
  </table>
  <h3>${t("Cara memakai panduan ini", "How to use this guide")}</h3>
  <p>${t(
    "Bab 1 dan 2 untuk siapa pun yang membuka situs. Bab 3 sampai 5 untuk administrator. Bab 6 dan 7 menjelaskan ke mana data pergi dan bagaimana memeriksa situs setelah perubahan. Bab 8 menjawab gangguan yang benar-benar mungkin terjadi pada sistem ini.",
    "Chapters 1 and 2 are for anyone opening the site. Chapters 3 to 5 are for administrators. Chapters 6 and 7 explain where data goes and how to check the site after a change. Chapter 8 answers failures that can actually happen on this system.",
  )}</p>
  <p>${t(
    "Nomor gambar menunjuk tangkapan layar situs sungguhan. Jika sebuah menu tidak ada di sidebar, panduan ini mengatakan tidak ada, bukan mengira-ngira isinya.",
    "Figure numbers point at screenshots of the real site. When a menu is not in the sidebar, this guide says it is absent instead of guessing its contents.",
  )}</p>
  <h3>${t("Daftar isi", "Contents")}</h3>
  <nav class="toc">
    <a href="#c1"><span class="num">01</span> ${t("Ikhtisar website", "Website overview")}</a>
    <a href="#c2"><span class="num">02</span> ${t("Panduan pengunjung", "Public website guide")}</a>
    <a href="#c3"><span class="num">03</span> ${t("Admin Panel", "Admin Panel")}</a>
    <a href="#c4"><span class="num">04</span> ${t("Panduan isi dan field", "Content and field guide")}</a>
    <a href="#c5"><span class="num">05</span> ${t("Tutorial", "Tutorials")}</a>
    <a href="#c6"><span class="num">06</span> ${t("Arsitektur", "Architecture")}</a>
    <a href="#c7"><span class="num">07</span> ${t("Deployment dan pemeliharaan", "Deployment and maintenance")}</a>
    <a href="#c8"><span class="num">08</span> ${t("Gangguan dan pertanyaan", "Trouble and questions")}</a>
    <a href="#c9"><span class="num">A</span> ${t("Lampiran", "Appendix")}</a>
  </nav>
</section>`;
}

function documentHtml(lang) {
  const title =
    lang === "id"
      ? "MAKUTHARAMA TRAVEL — Panduan Penggunaan Website & Administrasi"
      : "MAKUTHARAMA TRAVEL — Website & Administration User Guide";
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>${title}</title><style>${css}</style></head><body>${front(lang)}${body(lang)}</body></html>`;
}

function countFields(html) {
  const tables = html.match(/<tbody>[\s\S]*?<\/tbody>/g) || [];
  let rows = 0;
  for (const table of tables) rows += (table.match(/<tr>/g) || []).length;
  return rows;
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--allow-file-access-from-files"],
});

const summary = [];
for (const lang of ["id", "en"]) {
  const html = documentHtml(lang);
  const htmlName = lang === "id" ? "Makutharama_Travel_User_Guide_ID.html" : "Makutharama_Travel_User_Guide_EN.html";
  const pdfName = htmlName.replace(".html", ".pdf");
  const htmlPath = path.join(ROOT, htmlName);
  const pdfPath = path.join(ROOT, pdfName);
  fs.writeFileSync(htmlPath, html);
  const page = await browser.newPage();
  await page.goto(`file:///${htmlPath.replace(/\\/g, "/")}`, { waitUntil: "networkidle0", timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => {
    const bad = [];
    for (const el of document.querySelectorAll("table, img, h1, h2, p, td")) {
      if (el.scrollWidth > el.clientWidth + 4) {
        bad.push(`${el.tagName}.${el.className} ${el.scrollWidth}>${el.clientWidth}`);
      }
    }
    return bad.slice(0, 12);
  });
  await page.pdf({
    path: pdfPath,
    format: "A4",
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: "0", right: "0", bottom: "0", left: "0" },
  });
  const pages = (fs.readFileSync(pdfPath).toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length;
  summary.push({ lang, pages, fields: countFields(html), overflow, pdf: pdfPath, html: htmlPath });
  await page.close();
}
await browser.close();
const shots = fs.readdirSync(path.join(ROOT, "screenshots")).filter((name) => name.endsWith(".png"));
fs.writeFileSync(path.join(ROOT, "build-summary.json"), JSON.stringify({ shots: shots.length, summary }, null, 2));
console.log(JSON.stringify(summary.map(({ lang, pages, fields, overflow }) => ({ lang, pages, fields, overflow })), null, 2));

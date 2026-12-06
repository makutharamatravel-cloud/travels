import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const ROOT = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const OUT = path.join(ROOT, "screenshots");
const BASE = "https://www.makutharamatravel.com";
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

function readPassword() {
  const env = fs.readFileSync(path.resolve(ROOT, "../../.env.local"), "utf8");
  const line = env.split(/\r?\n/).find((row) => row.startsWith("ADMIN_PASSWORD="));
  let value = line.slice("ADMIN_PASSWORD=".length).trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
  return value;
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1.5 },
});
const page = await browser.newPage();
await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle2", timeout: 90000 });
await page.type("input[type=password]", readPassword(), { delay: 5 });
await Promise.all([
  page.waitForNavigation({ waitUntil: "networkidle2", timeout: 90000 }).catch(() => null),
  page.click("button[type=submit]"),
]);

async function maskPeople(page) {
  await page.evaluate(() => {
    const scrub = (value) =>
      value
        .replace(/Verren Angelina Saputra/g, "Guest")
        .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "guest@example.com")
        .replace(/(?:\+62|62|0)?\d[\d\s\-.]{8,16}/g, "+62 ••• •••• ••••");
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const text = node.nodeValue || "";
      const next = scrub(text);
      if (next !== text) node.nodeValue = next;
    }
    for (const input of document.querySelectorAll("input, textarea")) {
      const label = (input.closest("label")?.innerText || input.previousElementSibling?.textContent || "").toLowerCase();
      if (/name/.test(label)) input.value = "Guest";
      if (/email/.test(label)) input.value = "guest@example.com";
      if (/phone/.test(label)) input.value = "+62 ••• •••• ••••";
      if (/pickup/.test(label)) input.value = "Hotel pickup, Jakarta";
    }
  });
}

await page.goto(`${BASE}/admin/orders/ORD-20261205-B4769E1B`, { waitUntil: "networkidle2", timeout: 90000 });
await new Promise((r) => setTimeout(r, 800));
await maskPeople(page);
await page.screenshot({ path: path.join(OUT, "a17-order-detail.png"), type: "png" });

await page.goto(`${BASE}/admin/feedback`, { waitUntil: "networkidle2", timeout: 90000 });
await new Promise((r) => setTimeout(r, 800));
await maskPeople(page);
await page.screenshot({ path: path.join(OUT, "a04-reviews.png"), type: "png" });

await page.goto(`${BASE}/admin/fleet`, { waitUntil: "networkidle2", timeout: 90000 });
await new Promise((r) => setTimeout(r, 800));
await maskPeople(page);
await page.screenshot({ path: path.join(OUT, "a23-fleet.png"), type: "png" });

await page.goto(`${BASE}/admin/pricing`, { waitUntil: "networkidle2", timeout: 90000 });
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: path.join(OUT, "a07-prices.png"), type: "png" });

await page.goto(`${BASE}/admin/inquiries`, { waitUntil: "networkidle2", timeout: 90000 });
await new Promise((r) => setTimeout(r, 800));
await maskPeople(page);
await page.screenshot({ path: path.join(OUT, "a03-inquiries.png"), type: "png" });

await browser.close();
console.log("redacted");

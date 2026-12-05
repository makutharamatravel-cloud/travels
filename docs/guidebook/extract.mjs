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
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
  }
  return value;
}

async function settle(page) {
  await new Promise((resolve) => setTimeout(resolve, 1200));
}

async function redact(page) {
  await page.evaluate(() => {
    const email = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
    const phone = /(?:\+62|62|0)[\s\-.]?\d(?:[\s\-.]?\d){7,13}/g;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const text = node.nodeValue || "";
      let next = text.replace(email, "guest@example.com").replace(phone, "+62 ••• •••• ••••");
      next = next.replace(/Verren Angelina Saputra/g, "Guest");
      if (next !== text) node.nodeValue = next;
    }
    for (const input of document.querySelectorAll("input, textarea")) {
      const label = (input.closest("label")?.innerText || "").toLowerCase();
      const value = input.value || "";
      if (/payment_number|password|secret|token|api|email|phone|name/.test(label) || /@/.test(value) || /^\d[\d\s-]{6,}$/.test(value)) {
        if (/payment_number|password|secret|token|api/.test(label) || /^\d[\d\s-]{6,}$/.test(value) || /@/.test(value)) {
          input.value = "••••••••";
        }
      }
    }
  });
}

async function inventory(page) {
  return page.evaluate(() => {
    const clean = (value) => (value || "").replace(/\s+/g, " ").trim();
    const nav = [...document.querySelectorAll("aside a")].map((node) => clean(node.textContent)).filter(Boolean);
    const headings = [...document.querySelectorAll("h1,h2,h3,legend")].map((node) => clean(node.textContent)).filter((text) => text && text.length < 180);
    const labels = [...document.querySelectorAll("label")].map((label) => {
      const clone = label.cloneNode(true);
      clone.querySelectorAll("input,textarea,select,button").forEach((node) => node.remove());
      return clean(clone.textContent);
    }).filter((text) => text && text.length < 220);
    const buttons = [...document.querySelectorAll("button")].map((node) => clean(node.textContent)).filter((text) => text && text.length < 80);
    const headers = [...document.querySelectorAll("th")].map((node) => clean(node.textContent)).filter(Boolean);
    const toggles = [...document.querySelectorAll("button[role='switch'], input[type='checkbox']")].length;
    return {
      title: clean(document.querySelector("h1")?.textContent),
      nav: [...new Set(nav)],
      headings: [...new Set(headings)].slice(0, 40),
      labels: [...new Set(labels)].slice(0, 80),
      buttons: [...new Set(buttons)].slice(0, 40),
      headers,
      toggles,
    };
  });
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--hide-scrollbars"],
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1.5 },
});
const page = await browser.newPage();
const dump = {};

await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle2", timeout: 90000 });
await page.type("input[type=password]", readPassword(), { delay: 8 });
await Promise.all([
  page.waitForNavigation({ waitUntil: "networkidle2", timeout: 90000 }).catch(() => null),
  page.click("button[type=submit]"),
]);
await settle(page);

const routes = [
  "/admin",
  "/admin/orders",
  "/admin/inquiries",
  "/admin/feedback",
  "/admin/availability",
  "/admin/content/packages",
  "/admin/pricing",
  "/admin/content/destinations",
  "/admin/content/characters",
  "/admin/fleet",
  "/admin/languages",
  "/admin/currencies",
  "/admin/hero-videos",
  "/admin/settings",
];

for (const route of routes) {
  await page.goto(`${BASE}${route}`, { waitUntil: "networkidle2", timeout: 90000 });
  await settle(page);
  dump[route] = await inventory(page);
  console.log("inventory", route, dump[route].labels.length, "labels");
}

await page.goto(`${BASE}/admin/content/packages`, { waitUntil: "networkidle2", timeout: 90000 });
await settle(page);
await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => /Jakarta City Full Day Tour/i.test(node.textContent || ""));
  button?.click();
});
await settle(page);
dump["/admin/content/packages#full-day"] = await inventory(page);
await page.evaluate(() => {
  const tab = [...document.querySelectorAll("button")].find((node) => /Urutan home/i.test(node.textContent || ""));
  tab?.click();
});
await settle(page);
await page.screenshot({ path: path.join(OUT, "a20-package-order.png"), type: "png" });
dump["/admin/content/packages#order"] = await inventory(page);

await page.goto(`${BASE}/admin/content/destinations`, { waitUntil: "networkidle2", timeout: 90000 });
await settle(page);
await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => /^Jakarta\b/.test((node.textContent || "").trim()));
  button?.click();
});
await settle(page);
await page.screenshot({ path: path.join(OUT, "a21-destination-editor.png"), type: "png" });
dump["/admin/content/destinations#jakarta"] = await inventory(page);

await page.goto(`${BASE}/admin/content/characters`, { waitUntil: "networkidle2", timeout: 90000 });
await settle(page);
await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => /Arjuna/i.test(node.textContent || ""));
  button?.click();
});
await settle(page);
await page.screenshot({ path: path.join(OUT, "a22-wayang-editor.png"), type: "png" });
dump["/admin/content/characters#arjuna"] = await inventory(page);

await page.goto(`${BASE}/admin/fleet`, { waitUntil: "networkidle2", timeout: 90000 });
await settle(page);
await page.screenshot({ path: path.join(OUT, "a23-fleet.png"), type: "png" });

await page.goto(`${BASE}/admin/pricing`, { waitUntil: "networkidle2", timeout: 90000 });
await settle(page);
await page.evaluate(() => window.scrollBy(0, 500));
await page.screenshot({ path: path.join(OUT, "a24-prices-scrolled.png"), type: "png" });

await page.goto(`${BASE}/admin`, { waitUntil: "networkidle2", timeout: 90000 });
await settle(page);
await redact(page);
await page.screenshot({ path: path.join(OUT, "a01-overview.png"), type: "png" });

await page.goto(`${BASE}/admin/orders`, { waitUntil: "networkidle2", timeout: 90000 });
await settle(page);
await redact(page);
await page.screenshot({ path: path.join(OUT, "a02-orders.png"), type: "png" });

const orderHref = await page.evaluate(() => {
  const link = [...document.querySelectorAll("a")].find((node) => /\/admin\/orders\/[^/]+/.test(node.getAttribute("href") || ""));
  return link ? link.getAttribute("href") : null;
});
if (orderHref) {
  await page.goto(new URL(orderHref, BASE).href, { waitUntil: "networkidle2", timeout: 90000 });
  await settle(page);
  dump[orderHref] = await inventory(page);
  await redact(page);
  await page.screenshot({ path: path.join(OUT, "a17-order-detail.png"), type: "png" });
}

await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.goto(BASE, { waitUntil: "networkidle2", timeout: 90000 });
await settle(page);
await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find((node) => /menu/i.test(node.textContent || node.getAttribute("aria-label") || ""));
  button?.click();
});
await settle(page);
await page.screenshot({ path: path.join(OUT, "23-mobile-menu.png"), type: "png" });

fs.writeFileSync(path.join(ROOT, "live-admin.json"), JSON.stringify(dump, null, 2));
await browser.close();
console.log("done", Object.keys(dump).length);

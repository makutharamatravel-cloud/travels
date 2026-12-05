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
  if (!line) throw new Error("ADMIN_PASSWORD is not set");
  let value = line.slice("ADMIN_PASSWORD=".length).trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  return value;
}

function envFlag(name) {
  const env = fs.readFileSync(path.resolve(ROOT, "../../.env.local"), "utf8");
  const line = env.split(/\r?\n/).find((row) => row.startsWith(`${name}=`));
  if (!line) return false;
  const value = line.slice(name.length + 1).trim().replace(/^["']|["']$/g, "");
  return Boolean(value);
}

async function shot(page, name, options = {}) {
  const file = path.join(OUT, name);
  await page.screenshot({ path: file, type: "png", ...options });
  console.log("saved", name);
}

async function settle(page) {
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    await sleep(700);
    const buttons = [...document.querySelectorAll("button")];
    const skip = buttons.find((button) => /skip|lewati|enter|continue/i.test(button.textContent || ""));
    skip?.click();
    await sleep(400);
  });
  await new Promise((resolve) => setTimeout(resolve, 900));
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
      if (!text.trim()) continue;
      let next = text.replace(email, "guest@example.com").replace(phone, "+62 ••• •••• ••••");
      if (next !== text) node.nodeValue = next;
    }
    for (const input of document.querySelectorAll("input, textarea")) {
      const label = (input.closest("label")?.innerText || input.getAttribute("placeholder") || "").toLowerCase();
      const value = input.value || "";
      if (/payment_number|password|secret|token|api/.test(label) || /^\d[\d\s-]{6,}$/.test(value)) {
        input.value = "••••••••";
      }
    }
  });
}

async function goto(page, url) {
  await page.goto(url, { waitUntil: "networkidle2", timeout: 90000 });
  await settle(page);
}

async function firstHref(page, selector) {
  return page.evaluate((sel) => {
    const node = document.querySelector(sel);
    return node ? node.getAttribute("href") : null;
  }, selector);
}

const report = {
  capturedAt: new Date().toISOString(),
  publicHome: null,
  sheets: null,
  adminLogin: false,
  emailLiveSend: "not performed",
  localMailConfigured: envFlag("RESEND_API_KEY") && envFlag("EMAIL_FROM"),
  pages: [],
  notes: [],
};

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--hide-scrollbars", "--disable-dev-shm-usage"],
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1.5 },
});

const page = await browser.newPage();

try {
  const home = await fetch(BASE);
  report.publicHome = home.status;
  const sheets = await fetch(`${BASE}/api/health/sheets`);
  const body = await sheets.json();
  report.sheets = { http: sheets.status, ok: Boolean(body.ok) };

  await goto(page, BASE);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "01-home-hero.png");
  report.pages.push("/");

  await page.evaluate(() => {
    const heading = [...document.querySelectorAll("h2")].find((node) => /guest favorites|pilihan tamu/i.test(node.textContent || ""));
    heading?.scrollIntoView({ block: "start" });
  });
  await new Promise((r) => setTimeout(r, 600));
  await shot(page, "02-home-favorites.png");

  await page.evaluate(() => {
    const heading = [...document.querySelectorAll("h2")].find((node) => /jakarta|destinasi|destination/i.test(node.textContent || ""));
    heading?.scrollIntoView({ block: "center" });
  });
  await new Promise((r) => setTimeout(r, 700));
  await shot(page, "03-home-destinations.png");

  await page.evaluate(() => {
    const heading = [...document.querySelectorAll("h2")].find((node) => /hassle-free|mengapa|why choose/i.test(node.textContent || ""));
    heading?.scrollIntoView({ block: "start" });
  });
  await new Promise((r) => setTimeout(r, 600));
  await shot(page, "04-home-why.png");

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await new Promise((r) => setTimeout(r, 600));
  await shot(page, "05-home-footer.png");

  await page.evaluate(() => window.scrollTo(0, 0));
  const menu = await page.$("button[aria-label='Menu'], button[aria-label='menu']");
  if (menu) {
    await menu.click();
    await new Promise((r) => setTimeout(r, 500));
    await shot(page, "06-home-menu.png");
    await page.keyboard.press("Escape");
  }

  await goto(page, `${BASE}/journeys`);
  await shot(page, "07-journeys.png");
  report.pages.push("/journeys");
  const journey = await firstHref(page, "a[href^='/journeys/']");
  if (journey) {
    await goto(page, new URL(journey, BASE).href);
    await shot(page, "08-journey-top.png");
    await page.evaluate(() => {
      const book = document.querySelector("#book") || [...document.querySelectorAll("h2,h3,form")].find((node) => /book|pesan|guest|tamu/i.test(node.textContent || ""));
      book?.scrollIntoView({ block: "start" });
    });
    await new Promise((r) => setTimeout(r, 700));
    await shot(page, "09-journey-booking.png");
    report.pages.push(journey);
  } else report.notes.push("No journey detail link found");

  await goto(page, `${BASE}/destination`);
  await shot(page, "10-destinations.png");
  report.pages.push("/destination");
  await goto(page, `${BASE}/destination/jakarta`);
  await shot(page, "11-jakarta.png");
  report.pages.push("/destination/jakarta");

  await goto(page, `${BASE}/about`);
  await shot(page, "12-about.png");
  await page.evaluate(() => window.scrollBy(0, 900));
  await new Promise((r) => setTimeout(r, 500));
  await shot(page, "13-about-gallery.png");
  report.pages.push("/about");

  await goto(page, `${BASE}/contact`);
  await shot(page, "14-contact.png");
  report.pages.push("/contact");

  await goto(page, `${BASE}/inspiration`);
  await shot(page, "15-inspiration.png");
  report.pages.push("/inspiration");
  const article = await firstHref(page, "a[href^='/inspiration/']");
  if (article && article !== "/inspiration") {
    await goto(page, new URL(article, BASE).href);
    await shot(page, "16-inspiration-article.png");
    report.pages.push(article);
  }

  await goto(page, `${BASE}/wayang`);
  await shot(page, "17-wayang.png");
  report.pages.push("/wayang");
  const character = await firstHref(page, "a[href^='/wayang/']");
  if (character && character !== "/wayang") {
    await goto(page, new URL(character, BASE).href);
    await shot(page, "18-wayang-detail.png");
    report.pages.push(character);
  }

  await goto(page, `${BASE}/car-rental`);
  await shot(page, "19-car-rental.png");
  report.pages.push("/car-rental");

  await goto(page, `${BASE}/feedback`);
  await shot(page, "20-feedback.png");
  report.pages.push("/feedback");

  await goto(page, `${BASE}/orders`);
  await shot(page, "21-orders-lookup.png");
  report.pages.push("/orders");

  await goto(page, `${BASE}/tours`);
  report.pages.push(`/tours -> ${page.url()}`);
  await goto(page, `${BASE}/contact-us`);
  report.pages.push(`/contact-us -> ${new URL(page.url()).pathname}`);
  await goto(page, `${BASE}/book`);
  report.pages.push(`/book -> ${new URL(page.url()).pathname}`);

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await goto(page, BASE);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "22-mobile-home.png");
  const mobileMenu = await page.$("button[aria-label='Menu'], button[aria-label='menu']");
  if (mobileMenu) {
    await mobileMenu.click();
    await new Promise((r) => setTimeout(r, 600));
    await shot(page, "23-mobile-menu.png");
  }
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });

  await goto(page, `${BASE}/admin/login`);
  await shot(page, "a00-login.png");
  await page.type("input[type=password]", readPassword(), { delay: 12 });
  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 90000 }).catch(() => null),
    page.click("button[type=submit]"),
  ]);
  await settle(page);
  report.adminLogin = new URL(page.url()).pathname.startsWith("/admin") && !page.url().includes("/login");
  if (!report.adminLogin) {
    report.notes.push(`Admin login stayed at ${new URL(page.url()).pathname}`);
    await shot(page, "a01-login-failed.png");
  } else {
    const adminPages = [
      ["/admin", "a01-overview.png"],
      ["/admin/orders", "a02-orders.png"],
      ["/admin/inquiries", "a03-inquiries.png"],
      ["/admin/feedback", "a04-reviews.png"],
      ["/admin/availability", "a05-capacity.png"],
      ["/admin/content/packages", "a06-packages.png"],
      ["/admin/pricing", "a07-prices.png"],
      ["/admin/car-rental", "a08-car-admin.png"],
      ["/admin/content/destinations", "a09-destinations-admin.png"],
      ["/admin/content/characters", "a10-wayang-admin.png"],
      ["/admin/inspiration", "a11-inspiration-admin.png"],
      ["/admin/about", "a12-about-admin.png"],
      ["/admin/languages", "a13-languages.png"],
      ["/admin/currencies", "a14-currencies.png"],
      ["/admin/hero-videos", "a15-hero-videos.png"],
      ["/admin/settings", "a16-settings.png"],
    ];
    for (const [route, file] of adminPages) {
      await goto(page, `${BASE}${route}`);
      await redact(page);
      await shot(page, file);
      report.pages.push(route);
    }

    await goto(page, `${BASE}/admin/orders`);
    const orderHref = await page.evaluate(() => {
      const link = [...document.querySelectorAll("a")].find((node) => /\/admin\/orders\/[^/]+/.test(node.getAttribute("href") || ""));
      return link ? link.getAttribute("href") : null;
    });
    if (orderHref) {
      await goto(page, new URL(orderHref, BASE).href);
      await redact(page);
      await shot(page, "a17-order-detail.png");
      report.pages.push(new URL(orderHref, BASE).pathname);
    } else report.notes.push("No order detail link on the orders list");

    await goto(page, `${BASE}/admin/content/packages`);
    const opened = await page.evaluate(() => {
      const button = [...document.querySelectorAll("button")].find((node) => /jakarta|tour|half|full/i.test(node.textContent || ""));
      if (!button) return false;
      button.click();
      return true;
    });
    if (opened) {
      await new Promise((r) => setTimeout(r, 900));
      await redact(page);
      await shot(page, "a18-package-editor.png");
      await page.evaluate(() => window.scrollBy(0, 700));
      await new Promise((r) => setTimeout(r, 400));
      await shot(page, "a19-package-editor-fields.png");
    } else report.notes.push("Package editor row was not opened");

    const fleet = await page.goto(`${BASE}/admin/fleet`, { waitUntil: "networkidle2", timeout: 60000 }).catch(() => null);
    report.fleetStatus = fleet ? fleet.status() : null;
    report.fleetPath = new URL(page.url()).pathname;
  }
} catch (error) {
  report.notes.push(error instanceof Error ? error.message : String(error));
  console.error(error);
} finally {
  fs.writeFileSync(path.join(ROOT, "verification.json"), JSON.stringify(report, null, 2));
  await browser.close();
}

console.log(JSON.stringify({ adminLogin: report.adminLogin, sheets: report.sheets, notes: report.notes, pages: report.pages.length }, null, 2));

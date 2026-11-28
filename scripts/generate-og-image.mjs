// Renders the share image (1200x630) used by link previews: the logo, the name and the promise.
// Uses the bundled IBM Plex font and Playwright's Chromium. Run with: npm run og
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PREINSTALLED = "/opt/pw-browsers/chromium";
const logo = readFileSync(join(root, "public/brand/logo.svg"), "utf8").replace("<svg ", '<svg width="300" height="300" ');
const font = readFileSync(
  join(root, "node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-700-normal.woff2"),
).toString("base64");

const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>
@font-face{font-family:'Plex';font-weight:700;src:url(data:font/woff2;base64,${font}) format('woff2');}
html,body{margin:0;width:1200px;height:630px;overflow:hidden}
body{background:radial-gradient(90% 120% at 12% 30%,#1d2f6b 0%,#07080c 62%);color:#f8fafc;font-family:'Plex',sans-serif;
  display:flex;align-items:center;gap:64px;padding:0 96px;box-sizing:border-box}
.mark{flex:0 0 300px}
h1{margin:0;font-size:124px;line-height:1.1;font-weight:700}
p{margin:18px 0 0;font-size:52px;color:#38bdf8;font-weight:700}
small{display:block;margin-top:30px;font-size:32px;color:#a6acbb;font-weight:700}
</style></head><body><div class="mark">${logo}</div><div><h1>علم توك</h1><p>اسحب وتعلّم</p><small>فيديوهات تعليمية قصيرة، بدون تسجيل حساب</small></div></body></html>`;

const browser = await chromium.launch(existsSync(PREINSTALLED) ? { executablePath: PREINSTALLED } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const png = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: 1200, height: 630 } });
  writeFileSync(join(root, "public/brand/og-image.png"), png);
  console.log("wrote public/brand/og-image.png", png.length, "bytes");
} finally {
  await browser.close();
}

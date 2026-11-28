// Renders the bundled starter clips that the feed shows (public/demo-media). Every clip has its own layout,
// palette, font and motion, so the feed does not repeat one template. Chromium (Playwright) draws each frame
// from the browser-side renderer in scripts/starter-clips/stage.js, a frame depends only on its time, and
// ffmpeg encodes H.264 without audio. Specs come from src/lib/demo/catalog.json.
// Run with: npm run media:demo   (needs ffmpeg and Playwright's Chromium). ONLY=<slug> renders one clip.
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const catalog = JSON.parse(readFileSync(join(root, "src/lib/demo/catalog.json"), "utf8"));
const stageJs = readFileSync(join(root, "scripts/starter-clips/stage.js"), "utf8");
const outDir = join(root, "public/demo-media");
const PREINSTALLED = "/opt/pw-browsers/chromium";
const W = 1080;
const H = 1920;
const FPS = 30;
const SECONDS = 10;

const CATEGORY_NAMES = {
  science: "العلوم",
  history: "التاريخ",
  geography: "الجغرافيا",
  space: "الفضاء",
  technology: "التقنية",
  ai: "الذكاء الاصطناعي",
  math: "الرياضيات",
  health: "الصحة",
  nature: "الطبيعة",
  general: "معلومات عامة",
};

// Font files come from the @fontsource packages (devDependencies), so nothing is fetched at render time.
const FONT_FILES = {
  plex: {
    family: "Plex",
    faces: [
      [400, "ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2"],
      [700, "ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-700-normal.woff2"],
    ],
  },
  cairo: {
    family: "Cairo",
    faces: [
      [400, "cairo/files/cairo-arabic-400-normal.woff2"],
      [700, "cairo/files/cairo-arabic-700-normal.woff2"],
    ],
  },
  lalezar: { family: "Lalezar", faces: [[400, "lalezar/files/lalezar-arabic-400-normal.woff2"]] },
  reem: {
    family: "Reem",
    faces: [
      [400, "reem-kufi/files/reem-kufi-arabic-400-normal.woff2"],
      [700, "reem-kufi/files/reem-kufi-arabic-700-normal.woff2"],
    ],
  },
};

function fontFaces(keys) {
  return keys
    .flatMap((key) =>
      FONT_FILES[key].faces.map(([weight, file]) => {
        const data = readFileSync(join(root, "node_modules/@fontsource", file)).toString("base64");
        return `@font-face{font-family:'${FONT_FILES[key].family}';font-weight:${weight};src:url(data:font/woff2;base64,${data}) format('woff2');}`;
      }),
    )
    .join("");
}

function pageHtml(spec) {
  const keys = [...new Set([spec.font, "plex"])];
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${fontFaces(keys)}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#000}
#stage{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:'Plex',sans-serif}
#bg,#art,#ui,#fade{position:absolute;left:0;top:0;width:${W}px;height:${H}px}
#ui{pointer-events:none}
#chip{position:absolute;top:120px;left:50%;transform:translateX(-50%);padding:14px 34px;border-radius:999px;font-size:40px;font-weight:700;white-space:nowrap}
#text{position:absolute;left:90px;right:90px;text-align:center}
#head{font-size:104px;line-height:1.22}
#body{font-size:56px;line-height:1.55;margin-top:34px}
#brand{position:absolute;bottom:60px;left:0;right:0;text-align:center;font-size:36px;opacity:.7}
#fade{background:#000}
</style></head><body><div id="stage"><div id="bg"></div><svg id="art" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"></svg><div id="ui"></div><div id="chip"></div><div id="text"><div id="head"></div><div id="body"></div></div><div id="brand">علم توك</div><div id="fade"></div></div><script>${stageJs}</script></body></html>`;
}

const ffmpegArgs = (outFile) => [
  "-hide_banner",
  "-loglevel",
  "error",
  "-y",
  "-f",
  "image2pipe",
  "-framerate",
  String(FPS),
  "-c:v",
  "mjpeg",
  "-i",
  "-",
  "-an",
  "-vf",
  "format=yuv420p",
  "-c:v",
  "libx264",
  "-preset",
  "slow",
  "-tune",
  "animation",
  "-crf",
  "26",
  "-profile:v",
  "high",
  "-level",
  "4.2",
  "-movflags",
  "+faststart",
  outFile,
];

async function renderClip(browser, video) {
  const spec = {
    categoryName: CATEGORY_NAMES[video.categoryId] ?? "معلومات عامة",
    theme: video.visual.theme,
    template: video.visual.template,
    font: video.visual.font,
    layout: video.visual.layout,
    headline: video.visual.headline,
    body: video.visual.body,
    hideHead: video.visual.hideHead === true,
  };
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  try {
    await page.setContent(pageHtml(spec), { waitUntil: "load" });
    await page.evaluate((s) => window.init(s), spec);
    await page.evaluate(() => document.fonts.ready.then(() => true));

    const ff = spawn("ffmpeg", ffmpegArgs(join(outDir, `${video.slug}.mp4`)), { stdio: ["pipe", "ignore", "inherit"] });
    let poster = null;
    for (let i = 0; i < FPS * SECONDS; i++) {
      await page.evaluate((t) => window.frame(t), i / FPS);
      const jpeg = await page.screenshot({ type: "jpeg", quality: 92 });
      if (i === Math.round(1.6 * FPS)) poster = jpeg;
      if (!ff.stdin.write(jpeg)) await once(ff.stdin, "drain");
    }
    ff.stdin.end();
    const [code] = await once(ff, "close");
    if (code !== 0) throw new Error(`ffmpeg failed for ${video.slug} (exit ${code})`);

    execFileSync(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-y", "-f", "mjpeg", "-i", "-", "-vf", "scale=720:1280", "-q:v", "4", join(outDir, `${video.slug}.jpg`)],
      { input: poster },
    );
  } finally {
    await page.close();
  }
}

const only = process.env.ONLY?.trim();
const videos = catalog.videos.filter((video) => !only || video.slug === only);
for (const video of videos) {
  if (video.durationMs !== SECONDS * 1000) throw new Error(`${video.slug}: durationMs must be ${SECONDS * 1000}`);
}
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch(existsSync(PREINSTALLED) ? { executablePath: PREINSTALLED } : {});
try {
  for (const video of videos) {
    const started = Date.now();
    await renderClip(browser, video);
    const probe = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=width,height", "-of", "csv=p=0", join(outDir, `${video.slug}.mp4`)])
      .toString()
      .trim();
    console.log(`${video.slug}: ${probe.replace(/\n/g, " | ")} (${Math.round((Date.now() - started) / 1000)} s)`);
  }
} finally {
  await browser.close();
}

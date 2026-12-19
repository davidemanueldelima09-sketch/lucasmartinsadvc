// Renderiza /estudio/video quadro a quadro e gera MP4 (H.264, 1920×1080, 30 fps).
// Uso: node scripts/render-video.mjs <url-base> <saida.mp4> [segundos] [inicio] [--shots 3,10,18]
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const [base = "http://localhost:3200", out = "nexora.mp4", secArg = "auto", startArg = "0"] = process.argv.slice(2);
const shotsIdx = process.argv.indexOf("--shots");
const shots = shotsIdx > 0 ? process.argv[shotsIdx + 1].split(",").map(Number) : null;
import { readFileSync } from "node:fs";
const TL = JSON.parse(readFileSync(new URL("../src/components/studio/timeline.json", import.meta.url)));
const FPS = Number(process.env.FPS ?? 60);
const SECONDS = secArg === "auto" ? Math.ceil(TL.total * 10) / 10 : Number(secArg), START = Number(startArg);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.clock.install({ time: new Date("2026-11-28T12:00:00Z") });
await page.goto(`${base}/estudio/video?capture=1`, { waitUntil: "load" });
await page.waitForFunction(() => window.__nxReady && document.fonts.status === "loaded", null, { timeout: 60000 });
await page.waitForTimeout(800);
const now = await page.evaluate(() => Date.now());
await page.clock.pauseAt(new Date(now + 200));
await page.evaluate(() => window.dispatchEvent(new Event("nx-start")));
await page.clock.runFor(16);

let elapsed = 0;
const advanceTo = async (ms) => { const d = Math.round(ms) - elapsed; if (d > 0) { await page.clock.runFor(d); elapsed += d; } };

if (shots) {
  for (const s of shots) { await advanceTo(s * 1000); await page.screenshot({ path: out.replace(/\.mp4$/, "") + `-${s}s.png` }); }
  await browser.close();
  process.exit(0);
}

const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
  "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
await advanceTo(START * 1000);
const total = SECONDS * FPS;
const t0 = Date.now();
for (let f = 0; f < total; f++) {
  await advanceTo(START * 1000 + (f * 1000) / FPS);
  const buf = await page.screenshot({ type: "jpeg", quality: 92 });
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  if (f % (FPS * 5) === 0) console.log(`quadro ${f}/${total} · ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
await browser.close();
console.log("pronto:", out);

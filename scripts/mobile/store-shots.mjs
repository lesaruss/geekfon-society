// Store screenshots for the GeekFon Society app (2026-12-29, Path B). Renders the live geekfon.ai pages exactly as the app
// loads them (app user agent "GeekFonApp/1", so app mode is on) and frames them with the app's native chrome: the status bar
// and the native tab bar (Home, Radio, Artists, You; black, white tint, as in ios/App/App/TabHostViewController.swift).
// Usage: node scripts/mobile/store-shots.mjs <outDir> [baseUrl]
// Sizes: iPhone 6.9 inch 1320x2868, iPad 13 inch 2064x2752, Play phone 1080x1920.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";

const out = process.argv[2] || "store-shots";
const base = process.argv[3] || "https://geekfon.ai";
fs.mkdirSync(out, { recursive: true });

const DEVICES = [
  { key: "iphone69", w: 440, h: 956, scale: 3, status: 62, tab: 83, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 GeekFonApp/1" },
  { key: "ipad13", w: 1032, h: 1376, scale: 2, status: 32, tab: 65, ua: "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 GeekFonApp/1" },
  { key: "play", w: 432, h: 768, scale: 2.5, status: 28, tab: 64, ua: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 GeekFonApp/1" },
];

// Shot list: path, which tab is lit, optional action before the capture.
const SHOTS = [
  { name: "1-home", path: "/", tab: 0 },
  { name: "2-artists", path: "/roster", tab: 2 },
  { name: "3-artist", path: "/roxanne", tab: 2 },
  { name: "4-lyrics", path: "/shamanic-resin", tab: 2, scrollTo: "LYRICS" },
  { name: "5-you", path: "/you", tab: 3 },
];

const ICONS = [
  ["Home", '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor"/>'],
  ["Radio", '<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>'],
  ["Artists", '<circle cx="12" cy="8" r="3.2" fill="currentColor"/><circle cx="5.5" cy="9.5" r="2.4" fill="currentColor"/><circle cx="18.5" cy="9.5" r="2.4" fill="currentColor"/><path d="M6.5 20a5.5 5.5 0 0 1 11 0zM1 19a4.5 4.5 0 0 1 6-4.2A7 7 0 0 0 5 19zM23 19a4.5 4.5 0 0 0-6-4.2 7 7 0 0 1 2 4.2z" fill="currentColor"/>'],
  ["You", '<circle cx="12" cy="12" r="9.2" stroke="currentColor" stroke-width="1.8" fill="none"/><circle cx="12" cy="10" r="3.2" fill="currentColor"/><path d="M6.3 18.2a7 7 0 0 1 11.4 0" stroke="currentColor" stroke-width="1.8" fill="none"/>'],
];

function frameHtml(d, shotB64, lit) {
  const tabs = ICONS.map(([label, svg], i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;color:${i === lit ? "#fff" : "#8e8e93"}"><svg width="${d.key === "ipad13" ? 24 : 26}" height="${d.key === "ipad13" ? 24 : 26}" viewBox="0 0 24 24">${svg}</svg><span style="font:600 ${d.key === "ipad13" ? 12 : 10.5}px -apple-system,Helvetica,Arial,sans-serif">${label}</span></div>`).join("");
  const isAndroid = d.key === "play";
  return `<html><body style="margin:0;width:${d.w}px;height:${d.h}px;background:#000;overflow:hidden">
  <div style="height:${d.status}px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 ${isAndroid ? 18 : 34}px ${isAndroid ? 6 : 12}px;box-sizing:border-box;color:#fff;font:600 ${isAndroid ? 13 : 16}px -apple-system,Helvetica,Arial,sans-serif"><span>9:41</span><span style="letter-spacing:2px">${isAndroid ? "▾ ▮" : "•••• ▮"}</span></div>
  <img src="data:image/png;base64,${shotB64}" style="display:block;width:${d.w}px;height:${d.h - d.status - d.tab}px">
  <div style="height:${d.tab}px;border-top:0.5px solid #2c2c2e;display:flex;align-items:flex-start;padding-top:${isAndroid ? 10 : 7}px;box-sizing:border-box">${tabs}</div>
  </body></html>`;
}

const b = await chromium.launch();
for (const d of DEVICES) {
  const ctx = await b.newContext({ viewport: { width: d.w, height: d.h - d.status - d.tab }, deviceScaleFactor: d.scale, userAgent: d.ua, isMobile: d.key !== "ipad13" ? true : true, hasTouch: true });
  // Protected Vercel preview: GF_SHARE=<_vercel_share token> sets the access cookie once per context.
  if (process.env.GF_SHARE) { const q = await ctx.newPage(); await q.goto(base + "/?_vercel_share=" + process.env.GF_SHARE, { timeout: 60000 }).catch(() => {}); await q.close(); }
  const p = await ctx.newPage();
  for (const s of SHOTS) {
    await p.goto(base + s.path, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(3000);
    if (s.scrollTo) await p.evaluate((txt) => { const el = [...document.querySelectorAll("*")].find((e) => e.childElementCount === 0 && e.textContent && e.textContent.trim() === txt); if (el) el.scrollIntoView({ block: "start" }); window.scrollBy(0, -60); }, s.scrollTo);
    await p.waitForTimeout(800);
    const buf = await p.screenshot();
    const fp = await b.newPage({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.scale });
    await fp.setContent(frameHtml(d, buf.toString("base64"), s.tab));
    await fp.screenshot({ path: `${out}/${d.key}-${s.name}.png` });
    await fp.close();
    console.log("shot", d.key, s.name);
  }
  await ctx.close();
}
await b.close();

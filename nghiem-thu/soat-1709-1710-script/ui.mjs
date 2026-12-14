// node ui.mjs <wt> <port> <patch.json> <gen.json|-> <outdir> <engines csv> [mobile]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { createRequire } from "node:module";
const [WT, PORT, PATCH, GEN, OUTD, ENG, MODE] = process.argv.slice(2);
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const { start } = await import(pathToFileURL(path.join(WT, "web/test/serve.mjs")).href);
await start(+PORT + 100);
fs.mkdirSync(OUTD, { recursive: true });
const gen = GEN !== "-" ? JSON.parse(fs.readFileSync(GEN, "utf8")) : null;
let shim = fs.readFileSync(path.join(WT, "web/test/fake-shim.js"), "utf8");
// như API thật: chỉ các trường được hỏi, chỉ dòng có trường `has`
shim = shim.replace("const rows = patch.specstd?.[part];\n    if (!rows) throw { message: \"Không có bản chuẩn ở server thử.\" };\n    return clone(rows);",
  "const rows0 = patch.specstd?.[part];\n    if (!rows0) throw { message: \"Không có bản chuẩn ở server thử.\" };\n    const want = new Set(fields || []); const rows = rows0.filter((r) => !has || (r.fields && Array.isArray(r.fields[has]) && r.fields[has].length)).map((r) => ({ ...r, fields: Object.fromEntries(Object.entries(r.fields).filter(([k]) => want.has(k))) }));\n    return clone(rows);");
if (!shim.includes("rows0")) throw new Error("shim patch miss");
import http from "node:http";
http.createServer((q, r) => {
  const u = new URL(q.url, "http://x").pathname;
  if (u === "/shim.js") { r.writeHead(200, { "content-type": "text/javascript", "cache-control": "no-store" }); return r.end(shim); }
  if (u === "/__test/patch.json") { r.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); return fs.createReadStream(PATCH).pipe(r); }
  const p = http.request({ host: "127.0.0.1", port: +PORT + 100, path: q.url, method: q.method, headers: q.headers }, (pr) => { r.writeHead(pr.statusCode, pr.headers); pr.pipe(r); });
  p.on("error", () => { r.writeHead(502); r.end(); }); q.pipe(p);
}).listen(+PORT, "127.0.0.1");
const mobile = MODE === "mobile";
const br = await chromium.launch();
const ctx = await br.newContext({ baseURL: `http://127.0.0.1:${PORT}`, viewport: mobile ? { width: 375, height: 812 } : { width: 1366, height: 900 }, deviceScaleFactor: 1, ...(mobile ? { hasTouch: true, isMobile: true } : {}) });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await page.route((u) => !/^http:\/\/127\.0\.0\.1:\d+\//.test(u.href), (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
const gpatch = gen ? { specstdGenset: gen.GENSET, specstdPart: gen.PART } : {};
await page.addInitScript((g) => { const x = new XMLHttpRequest(); x.open("GET", "/__test/patch.json", false); x.send(); window.__gbPatch = { ...JSON.parse(x.responseText), ...g }; }, gpatch);
const out = { mode: MODE || "desktop", engines: {}, tomay: [], layout: [], errors };
page.on("requestfailed", (r) => process.stderr.write("REQFAIL " + r.url().slice(0, 100) + " " + r.failure()?.errorText + "\n"));
page.on("request", (r) => { if (process.env.DBG) process.stderr.write("REQ " + r.url().slice(0, 100) + "\n"); });
const t0 = Date.now();
await page.goto("/#dong-co", { waitUntil: "domcontentloaded", timeout: 60000 });
process.stderr.write("goto ok\n");
await page.locator("#catBody [data-catitem]").first().waitFor({ timeout: 240000 });
await page.waitForFunction(() => (window.__gb.specstdMeta || []).join() === "full,head", null, { timeout: 240000 });
out.loadMs = Date.now() - t0;
const overflow = () => page.evaluate(() => { const W = innerWidth, bad = []; for (const el of document.querySelectorAll("#catBody *")) { const r = el.getBoundingClientRect(); if (r.width && r.right > W + 1) { let p = el, inScroll = false; while ((p = p.parentElement)) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) { inScroll = true; break; } } if (!inScroll) bad.push(el.tagName + "." + el.className + ":" + Math.round(r.right)); } } return { sw: document.documentElement.scrollWidth, W, bad: bad.slice(0, 5), nbad: bad.length }; });
const shot = async (name) => page.screenshot({ path: path.join(OUTD, name) });
const engines = ENG ? ENG.split(",").filter(Boolean) : [];
for (const spec of engines) {
  const [key, model] = spec.split("=");
  try {
    { const tg = page.locator("#mdl .filttg"); if (await tg.isVisible() && (await tg.getAttribute("aria-expanded")) === "false") await tg.click(); }
    await page.locator("#catQ").fill(model || key);
    const row = page.locator(`#catBody tr[data-catitem="${key}"]`);
    for (let i = 0; i < 30 && !(await row.count()) && (await page.locator("#catMore").count()); i++) await page.locator("#catMore").click();
    await row.first().click({ timeout: 20000 });
    await page.locator("#catBody h4", { hasText: "Thông số động cơ" }).waitFor({ timeout: 20000 });
    const txt = await page.evaluate(() => { const g = (n) => { const dt = [...document.querySelectorAll("#catBody dt")].find((x) => x.textContent.startsWith(n)); const dd = dt && dt.nextElementSibling; return dd ? dd.textContent.replace(/\s+/g, " ").trim() : null; }; return { power: g("Công suất động cơ"), speed: g("Tốc độ quay"), body: document.querySelector("#catBody").innerText.length }; });
    if (process.env.SHOTDD) {
      const dd = page.locator("#catBody dt", { hasText: "Công suất động cơ" }).first().locator("xpath=following-sibling::dd[1]");
      await dd.evaluate((el) => el.querySelectorAll("details").forEach((d) => { d.open = true; }));
      await dd.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await dd.screenshot({ path: path.join(OUTD, `cong-suat-${key}-${MODE || "desktop"}.png`) });
    }
    const lay = await overflow();
    out.engines[key] = { ...txt, layout: lay }; process.stderr.write("eng " + key + " ok " + (Date.now()-t0) + "\n"); fs.writeFileSync(path.join(OUTD, "ui-" + (MODE || "desktop") + ".json"), JSON.stringify(out, null, 1));
    if (/^(KTA38G5|Y4100|QSZ13G3|NEF67TE2PV|6BT59G2)$/.test(key)) await shot(`dong-co-${key}.png`);
    await page.evaluate(() => history.back());
    await page.locator("#catBody [data-catitem]").first().waitFor({ timeout: 20000 });
  } catch (e) { process.stderr.write("eng " + key + " ERR " + String(e.message).slice(0,80) + "\n"); out.engines[key] = { error: String(e.message).slice(0, 200) }; try { await page.goto("/#dong-co", { waitUntil: "domcontentloaded", timeout: 180000 }); await page.locator("#catBody [data-catitem]").first().waitFor({ timeout: 120000 }); } catch {} }
}

if (gen) {
  await page.goto("/#to-may", { waitUntil: "domcontentloaded" });
  await page.locator("#catList tr[data-catitem]").first().waitFor({ timeout: 240000 });
  const tg = page.locator("#mdl .filttg");
  const rowsInfo = await page.evaluate(() => 0);
  if (process.env.DBG2) { process.stderr.write(JSON.stringify(await page.evaluate(() => ({ sup: !!document.querySelector("#gsSup"), supOpts: document.querySelector("#gsSup")?.options.length, q: !!document.querySelector("#gsQ"), vis: document.querySelector("#gsSup")?.offsetParent !== null, filt: [...document.querySelectorAll("[id^=gs]")].map((x) => x.id + ":" + (x.offsetParent !== null)).join(",") }))) + "\n"); }
  for (const g of gen.picked) {
    try {
      if (await tg.isVisible() && (await tg.getAttribute("aria-expanded")) === "false") await tg.click();
      await page.locator("#gsSup").selectOption(g.sid);
      await page.locator("#gsQ").fill(g.model);
      await page.locator(`#catList tr[data-catitem="${g.id}"] .hlname`).first().click({ timeout: 20000 });
      await page.locator("#catBody .tmkv").first().waitFor({ timeout: 20000 });
      await page.waitForTimeout(400);
      const info = await page.evaluate(() => { const t = document.querySelector("#catBody"); const txt = t.innerText; const dd = [...t.querySelectorAll("dt")].filter((x) => /Công suất cơ|Công suất \(HP|Tốc độ/.test(x.textContent)).map((x) => x.textContent.trim() + " = " + (x.nextElementSibling ? x.nextElementSibling.textContent.replace(/\s+/g, " ").trim() : "")); return { len: txt.length, dd }; });
      const lay = await overflow();
      out.tomay.push({ ...g, ...info, layout: lay }); process.stderr.write("tomay " + g.id + " ok\n"); fs.writeFileSync(path.join(OUTD, "ui-" + (MODE || "desktop") + ".json"), JSON.stringify(out, null, 1));
      if (out.tomay.length <= 3) await shot(`to-may-${out.tomay.length}.png`);
      await page.evaluate(() => history.back());
      await page.locator("#catList tr[data-catitem]").first().waitFor({ timeout: 20000 });
    } catch (e) { process.stderr.write("tomay " + g.id + " ERR " + String(e.message).slice(0,80) + "\n"); out.tomay.push({ ...g, error: String(e.message).slice(0, 200) }); try { await page.goto("/#to-may", { waitUntil: "domcontentloaded" }); await page.locator("#catList tr[data-catitem]").first().waitFor({ timeout: 120000 }); } catch {} }
  }
  out.tomayCount = await page.evaluate(() => 0);
}

fs.writeFileSync(path.join(OUTD, "ui-" + (MODE || "desktop") + ".json"), JSON.stringify(out, null, 1));
console.log("done", Object.keys(out.engines).length, "errors", errors.length, errors.slice(0, 5));
await br.close(); process.exit(0);

// Soát độc lập #1792 (phiên soát, KHÔNG commit). Chạy trên cả main và PR: ghi JSON kết quả vào $SOAT_OUT.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.env.SOAT_OUT, TAG = process.env.SOAT_TAG;
fs.mkdirSync(OUT, { recursive: true });
const CN = path.join(HERE, "..", "..", "suppliers", "cn");
const SUPS = fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(CN, f), "utf8")));
let seedStr = null;
const seedOf = () => seedStr ||= (() => { const s = JSON.parse(fs.readFileSync(path.join(HERE, "fixtures", "seed.json"), "utf8")); s.colls.supplier = Object.fromEntries(SUPS.map((d) => [d.id, d])); return JSON.stringify(s); })();
const save = (n, o) => fs.writeFileSync(path.join(OUT, `${TAG}-${n}.json`), JSON.stringify(o, null, 1));

async function open(page, w, theme) {
  await page.route("**/__test/seed.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: seedOf() }));
  await page.setViewportSize({ width: w, height: w < 700 ? 800 : 1000 });
  await page.goto("/#dong-co");
  await expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 180000 });
  if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  else await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  await openFilter(page);
}
// Own clip detector: canvas text width vs clientWidth for inputs; probe select for every option of every select; scroll overflow.
const clip = (page) => page.evaluate(() => {
  const root = document.querySelector("#catBody .lkfilt"), out = [];
  const de = document.documentElement;
  if (de.scrollWidth > de.clientWidth + 1) out.push("page scrolls horizontally");
  const probe = document.createElement("select"); probe.style.cssText = "position:absolute;left:-9999px;width:auto;max-width:none;min-width:0;flex:none";
  document.body.appendChild(probe);
  const cv = document.createElement("canvas").getContext("2d");
  const kids = [...root.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  for (const e of kids) {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    if (e.tagName === "SELECT") {
      for (const p of ["font", "letterSpacing", "paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth", "boxSizing", "appearance", "textTransform"]) probe.style[p] = cs[p];
      for (const o of [e.selectedOptions[0]].filter(Boolean)) {
        probe.innerHTML = ""; probe.appendChild(new Option(o.text, "x"));
        const need = probe.getBoundingClientRect().width;
        if (need > r.width + 0.5) out.push(`select#${e.id} option "${o.text}" need ${need.toFixed(1)} have ${r.width.toFixed(1)}`);
      }
    } else if (e.tagName === "INPUT") {
      cv.font = cs.font; const t = e.value || e.placeholder || "";
      const inner = e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (t && cv.measureText(t).width > inner + 0.5) out.push(`input#${e.id} "${t}" ${cv.measureText(t).width.toFixed(1)}>${inner.toFixed(1)}`);
    } else if (e.scrollWidth > e.clientWidth + 1 && e.textContent.trim() && cs.display !== "inline") out.push(`${e.tagName}#${e.id || e.className} "${e.textContent.trim().slice(0, 30)}" scroll ${e.scrollWidth}>${e.clientWidth}`);
  }
  probe.remove();
  // overlaps of the direct children of the filter block
  const ch = [...root.children].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map((e) => ({ id: e.id || e.className, r: e.getBoundingClientRect() }));
  for (let i = 0; i < ch.length; i++) for (let j = i + 1; j < ch.length; j++) { const a = ch[i].r, b = ch[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(`overlap ${ch[i].id} / ${ch[j].id}`); }
  const rr = root.getBoundingClientRect();
  for (const c of ch) if (c.r.right > rr.right + 1 || c.r.left < rr.left - 1) out.push(`outside block ${c.id}`);
  // lines: cluster by vertical centre
  const mids = ch.map((c) => c.r.top + c.r.height / 2).sort((a, b) => a - b);
  const lines = mids.filter((m, i) => i === 0 || m - mids[i - 1] > 6).length;
  return { out, lines, n: ch.length, ids: ch.map((c) => c.id) };
});

const widths = [[1280, "dark"], [1280, "light"], [1440, "dark"], [1440, "light"], [1920, "dark"], [1920, "light"], [390, "dark"], [360, "dark"], [390, "light"]];
for (const [w, theme] of widths) {
  test(`layout ${w} ${theme}`, async ({ page }) => {
    test.setTimeout(300000);
    await open(page, w, theme);
    const res = { w, theme, default: await clip(page) };
    if (TAG === "pr") {
      res.useOptions = await page.locator("#catUse option").allTextContents();
      for (const v of ["marine", "generator", ""]) {
        await page.selectOption("#catUse", v); await page.waitForTimeout(400);
        res["use_" + (v || "all")] = await clip(page);
        res["pos_" + (v || "all")] = await page.evaluate(() => [...document.querySelectorAll("#catBody .lkfilt > *")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => [e.id || e.className, Math.round(e.getBoundingClientRect().left), Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().width)]));
        await page.screenshot({ path: path.join(OUT, `${TAG}-${w}-${theme}-${v || "all"}.png`), clip: await page.locator("#catBody .lkfilt").boundingBox() });
      }
      await page.selectOption("#catUse", "marine");
    }
    save(`layout-${w}-${theme}`, res);
  });
}

// Existing filters: result counts for each single option of each old select + a few searches, compared main <-> PR.
test("kết quả lọc cũ", async ({ page }) => {
  test.setTimeout(900000);
  await open(page, 1440, "dark");
  const count = async () => (await page.locator("#catCount").textContent()).trim();
  const firstRows = async () => page.locator("#catList tr[data-catitem]").evaluateAll((r) => r.slice(0, 8).map((x) => x.innerText.split("\n")[0]));
  const res = { total: await count(), first: await firstRows(), cases: {} };
  const ids = await page.locator("#catBody .lkfilt select").evaluateAll((s) => s.map((x) => x.id).filter((i) => i !== "catUse"));
  res.selectIds = ids;
  for (const id of ids) {
    const opts = await page.locator(`#${id} option`).evaluateAll((o) => o.map((x) => [x.value, x.text]));
    for (const [i, [v, t]] of opts.entries()) {
      if (!v || i > 12) continue;
      await page.selectOption(`#${id}`, v); await page.waitForTimeout(150);
      res.cases[`${id}=${v}`] = { count: await count(), first: await firstRows() };
      if (await page.locator("#catClear").isVisible()) await page.click("#catClear");
      await page.waitForTimeout(100);
    }
  }
  for (const q of ["6BT", "Cummins", "QSK", "marine", "WP4", "403"]) {
    await page.fill("#catQ", q); await page.waitForTimeout(250);
    res.cases["q=" + q] = { count: await count(), first: await firstRows() };
    await page.fill("#catQ", "");
  }
  save("old-filters", res);
});

test("đếm lọc Loại", async ({ page }) => {
  test.setTimeout(300000);
  await open(page, 1440, "dark");
  const count = async () => (await page.locator("#catCount").textContent()).trim();
  const res = { default: await count(), useVal: await page.locator("#catUse").inputValue() };
  for (const v of ["marine", "generator", ""]) { await page.selectOption("#catUse", v); await page.waitForTimeout(500); res[v || "all"] = await count(); }
  // combo: Tàu + Hãng Weichai, rồi Xoá lọc
  await page.selectOption("#catUse", "marine"); await page.selectOption("#catMake", "Weichai"); await page.waitForTimeout(400); res.marineWeichai = await count();
  const wmarine = await page.locator("#catList tr[data-catitem]").count();
  await page.click("#catClear"); await page.waitForTimeout(300); res.afterClear = await count(); res.useAfterClear = await page.locator("#catUse").inputValue();
  // mặc định khi đổi tab rồi quay lại
  await page.selectOption("#catUse", "marine");
  save("count", res);
});

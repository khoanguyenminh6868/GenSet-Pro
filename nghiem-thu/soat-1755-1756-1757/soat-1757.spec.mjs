// Soát độc lập #1757 (không commit): (A) kết quả lọc của từng giá trị của từng ô, ghi ra JSON để so trước ↔ sau; (B) thứ tự ô theo bề rộng, sáng + tối.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CN = path.join(HERE, "..", "..", "suppliers", "cn");
const OUT = process.env.SOAT_OUT || "/tmp/soat-out";
let realSeed = null;
const seedOf = () => {
  if (realSeed) return realSeed;
  const seed = JSON.parse(fs.readFileSync(path.join(HERE, "fixtures", "seed.json"), "utf8"));
  seed.colls.supplier = Object.fromEntries(fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => { const d = JSON.parse(fs.readFileSync(path.join(CN, f), "utf8")); return [d.id, d]; }));
  return (realSeed = JSON.stringify(seed));
};
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 120000 });
async function openReal(page, w, theme) {
  await page.route("**/__test/seed.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: seedOf() }));
  await page.setViewportSize({ width: w, height: w < 700 ? 800 : 1000 });
  await page.goto("/#dong-co");
  await ready(page);
  if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  await openFilter(page);
}
const keysOf = async (page) => (await page.locator("#catList tr[data-catitem]").evaluateAll((rs) => rs.map((r) => r.dataset.catitem)));

test("A: kết quả lọc của mọi lựa chọn của mọi ô chọn + vài giá trị ô số", async ({ page }) => {
  test.setTimeout(1500000);
  await openReal(page, 1366, "dark");
  const res = { ids: await page.locator("#catFilt [id]").evaluateAll((xs) => xs.map((x) => x.id)), sel: {}, num: {} };
  const sels = await page.locator("#catFilt select").evaluateAll((xs) => xs.map((x) => ({ id: x.id, opts: [...x.options].map((o) => [o.value, o.text]) })));
  const snap = async () => ({ count: await page.locator("#catCount").innerText(), keys: (await keysOf(page)).join(",") });
  res.base = await snap();
  for (const s of sels) {
    res.sel[s.id] = {};
    for (const [v, t] of s.opts) {
      await page.selectOption("#" + s.id, v);
      await page.waitForTimeout(60);
      res.sel[s.id][v + "|" + t] = await snap();
    }
    await page.selectOption("#" + s.id, s.opts[0][0]);
    await page.waitForTimeout(60);
  }
  for (const [id, vals] of Object.entries({ catQ: ["cummins", "perkins", "4BT", "xyz-không-có"], catPower: ["50", "500", "2000"], catComprFrom: ["14", "17"], catPowFrom: ["100", "1000"] })) {
    res.num[id] = {};
    for (const v of vals) { await page.fill("#" + id, v); await page.waitForTimeout(150); res.num[id][v] = await snap(); }
    await page.fill("#" + id, ""); await page.waitForTimeout(100);
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "loc.json"), JSON.stringify(res, null, 1));
});

for (const w of [360, 390, 768, 1024, 1366, 1920]) for (const theme of ["dark", "light"]) {
  test(`B: thứ tự ô ${w} px ${theme}`, async ({ page }) => {
    test.setTimeout(300000);
    await openReal(page, w, theme);
    const info = await page.evaluate(() => {
      const kids = [...document.querySelector(".lkfilt").children].filter((x) => x.id);
      return kids.map((el) => { const r = el.getBoundingClientRect(); return { id: el.id, y: Math.round(r.top), x: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height), vis: r.width > 0 && r.height > 0 }; });
    });
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, `pos-${w}-${theme}.json`), JSON.stringify(info));
    await page.locator("#catFilt").screenshot({ path: path.join(OUT, `loc-${w}-${theme}.png`) });
    expect(info.every((i) => i.vis)).toBe(true);
  });
}

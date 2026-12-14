// SOÁT ĐỘC LẬP (tạm, không commit): mở nhiều động cơ của dữ liệu THẬT, ghi chữ phần "Thông số động cơ" + đếm câu "Không có thông tin chính thức" / "chưa hiện được số của tờ".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const OUT = process.env.SOAT_OUT || "/tmp";
const KEYS = (process.env.SOAT_KEYS || "403D15G,YC12VTD1350D32,4M06G10D0/S,DP086CB,S12A2PTA,TAD1352GE,20M33G2750/5,LP625EG3,QSB7G5,1706JE93TAG1,WP7D185E310,S12UPTA").split(",");
const CN = path.join(ROOT, "suppliers", "cn");
const SUP = Object.fromEntries(fs.readdirSync(CN).filter((f) => f.endsWith(".json")).map((f) => { const s = JSON.parse(fs.readFileSync(path.join(CN, f), "utf8")); return [s.id, s]; }));
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { rowOf, partDocOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
const ALL = standardOf(Object.values(SUP).filter((s) => s && s.status !== "incomplete")).filter((d) => d.part === "engine");
const apiRow = (d) => ({ ...rowOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, ...Object.fromEntries(Object.keys(d.fields).map((f) => [`f_${f}`, d.fields[f]])) }, Object.keys(d.fields), false, true), ...(d.makers ? { makers: d.makers, makerKeys: d.makerKeys || [] } : {}) });
const ENG = ALL.map(apiRow);
const PART = Object.fromEntries(ALL.filter((d) => KEYS.includes(d.key)).map((d) => [d.id, partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, "engine", d.key)]));
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 120000 });
const loaded = (page) => expect.poll(async () => (await page.evaluate(() => window.__gb.specstdMeta || [])).join(), { timeout: 120000 }).toBe("full,head");

test.use({ patch: { colls: { supplier: SUP }, specstd: { engine: ENG }, specstdPart: PART } });
test("nhiều động cơ", async ({ page }) => {
  test.setTimeout(900000);
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/#dong-co");
  await ready(page); await loaded(page);
  const res = {};
  for (const key of KEYS) {
    const model = ALL.find((d) => d.key === key)?.model || key;
    try {
      await page.locator("#catBody #catQ").fill(model);
      await page.locator(`#catBody tr[data-catitem="${key}"]`).first().click({ timeout: 30000 });
      const h4 = page.locator("#catBody h4", { hasText: "Thông số động cơ" });
      await expect(h4).toBeVisible({ timeout: 60000 });
      await page.waitForTimeout(1200);
      const txt = await page.locator("#catBody").innerText();
      const i = txt.indexOf("Thông số động cơ");
      res[key] = { text: txt.slice(i), mkno: await page.locator("#catBody .mkno").count(), mkhid: await page.locator("#catBody .mkhid").count(), mkval: await page.locator("#catBody .mkval").count() };
      await page.locator("#catBody h4", { hasText: "Thông số động cơ" }).scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(OUT, `multi-${key.replace(/[^A-Za-z0-9]/g, "_")}.png`) });
    } catch (e) { res[key] = { error: String(e).slice(0, 300) }; }
    await page.goBack().catch(() => {});
    await page.goto("/#dong-co"); await ready(page);
  }
  fs.writeFileSync(path.join(OUT, "multi.json"), JSON.stringify(res, null, 1));
});

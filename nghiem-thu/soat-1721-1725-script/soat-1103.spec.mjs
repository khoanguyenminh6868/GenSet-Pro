// SOÁT ĐỘC LẬP (tạm, không commit): màn Thông số động cơ 1103A-33TG1 trên dữ liệu THẬT đủ 438 NCC + bản chuẩn đủ 6.953 động cơ.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const OUT = process.env.SOAT_OUT || "/tmp";
const CN = path.join(ROOT, "suppliers", "cn");
const SUP = Object.fromEntries(fs.readdirSync(CN).filter((f) => f.endsWith(".json")).map((f) => { const s = JSON.parse(fs.readFileSync(path.join(CN, f), "utf8")); return [s.id, s]; }));
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { rowOf, partDocOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
const ALL = standardOf(Object.values(SUP).filter((s) => s && s.status !== "incomplete")).filter((d) => d.part === "engine");
const apiRow = (d) => ({ ...rowOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, ...Object.fromEntries(Object.keys(d.fields).map((f) => [`f_${f}`, d.fields[f]])) }, Object.keys(d.fields), false, true), ...(d.makers ? { makers: d.makers, makerKeys: d.makerKeys || [] } : {}) });
const ENG = ALL.map(apiRow);
const PART = Object.fromEntries(ALL.filter((d) => d.key === "1103A33TG1").map((d) => [d.id, partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, "engine", d.key)]));
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 120000 });
const loaded = (page) => expect.poll(async () => (await page.evaluate(() => window.__gb.specstdMeta || [])).join(), { timeout: 120000 }).toBe("full,head");

test.use({ patch: { colls: { supplier: SUP }, specstd: { engine: ENG }, specstdPart: PART } });
for (const [w, h] of [[1366, 900], [375, 800]]) test(`1103A-33TG1 ${w}`, async ({ page }) => {
  test.setTimeout(600000);
  await page.setViewportSize({ width: w, height: h });
  await page.goto("/#dong-co");
  await ready(page); await loaded(page);
  if (!(await page.locator("#catBody #catQ").isVisible())) await page.locator("#catBody", {}).getByText("Bộ lọc").first().click().catch(() => {});
  await page.locator("#catBody #catQ").fill("1103A-33TG1");
  await page.locator('#catBody tr[data-catitem="1103A33TG1"]').first().click();
  const h4 = page.locator("#catBody h4", { hasText: "Thông số động cơ" });
  await expect(h4).toBeVisible({ timeout: 120000 });
  await page.waitForTimeout(1500);
  const txt = await page.locator("#catBody").innerText();
  fs.writeFileSync(path.join(OUT, `1103A33TG1-chu-${w}.txt`), txt);
  await h4.scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(OUT, `1103A33TG1-${w}.png`), fullPage: false });
  await page.locator("#catBody").screenshot({ path: path.join(OUT, `1103A33TG1-${w}-full.png`) });
  const nops = await page.locator("#catBody .mkno, #catBody .mkhid").allInnerTexts();
  fs.writeFileSync(path.join(OUT, `1103A33TG1-mkno-${w}.txt`), JSON.stringify(nops, null, 1));
});

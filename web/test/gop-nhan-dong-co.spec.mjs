// gop-nhan-dong-co (Khoa 15/12/2026 đáp C2 soát #1696: "làm gộp nhãn luôn"): mục "Thông số động cơ" gộp CÙNG một số hãng ghi "kWm" và
// "kW" net cùng mức thành một ô (GenbidToMay.mkPowerMerge), chữ từng tờ ở ghi chú. Hồ sơ THẬT perkins.json + bản chuẩn THẬT (như
// so-hang-con-thieu.spec.mjs). Không ô nào bị cắt / mất chữ ở 360–1920 px (bộ nhớ giao-dien-khong-mat-chu): 2806C-E18TAG3 (8 ô số hãng,
// gộp lẫn riêng) mọi bề rộng; 5008C-E30TAG5 có ghi chú gộp dài nhất của mọi động cơ (163 ký tự, quét nghiem-thu/gop-nhan-dong-co.tsv) ở
// 360 px. Điều kiện trùng của một số hãng đã hợp thành một chuỗi (so-hang-tiep E, #1742) trước khi gộp ô.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const EXTRA = { perkins: JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", "perkins.json"), "utf8")) };
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { rowOf, partDocOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
const ALL = standardOf([...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)]).filter((d) => d.part === "engine");
const apiRow = (d) => ({ ...rowOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, ...Object.fromEntries(Object.keys(d.fields).map((f) => [`f_${f}`, d.fields[f]])) }, Object.keys(d.fields), false, true), ...(d.makers ? { makers: d.makers, makerKeys: d.makerKeys } : {}) });
const ENG = ALL.map(apiRow);
const PART = Object.fromEntries(ALL.map((d) => [d.id, partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, "engine", d.key)]));
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const loaded = (page) => expect.poll(async () => (await page.evaluate(() => window.__gb.specstdMeta || [])).join(), { timeout: 60000 }).toBe("full,head");
const dd = (page, label) => page.locator("#catBody dt", { hasText: label }).first().locator("xpath=following-sibling::dd[1]");

async function open(page, model, key) {
  await page.goto("/#dong-co");
  await ready(page);
  await loaded(page);
  if (!(await page.locator("#catBody #catQ").isVisible())) await openFilter(page);
  await page.locator("#catBody #catQ").fill(model);
  // 360 px: khung lọc đang mở (#catFilt.open) đè lên dòng bảng (có từ trước PR này, ghi ở nghiem-thu/gop-nhan-dong-co.md) → bấm bằng sự kiện.
  await page.locator(`#catBody tr[data-catitem="${key}"]`).first().dispatchEvent("click");
  await expect(page.locator("#catBody h4", { hasText: "Thông số động cơ" })).toBeVisible({ timeout: 60000 });
}
// Mọi ô số hãng của mục: chữ không tràn khỏi ô, ô không tràn khỏi khung, trang không cuộn ngang.
const noCut = (page) => page.evaluate(() => {
  const bad = [];
  for (const el of document.querySelectorAll("#catBody .mkval, #catBody .mkval *, #catBody dl.kvd dt, #catBody dl.kvd dd")) {
    const cs = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== "visible") bad.push(`${el.className || el.tagName}: tràn ${el.scrollWidth}>${el.clientWidth}`);
    if (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth) bad.push(`${el.className || el.tagName}: cắt …`);
    const r = el.getBoundingClientRect(), p = el.closest("dd")?.getBoundingClientRect();
    if (p && el.tagName !== "DD" && r.width && (r.right > p.right + 1 || r.left < p.left - 1)) bad.push(`${el.className || el.tagName}: ra ngoài ô`);
  }
  if (document.documentElement.scrollWidth > window.innerWidth) bad.push("trang cuộn ngang");
  return bad;
});

test.describe("gộp nhãn công suất (dữ liệu thật Perkins)", () => {
  test.use({ patch: { colls: { supplier: EXTRA }, specstd: { engine: ENG }, specstdPart: PART } });
  for (const [w, h] of [[360, 780], [375, 800], [768, 1000], [1024, 800], [1366, 900], [1920, 1080]]) test(`2806C-E18TAG3: 4 ô gộp + 4 ô gross riêng, đủ chữ, không cắt (${w} px)`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: w, height: h });
    await open(page, "2806C-E18TAG3", "2806CE18TAG3");
    const pow = dd(page, "Công suất động cơ");
    await expect(pow.locator(".mkval b")).toHaveText(["522 kWm", "540 kW", "565 kWm", "584 kW", "592 kWm", "618 kW", "652 kWm", "678 kW"]);
    await expect(pow.locator(".mkval").nth(6)).toContainText("cùng số, tờ hãng ghi: 652 kWm (dự phòng (standby), 1800 rpm, 60 Hz, công suất net); 652 kW (dự phòng (standby), 1800 rpm, 60 Hz, công suất net)");
    // Ô không gộp: điều kiện mỗi bộ một dòng như mọi ô (tach-dieu-kien, mkNote); ô gộp giữ ghi chú một dòng (Khoa 15/12/2026).
    await expect(pow.locator(".mkval").nth(1).locator(".mkconds > div")).toHaveText(["liên tục (prime) · 1500 rpm · công suất gross"]);
    await expect(pow.locator(".mkval").nth(6).locator(".mkconds")).toHaveCount(0);
    expect(await noCut(page)).toEqual([]);
  });
  test("5008C-E30TAG5: ghi chú gộp dài nhất (1053 kWm), 360 px không cắt chữ", async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: 360, height: 780 });
    await open(page, "5008C-E30TAG5", "5008CE30TAG5");
    const pow = dd(page, "Công suất động cơ");
    await expect(pow.locator(".mkval", { hasText: "1053 kWm" })).toContainText("cùng số, tờ hãng ghi: 1053 kWm (dự phòng (standby), 1800 rpm, 60 Hz, công suất net); 1053 kW (dự phòng (standby), 1800 rpm, 60 Hz, công suất net)");
    expect(await noCut(page)).toEqual([]);
  });
  test("1103A-33TG1: 41 kWm + 41 kW net cùng mức → một ô; 360 px không cắt chữ", async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: 360, height: 780 });
    await open(page, "1103A-33TG1", "1103A33TG1");
    const pow = dd(page, "Công suất động cơ");
    await expect(pow.locator(".mkval b")).toHaveText(["41 kWm", "46 kWm", "49 kWm", "54 kWm"]);
    await expect(pow.locator(".mkval").first()).toContainText("41 kWm (liên tục (prime), 50 Hz); 41 kW (liên tục (prime), 1500 rpm, công suất net)");
    expect(await noCut(page)).toEqual([]);
  });
});

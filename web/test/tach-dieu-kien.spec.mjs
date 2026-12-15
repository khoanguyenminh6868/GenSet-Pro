// tach-dieu-kien (Khoa 15/12/2026, C1 của cau-hoi/sua-1742): mục "Thông số động cơ" của Danh mục — một số công suất mà các mục ghi
// với từ HAI bộ điều kiện thì mỗi bộ một dòng (các phần trong bộ nối " · ", chữ từng phần giữ nguyên), ở cả phần số hãng (catEngSplit)
// lẫn phần số NCC (catStdValueHtml). Hồ sơ THẬT volvo-penta.json + baudouin.json + tecnogen.json (NCC bán TAD840GE-B), bản chuẩn THẬT (standardOf, cắt như api/specstd.js
// sup=1): TAD840GE-B 194 kWm (hai bộ), 6M33G2D0/S 633 kWm (bốn bộ, ô dài nhất của phần hãng). 360–1920 px, sáng + tối: không ô nào
// tràn / cắt chữ, trang không cuộn ngang. Ảnh nghiệm thu: SHOT_DIR=<thư mục> (ca "chụp" chạy được cả trên main để có ảnh trước).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const EXTRA = Object.fromEntries(["volvo-penta", "baudouin", "tecnogen"].map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8"))]));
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
  // Lần mở thứ hai trong cùng ca: cùng URL "#dong-co" không tải lại trang (chi tiết cũ còn mở) → rời trang trước.
  if (page.url() !== "about:blank") await page.goto("about:blank");
  await page.goto("/#dong-co");
  await ready(page);
  await loaded(page);
  if (!(await page.locator("#catBody #catQ").isVisible())) await openFilter(page);
  await page.locator("#catBody #catQ").fill(model);
  await page.locator(`#catBody tr[data-catitem="${key}"]`).first().click();
  await expect(page.locator("#catBody h4", { hasText: "Thông số động cơ" })).toBeVisible({ timeout: 60000 });
}
const CASES = [
  { model: "TAD840GE-B", key: "TAD840GEB", value: "194 kWm", lines: ["dự phòng (standby) · 1500 rpm · 50 Hz · công suất net", "liên tục (prime) · 1800 rpm · 60 Hz · công suất net"] },
  { model: "6M33G2D0/S", key: "6M33G2D0/S", value: "633 kWm", lines: ["dự phòng (standby) · 1500 rpm · 50 Hz · công suất gross", "dự phòng (standby) · 1500 rpm · công suất gross", "dự phòng (standby) · 1800 rpm · 60 Hz · công suất gross", "dự phòng (standby) · 1800 rpm · công suất gross"] },
];
const WIDTHS = [360, 375, 390, 768, 1024, 1366, 1920];
// Mọi phần tử chữ của mục Thông số động cơ: chữ không bị cắt (scrollWidth ≤ clientWidth), khung cuộn không tràn ngang.
const clipped = (page) => page.evaluate(() => {
  const bad = [];
  for (const el of document.querySelectorAll("#catBody dd .mkval, #catBody dd .mkconds, #catBody dd .mkconds > div, #catBody dd .ctlfoldb > div")) {
    if (!el.getClientRects().length) continue;
    if (el.scrollWidth > el.clientWidth + 1) bad.push(`${el.className || el.tagName}: ${el.textContent.slice(0, 60)}`);
  }
  for (const el of document.querySelectorAll(".mscroll")) if (el.scrollWidth > el.clientWidth + 1) bad.push(`.mscroll ${el.scrollWidth} > ${el.clientWidth}`);
  if (document.documentElement.scrollWidth > window.innerWidth + 1) bad.push(`trang ${document.documentElement.scrollWidth} > ${window.innerWidth}`);
  return bad;
});

test.use({ patch: { colls: { supplier: EXTRA }, specstd: { engine: ENG }, specstdPart: PART }, ...(process.env.SHOT_DIR ? { deviceScaleFactor: 2 } : {}) });

for (const c of CASES) test(`${c.model} ${c.value}: số hãng có ${c.lines.length} bộ điều kiện → mỗi bộ một dòng, chữ nguyên văn; không còn chuỗi nối dấu phẩy`, async ({ page }) => {
  test.setTimeout(180000);
  await open(page, c.model, c.key);
  const v = dd(page, "Công suất động cơ").locator(".mkval", { hasText: c.value }).first();
  await expect(v).toContainText("số của hãng");
  await expect(v).toContainText("điều kiện:)");
  await expect(v.locator(".mkconds > div")).toHaveText(c.lines);
  // Không còn bộ nọ nối bộ kia bằng ", " trong ngoặc.
  await expect(v.locator("span.muted")).not.toContainText("rpm");
});

test("phần số NCC: số có nhiều bộ điều kiện cũng mỗi bộ một dòng, kèm số NCC từng bộ; một bộ thì giữ trong ngoặc như trước", async ({ page }) => {
  test.setTimeout(180000);
  await open(page, "TAD840GE-B", "TAD840GEB");
  const fold = dd(page, "Công suất động cơ").locator("details.nccfold");
  await fold.locator("summary").click();
  const rows = fold.locator(".ctlfoldb > div");
  const n = await rows.count();
  let multi = 0, single = 0;
  for (let i = 0; i < n; i++) {
    const r = rows.nth(i), lines = await r.locator(".mkconds > div").allTextContents(), head = await r.locator("span.muted").first().textContent();
    if (lines.length) { multi++; expect(lines.length).toBeGreaterThanOrEqual(2); for (const l of lines) expect(l).toMatch(/\(\d+\)$/); expect(head).toMatch(/điều kiện nguồn ghi:\)$/); }
    else if (/điều kiện nguồn ghi: /.test(head)) { single++; expect(head).not.toMatch(/\), /); }
  }
  expect(multi + single).toBeGreaterThan(0);
});

for (const theme of ["dark", "light"]) for (const w of WIDTHS) test(`${theme === "dark" ? "tối" : "sáng"} ${w} px: không ô nào tràn / cắt chữ, không cuộn ngang`, async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: w, height: 900 });
  for (const c of CASES) {
    await open(page, c.model, c.key);
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    for (const f of await page.locator("#catBody dd details.nccfold summary").all()) await f.click();
    expect(await clipped(page)).toEqual([]);
    const v = dd(page, "Công suất động cơ").locator(".mkval", { hasText: c.value }).first();
    // Mỗi dòng điều kiện nằm dưới số (không chung dòng với số in đậm).
    const [b, l] = await Promise.all([v.locator("b").boundingBox(), v.locator(".mkconds > div").first().boundingBox()]);
    expect(l.y).toBeGreaterThan(b.y + b.height - 2);
  }
});

// Ảnh trước / sau (không kiểm gì: chạy được trên main). SHOT_DIR=<thư mục> SHOT_TAG=truoc|sau.
test("chụp", async ({ page }) => {
  test.skip(!process.env.SHOT_DIR, "chỉ khi chụp ảnh nghiệm thu");
  test.setTimeout(600000);
  for (const theme of ["dark", "light"]) for (const w of [360, 768, 1920]) {
    await page.setViewportSize({ width: w, height: 1400 });
    await open(page, "TAD840GE-B", "TAD840GEB");
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    const pw = dd(page, "Công suất động cơ");
    await pw.scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await pw.screenshot({ path: `${process.env.SHOT_DIR}/${process.env.SHOT_TAG || "sau"}-TAD840GE-B-${theme}-${w}.png` });
  }
});

// Tab "Tổ máy" của Danh mục và mục Tổ máy của hồ sơ NCC (tab-to-may, Khoa duyệt 12/12/2026; web/to-may.js).
// Dữ liệu: dữ liệu mẫu + ba hồ sơ thật (awt-aiweite: kích thước / khối lượng bản trần + bản vỏ; biao-xiamen: dải chỉnh điện áp;
// superwatt-swt: bảng không ghi mã động cơ). Bản chuẩn giả = standardOf THẬT của đúng các NCC trên trang, cắt như api/specstd.js
// (gensetModelOf), nên số trên màn được so với bản chuẩn từng mục. TM_SHOT=<thư mục> thì chụp ảnh máy tính / điện thoại, sáng / tối.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openApp, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const IDS = ["awt-aiweite", "biao-xiamen", "superwatt-swt"];
const EXTRA = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8"))]));
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { gensetModelOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
await import(pathToFileURL(path.join(ROOT, "web", "to-may.js")).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const SUPS = [...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)];
const DOCS = standardOf(SUPS).filter((d) => d.part === "genset");
const GENSET = Object.fromEntries(DOCS.map((d) => [d.supplierId, Object.fromEntries(Object.entries(d.models).map(([k, m]) => [k, gensetModelOf({ id: d.id, hash: d.hash }, m, k, "model")]))]));
// Danh sách như trang dựng (catalog.js build trên mọi NCC của trang, theo thứ tự tên như supAll).
const ROWS = TM.indexOf(CAT.build(SUPS.filter((s) => s.status !== "incomplete")), CAT.gensetKeyOf);
const SHOT = process.env.TM_SHOT;
const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, name), fullPage: false }); } };

test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET } });
const listReady = (page) => expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
// key = khoá model (gensetKeyOf); ô tìm gõ đúng tên model trên danh sách.
const openRow = async (page, sid, key, wait = true) => {
  await openFilter(page);
  const r = ROWS.find((x) => x.id === `${sid}|${key}`);
  await page.locator("#gsSup").selectOption(sid);
  await page.locator("#gsQ").fill(r.model);
  await page.locator(`#catList tr[data-catitem="${sid}|${key}"] .hlname`).click();
  if (wait) await expect(page.locator("#catBody .tmkv").first()).toBeVisible();
};
// Mọi mục bản chuẩn của model có trên màn: chữ số + đơn vị của từng mục nằm trong ô của đúng trường.
async function allShown(page, sid, key) {
  const m = GENSET[sid][key];
  let n = 0;
  for (const f of TM.FIELDS) {
    const xs = TM.itemsOf(f.id, m.fields[f.id], { supName: (x) => x, country: (x) => x });
    // Trường trống: gom trong mục gập cuối khối, gập sẵn (Khoa 13/12/2026).
    if (!xs.length) { await expect(page.locator(`dd[data-tmf="${f.id}"]`)).toHaveText("Chưa có số"); await expect(page.locator(`details.tmempty:not([open]) dd[data-tmf="${f.id}"]`)).toBeHidden(); continue; }
    const dd = page.locator(`dd[data-tmf="${f.id}"]`);
    await expect(dd.locator(".tmval")).toHaveCount(xs.length);
    const text = await dd.innerText();
    for (const x of xs) if (f.id !== "supplier" && f.id !== "brand_country") { expect(text).toContain(x.text); n++; }
  }
  return n;
}

test("tab Tổ máy: danh sách mọi NCC, lọc, chi tiết đủ thông số chuẩn có nguồn, bấm sang động cơ", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#to-may");
  await listReady(page);
  await expect(page.locator('#catBody [data-catkind="genset"]')).toHaveAttribute("aria-selected", "true");
  await expect(page.locator('#catBody [data-catkind="genset"] .c')).toHaveText(String(TM.countsOf(ROWS).models));
  await expect(page.locator("#catCount")).toHaveText(TM.countText(ROWS));
  await expect(page.locator("#catList thead th")).toHaveText(["Model tổ máy", "Nhà cung cấp", "Công suất", "Tần số", "Động cơ", "Đầu phát", "Bộ điều khiển"]);
  await shot(page, "tab-to-may-danh-sach-may-tinh.png");
  // Lọc công suất 500 kVA, chỉ mức liên tục: số model = luật của web/to-may.js trên danh sách.
  await page.locator("#gsPower").fill("500");
  await page.locator("#gsRating").selectOption("prime");
  const hit = ROWS.filter((r) => TM.matches(r, { power: "500", unit: "kVA", rating: "prime" }));
  expect(hit.length).toBeGreaterThan(0);
  await expect(page.locator("#catCount")).toHaveText(TM.countText(hit));
  await page.locator("#gsPower").fill("");
  await page.locator("#gsRating").selectOption("");
  // Chi tiết awt-aiweite AWTP379: máy trần / máy có vỏ giảm thanh, mỗi mục có nguồn, chỉ tải đúng một model.
  await openRow(page, "awt-aiweite", "AWTP379");
  await expect(page.locator("#catBody h3")).toHaveText("AWT-P379");
  const n = await allShown(page, "awt-aiweite", "AWTP379");
  expect(n).toBeGreaterThan(5);
  // Model này: nguồn ghi bản trần ở khối lượng, bản vỏ ở kích thước và khối lượng.
  const encText = (await page.locator('dd[data-tmf="dimensions"], dd[data-tmf="weight"]').allInnerTexts()).join("\n");
  expect(encText).toContain("Máy trần:");
  expect(encText).toContain("Máy có vỏ giảm thanh:");
  expect(encText).not.toMatch(/Bản trần|Bản vỏ/);
  await expect(page.locator('dd[data-tmf="power"]')).toContainText("Liên tục (prime):");
  expect(await page.locator("#catBody .tmkv .tmsrc").count()).toBeGreaterThan(0);
  await expect(page.locator("#catBody .tmcount").first()).toContainText("trường có giá trị");
  await expect(page.locator("#catBody details.tmempty")).toHaveCount(1); // trường trống gom một mục gập (Khoa 13/12/2026)
  expect(await page.evaluate(() => window.__gb.specstdGenset)).toEqual([{ sid: "awt-aiweite", key: "AWTP379" }]);
  await shot(page, "tab-to-may-chi-tiet-may-tinh.png");
  // Không câu trích nguồn trên màn chi tiết (SHOW_SRC): chỉ số nguồn [n].
  await expect(page.locator('#catBody dd[data-tmf] q')).toHaveCount(0);
  // Động cơ lắp kèm bấm sang tab Động cơ, mở đúng model.
  const eng = page.locator('dd[data-tmf="engine_model"] a[data-catopen="engine"]').first();
  const engKey = await eng.getAttribute("data-catkey");
  await eng.click();
  await expect(page.locator('#catBody [data-catkind="engine"]')).toHaveCount(0); // chi tiết, không thanh tab
  await expect(page.locator("#catBody h3")).toBeVisible();
  expect(CAT.keyOf(await page.locator("#catBody h3").innerText())).toBe(engKey);
});

test("chi tiết: dải chỉnh điện áp (genset.voltage_adjust_range) của bảng tổ máy", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#to-may");
  await listReady(page);
  await openRow(page, "biao-xiamen", "AI1500");
  await expect(page.locator('dt[data-tmf="voltage_adjust_range"]')).toHaveText("Dải chỉnh điện áp");
  await expect(page.locator('dd[data-tmf="voltage_adjust_range"]')).toContainText("≥ 5 %");
  await allShown(page, "biao-xiamen", "AI1500");
});

test("hồ sơ NCC: mục Tổ máy cùng bảng với tab, bảng không ghi mã động cơ có nhãn, bấm mở đúng chi tiết rồi quay lại", async ({ page }) => {
  test.setTimeout(120000);
  await openApp(page);
  await page.locator("#supBtn").click();
  await page.locator('#supBody tr[data-supopen="superwatt-swt"] .hlname').click();
  await expect(page.locator("#supModels:not([data-id])")).toBeVisible({ timeout: 60000 });
  const mine = ROWS.filter((r) => r.sid === "superwatt-swt"), nc = mine.filter((r) => r.noCode).length, cn = TM.countsOf(mine);
  const d = page.locator("#supModels details", { has: page.locator("summary", { hasText: /^Tổ máy · / }) });
  await expect(d.locator("summary")).toHaveText(`Tổ máy · ${cn.models} model${cn.configs !== cn.models ? ` · ${cn.configs} cấu hình theo động cơ` : ""}${nc ? ` · ${nc} bảng không ghi mã động cơ` : ""}`);
  if (mine.length > 15) await d.locator("summary").click();
  await expect(d.locator("thead th")).toHaveText(["Model tổ máy", "Công suất", "Tần số", "Động cơ", "Đầu phát", "Bộ điều khiển"]);
  await expect(d).toContainText("Gợi ý cấu hình chưa dùng");
  const row = d.locator(`tr[data-catkey="superwatt-swt|${CAT.keyOf("SC688")}"]`);
  await expect(row).toContainText("Liên tục (prime): 625 kVA / 500 kW");
  await expect(row).toContainText("Dự phòng (standby): 688 kVA / 550 kW");
  await expect(row).toContainText("bảng không ghi mã động cơ");
  await expect(row).toContainText("Cummins");
  await expect(d.locator("a, q")).toHaveCount(0);
  // Mục cũ "Tổ máy (bảng không ghi mã động cơ)" gộp vào bảng này; các mục khác của hồ sơ còn nguyên.
  await expect(page.locator("#supModels details", { hasText: "Tổ máy (bảng không ghi mã động cơ)" })).toHaveCount(0);
  await row.scrollIntoViewIfNeeded();
  await shot(page, "ncc-muc-to-may-may-tinh.png");
  await row.locator(".hlname").click();
  await expect(page.locator("#catBody h3")).toHaveText("SC688");
  await expect(page.locator('dd[data-tmf="power"]')).toContainText("Dự phòng (standby): 688 kVA / 550 kW");
  await page.locator("#mback [data-navback]").click();
  await expect(page.locator("#supModels:not([data-id])")).toBeVisible({ timeout: 60000 });
});

test.describe("bản chuẩn không dùng được", () => {
  test("NCC sửa trên web sau lần đăng: không hiện bản chuẩn, ghi rõ lý do, giữ số của bảng", async ({ page }) => {
    test.setTimeout(120000);
    await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdMeta: { v: 1, state: "done", at: "x", readers: { "web/catalog.js": "auto" }, ahead: [], suppliers: {} } }; });
    await page.goto("/#to-may");
    await listReady(page);
    await openRow(page, "awt-aiweite", "AWTP379", false);
    await expect(page.locator("#catBody .note").first()).toContainText("Nhà cung cấp này vừa sửa trên web, bản chuẩn chưa tính tới.");
    await expect(page.locator("#catBody .tmkv")).toHaveCount(0);
    await expect(page.locator("#catBody .tmtable")).toContainText("AWT-P379");
  });
  test("máy chủ lỗi: câu lý do có mã HTTP", async ({ page }) => {
    test.setTimeout(120000);
    await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdGenset: "fail", specstdFailStatus: 502 }; });
    await page.goto("/#to-may");
    await listReady(page);
    await openRow(page, "awt-aiweite", "AWTP379", false);
    await expect(page.locator("#catBody .note").first()).toContainText("Không tải được bản chuẩn từ máy chủ (máy chủ trả 502)");
  });
});

for (const theme of ["dark", "light"]) {
  test.describe(`điện thoại 390, giao diện ${theme === "dark" ? "tối" : "sáng"}`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    test(`danh sách và chi tiết không tràn ngang (${theme})`, async ({ page }) => {
      test.setTimeout(120000);
      await page.goto("/#to-may");
      if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
      await listReady(page);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(await wide()).toBeLessThanOrEqual(0);
      await shot(page, `tab-to-may-danh-sach-dien-thoai-${theme}.png`);
      await openRow(page, "awt-aiweite", "AWTP379");
      expect(await wide()).toBeLessThanOrEqual(0);
      // Chữ đọc được trên nền: màu chữ khác màu nền của ô.
      const c = await page.locator('dd[data-tmf="dimensions"] b').first().evaluate((e) => [getComputedStyle(e).color, getComputedStyle(document.body).backgroundColor]);
      expect(c[0]).not.toBe(c[1]);
      await shot(page, `tab-to-may-chi-tiet-dien-thoai-${theme}.png`);
    });
  });
}
for (const theme of ["dark", "light"]) {
  test(`máy tính, giao diện ${theme === "dark" ? "tối" : "sáng"}: chụp danh sách + chi tiết`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/#to-may");
    if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
    await listReady(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await shot(page, `tab-to-may-danh-sach-may-tinh-${theme}.png`);
    await openRow(page, "awt-aiweite", "AWTP379");
    // Cột nhãn hẹp như chi tiết động cơ (Khoa 14/12/2026): mọi lưới đang hiện cùng một cột nhãn ≤ 210 px, giá trị đứng sát nhãn.
    const labels = await page.locator("#catBody dl.tmkv").evaluateAll((ds) => ds.filter((d) => d.offsetParent).map((d) => parseFloat(getComputedStyle(d).gridTemplateColumns)));
    expect(labels.length).toBeGreaterThan(1);
    for (const x of labels) expect(x).toBe(labels[0]);
    expect(labels[0]).toBeLessThanOrEqual(210);
    await shot(page, `tab-to-may-chi-tiet-may-tinh-${theme}.png`);
  });
}

// Cột + ô lọc Bộ điều khiển, ô lọc Đầu phát (Khoa 13/12/2026): cột ghi chữ nguồn, lọc theo tên chuẩn "<hãng> <model>".
test("tab Tổ máy: cột Bộ điều khiển, lọc theo bộ điều khiển và đầu phát", async ({ page }) => {
  await page.goto("/#to-may");
  await listReady(page);
  const fc = TM.facetsOf(ROWS), ids = () => page.locator("#catList tr[data-catitem]").evaluateAll((rs) => rs.map((r) => r.dataset.catitem).sort());
  for (const [id, k, list] of [["gsCtl", "ctl", fc.ctls], ["gsAlt", "alt", fc.alts]]) {
    expect(list.length).toBeGreaterThan(1);
    const v = list[0][0], hit = ROWS.filter((r) => TM.matches(r, { [k]: v }));
    expect(v).not.toBe("—");
    await page.locator("#" + id).selectOption(v);
    await expect(page.locator("#" + id)).toHaveClass(/on/);
    await expect(page.locator("#catCount")).toHaveText(TM.countText(hit));
    if (hit.length <= 60) expect(await ids()).toEqual(hit.map((r) => r.id).sort());
    if (k === "ctl") {
      const first = ROWS.find((r) => r.id === hit[0].id);
      await expect(page.locator(`#catList tr[data-catitem="${first.id}"] td[data-l="Bộ điều khiển"]`)).toContainText(first.controllers[0].text);
      await shot(page, "tab-to-may-loc-bo-dieu-khien.png");
    }
    await page.locator("#gsClear").click();
    await expect(page.locator("#" + id)).toHaveValue("");
  }
});

// Bộ lọc (Khoa 12/12/2026; máy tính đổi 15/12/2026 may-tau-phan-loai: hàng ô tự xuống dòng, 2 dòng, ô rộng theo chữ đang chọn — test chính
// ở loc-to-may-gon.spec.mjs với dữ liệu thật): cùng chiều cao, không ô nào tràn; điện thoại lưới 2 cột; "Xoá lọc" trả mọi ô về trống.
for (const [name, width] of [["máy tính", 1272], ["điện thoại", 375]]) test(`tab Tổ máy: bộ lọc gọn, Xoá lọc (${name})`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  await page.goto("/#to-may");
  await listReady(page);
  await openFilter(page);
  const box = async (sel) => { const b = await page.locator(sel).boundingBox(); return { l: Math.round(b.x), r: Math.round(b.x + b.width), t: Math.round(b.y), h: Math.round(b.height) }; };
  const [q, sup, make, alt, ctl, freq, volt, use, pow, sort] = [await box("#gsQ"), await box("#gsSup"), await box("#gsMake"), await box("#gsAlt"), await box("#gsCtl"), await box("#gsFreq"), await box("#gsVolt"), await box("#gsUse"), await box(".gspow"), await box("#gsSort")];
  expect(new Set([q, sup, make, alt, ctl, freq, volt, use, pow, sort].map((b) => b.h)).size).toBe(1);
  if (width > 640) { expect(new Set([q, sup, make, alt, ctl, freq, volt, use, pow, sort].map((b) => b.t)).size).toBeLessThanOrEqual(2); expect(q.l).toBe(Math.min(sup.l, make.l, alt.l, pow.l, ctl.l, freq.l, volt.l, use.l, sort.l)); }
  // Điện thoại: Tần số | Điện áp chung dòng (loc-dien-ap-nhien-lieu), Loại | Sắp xếp chung dòng, Sắp xếp rộng hơn (loai-cung-dong-sap-xep).
  else { expect([pow.l, pow.r]).toEqual([q.l, q.r]); expect([sup.l, make.r]).toEqual([q.l, q.r]); expect([alt.l, ctl.r]).toEqual([q.l, q.r]); expect(ctl.t).toBe(alt.t); expect([freq.l, volt.r]).toEqual([q.l, q.r]); expect(volt.t).toBe(freq.t); expect([use.l, sort.r]).toEqual([q.l, q.r]); expect(sort.t).toBe(use.t); expect(sort.r - sort.l).toBeGreaterThan(use.r - use.l); }
  await expect(page.locator("#gsClear")).toBeHidden();
  await page.locator("#gsSup").selectOption("awt-aiweite");
  await page.locator("#gsPower").fill("500");
  await page.locator("#gsRating").selectOption("prime");
  await expect(page.locator("#gsSup")).toHaveClass(/on/);
  await page.locator("#gsClear").click();
  await expect(page.locator("#gsClear")).toBeHidden();
  for (const id of ["gsQ", "gsSup", "gsPower", "gsRating"]) await expect(page.locator("#" + id)).toHaveValue("");
  await expect(page.locator('#catBody [data-catkind="genset"] .c')).toHaveText(String(TM.countsOf(ROWS).models));
});

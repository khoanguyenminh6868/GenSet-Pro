// Tab "Tổ máy": một dòng = NCC + model + động cơ (to-may-tach-dong-co, Khoa 12/12/2026). Dữ liệu: dữ liệu mẫu + hai hồ sơ thật trong
// suppliers/cn (longkai-power: LG22C ghi hai động cơ Cummins 4B3.9-G1 / 4B3.9-G2; kaichen-jiangsu: KCC350GF có dòng không đọc ra mã
// động cơ). Bản chuẩn giả = standardOf THẬT của các NCC trên trang, cắt như api/specstd.js. TM_SHOT=<thư mục> thì chụp ảnh.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openApp, openFilter } from "./fixtures.mjs";
import { clipReport } from "./khong-cat-chu.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const IDS = ["longkai-power", "kaichen-jiangsu"];
const EXTRA = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8"))]));
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { gensetModelOf, partDocOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
await import(pathToFileURL(path.join(ROOT, "web", "to-may.js")).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const SUPS = [...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)];
const ALL = standardOf(SUPS), DOCS = ALL.filter((d) => d.part === "genset");
// Doc động cơ / đầu phát / BĐK như api/specstd.js ?part=&key= trả (PR 2: thông số chuẩn của bộ phận trong chi tiết).
const PARTS = Object.fromEntries(ALL.filter((d) => d.part !== "genset").map((d) => [d.id, partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, d.part, d.key)]));
const GENSET = Object.fromEntries(DOCS.map((d) => [d.supplierId, Object.fromEntries(Object.entries(d.models).map(([k, m]) => [k, gensetModelOf({ id: d.id, hash: d.hash }, m, k, "model")]))]));
const ROWS = TM.indexOf(CAT.build(SUPS.filter((s) => s.status !== "incomplete")), CAT.gensetKeyOf);
const SHOT = process.env.TM_SHOT;
const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, name), fullPage: false }); } };

test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET, specstdPart: PARTS } });
const listReady = (page) => expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
const G1 = "longkai-power|LG22C@4B39G1", G2 = "longkai-power|LG22C@4B39G2";

test("LG22C: hai dòng, mỗi dòng một động cơ; chi tiết ghi động cơ, sang cấu hình kia; bản chuẩn tải đúng khoá cấu hình", async ({ page }) => {
  test.setTimeout(120000);
  expect(ROWS.filter((r) => r.mid === "longkai-power|LG22C").map((r) => r.id)).toEqual([G1, G2]);
  await page.goto("/#to-may");
  await listReady(page);
  await page.locator("#gsSup").selectOption("longkai-power");
  await page.locator("#gsQ").fill("LG22C");
  const rows = page.locator("#catList tr[data-catitem]");
  await expect(rows).toHaveCount(ROWS.filter((r) => r.sid === "longkai-power" && TM.matches(r, { q: "LG22C" })).length);
  const a = page.locator(`#catList tr[data-catitem="${G1}"]`), b = page.locator(`#catList tr[data-catitem="${G2}"]`);
  await expect(a.locator('td[data-l="Động cơ"]')).toHaveText(/4B3\.9-G1/);
  await expect(a.locator('td[data-l="Động cơ"]')).not.toHaveText(/G2/);
  await expect(b.locator('td[data-l="Động cơ"]')).toHaveText(/4B3\.9-G2/);
  await expect(b.locator('td[data-l="Động cơ"]')).not.toHaveText(/G1/);
  // Không nhãn "một trong N cấu hình", số đếm chỉ là số model (Khoa 13/12/2026).
  await expect(page.locator("#catList")).not.toContainText("cấu hình theo động cơ");
  const hit = ROWS.filter((r) => TM.matches(r, { q: "LG22C", sup: "longkai-power" }));
  await expect(page.locator("#catCount")).toHaveText(TM.countText(hit));
  await a.scrollIntoViewIfNeeded();
  await shot(page, "tach-dong-co-danh-sach-may-tinh.png");
  await a.locator(".hlname").click();
  await expect(page.locator("#catBody h3")).toHaveText(/LG22C · động cơ .*4B3\.9-G1/);
  await expect(page.locator('dd[data-tmf="engine_model"]')).toHaveText(/4B3\.9-G1/);
  await expect(page.locator('dd[data-tmf="engine_model"]')).not.toHaveText(/G2/);
  await expect(page.locator(".tmcfgs")).toContainText("Model này có 2 cấu hình theo động cơ");
  await shot(page, "tach-dong-co-chi-tiet-may-tinh.png");
  await page.locator(`.tmcfgs a[data-gscfg="${G2}"]`).click();
  await expect(page.locator("#catBody h3")).toHaveText(/4B3\.9-G2/);
  await expect(page.locator('dd[data-tmf="engine_model"]')).not.toHaveText(/G1/);
  expect(await page.evaluate(() => window.__gb.specstdGenset)).toEqual([{ sid: "longkai-power", key: "LG22C@4B39G1" }, { sid: "longkai-power", key: "LG22C@4B39G2" }]);
});

test("dòng không đọc ra mã động cơ của model đã tách: dòng riêng, ghi 'Không có mã động cơ đọc được'", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#to-may");
  await listReady(page);
  await page.locator("#gsSup").selectOption("kaichen-jiangsu");
  await page.locator("#gsQ").fill(ROWS.find((r) => r.id === "kaichen-jiangsu|KCC350GF@-").model);
  const none = page.locator('#catList tr[data-catitem="kaichen-jiangsu|KCC350GF@-"]');
  await expect(none.locator('td[data-l="Động cơ"]')).toHaveText(/Không có mã động cơ đọc được/);
  await expect(page.locator("#catList")).not.toContainText("Nguồn không ghi động cơ");
  await none.locator(".hlname").click();
  await expect(page.locator("#catBody h3")).toHaveText(/không có mã động cơ đọc được/);
  await expect(page.locator('dd[data-tmf="engine_model"]')).toHaveText("Không có mã động cơ đọc được");
  await expect(page.locator(".tmparthead", { hasText: "Thông số động cơ" })).toHaveCount(0);
  await expect(page.locator("#catBody")).toContainText("không có mã động cơ đọc được: không có thông số động cơ để hiện");
});

// Link đã lưu trước khi tách (hồ sơ NCC, lịch sử Back) mang khoá `<NCC>|<model>`: mô phỏng bằng một link data-catopen như của hồ sơ NCC.
const oldLink = (page, key) => page.evaluate((k) => {
  const a = Object.assign(document.createElement("a"), { href: "#", textContent: "link cũ" });
  a.dataset.catopen = "genset"; a.dataset.catkey = k; a.id = "oldLink";
  document.body.append(a); a.click(); a.remove();
}, key);
// Gợi ý cấu hình: tổ máy tham chiếu (cfgGensetLink: data-gsfind + data-gseng = c.engine.model của ứng viên) mở đúng dòng model + động cơ.
const gsFind = (page, sid, model, eng) => page.evaluate(([s, m, e]) => {
  const a = Object.assign(document.createElement("a"), { href: "#", textContent: m });
  Object.assign(a.dataset, { gsfind: s, gseng: e, supopen: s, supline: "", supmodel: m });
  document.body.append(a); a.click(); a.remove();
}, [sid, model, eng]);
test("Gợi ý → Tổ máy: tổ máy tham chiếu kèm mã động cơ mở đúng cấu hình động cơ; không mã thì bảng các cấu hình", async ({ page }) => {
  test.setTimeout(120000);
  // Gợi ý chỉ vẽ link khi hồ sơ NCC đã nạp (cfgGensetLink đòi state.supplier): mở danh mục cho NCC nạp + dựng xong rồi đóng.
  await page.goto("/#to-may");
  await listReady(page);
  await page.locator("#mdl .mclose, #mdl [aria-label='Đóng']").first().click();
  await gsFind(page, "longkai-power", "LG22C", "4B3.9-G2");
  await expect(page.locator("#catBody h3")).toHaveText(/LG22C · động cơ .*4B3\.9-G2/, { timeout: 60000 });
  await page.locator("#mdl .mclose, #mdl [aria-label='Đóng']").first().click();
  await gsFind(page, "longkai-power", "LG22C", "4B3.9-G1");
  await expect(page.locator("#catBody h3")).toHaveText(/4B3\.9-G1/);
  await page.locator("#mdl .mclose, #mdl [aria-label='Đóng']").first().click();
  await gsFind(page, "longkai-power", "LG22C", "");
  await expect(page.locator("#catBody .note")).toContainText("Model này có 2 cấu hình theo động cơ");
});
test("link cũ (khoá model không động cơ) mở được: hiện các cấu hình của model, bấm một dòng mở chi tiết", async ({ page }) => {
  test.setTimeout(120000);
  await openApp(page);
  await oldLink(page, "longkai-power|LG22C");
  await expect(page.locator("#catBody .note")).toContainText("Model này có 2 cấu hình theo động cơ", { timeout: 60000 });
  await expect(page.locator("#catList tr[data-catitem]")).toHaveCount(2);
  await page.locator(`#catList tr[data-catitem="${G2}"] .hlname`).click();
  await expect(page.locator("#catBody h3")).toHaveText(/4B3\.9-G2/);
  await page.locator("#catBack").click();
  await listReady(page);
  // Model không tách: khoá cũ vẫn là khoá của dòng, mở thẳng chi tiết.
  const one = ROWS.find((r) => r.sid === "longkai-power" && !r.split);
  await page.locator("#mdl .mclose, #mdl [aria-label='Đóng']").first().click();
  await oldLink(page, one.id);
  await expect(page.locator("#catBody h3")).toHaveText(one.model);
});

test("hồ sơ NCC: 'N model' đếm model, số cấu hình theo động cơ ghi riêng", async ({ page }) => {
  test.setTimeout(120000);
  await openApp(page);
  await page.locator("#supBtn").click();
  await page.locator('#supBody tr[data-supopen="longkai-power"] .hlname').click();
  await expect(page.locator("#supModels:not([data-id])")).toBeVisible({ timeout: 60000 });
  const c = TM.countsOf(ROWS.filter((r) => r.sid === "longkai-power"));
  expect(c.configs).toBeGreaterThan(c.models);
  await expect(page.locator("#supModels summary", { hasText: /^Tổ máy · / })).toHaveText(new RegExp(`^Tổ máy · ${c.models} model · ${c.configs} cấu hình theo động cơ`));
});

test.describe("điện thoại 390", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("danh sách + chi tiết cấu hình không tràn ngang", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#to-may");
    await listReady(page);
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await openFilter(page);
    await page.locator("#gsSup").selectOption("longkai-power");
    await page.locator("#gsQ").fill("LG22C");
    await expect(page.locator(`#catList tr[data-catitem="${G1}"]`)).toBeVisible();
    expect(await wide()).toBeLessThanOrEqual(0);
    // Dòng tóm tắt nút "Tìm kiếm / lọc" (soát #1530): chữ ngắn, không bị cắt.
    await expect(page.locator("#catFiltN")).toHaveText("2 bộ lọc · 1 model");
    const cut = await page.locator("#catFiltN").evaluate((e) => [e, e.parentElement].some((x) => x.scrollWidth > x.clientWidth + 1));
    expect(cut).toBe(false);
    await shot(page, "tach-dong-co-danh-sach-dien-thoai.png");
    await page.locator(`#catList tr[data-catitem="${G1}"] .hlname`).click();
    await expect(page.locator(".tmcfgs")).toBeVisible();
    expect(await wide()).toBeLessThanOrEqual(0);
    await shot(page, "tach-dong-co-chi-tiet-dien-thoai.png");
    await page.locator(".tmparthead", { hasText: "Thông số động cơ" }).scrollIntoViewIfNeeded();
    expect(await wide()).toBeLessThanOrEqual(0);
    await shot(page, "thong-so-dong-co-dien-thoai.png");
  });
});

// PR 2: chi tiết hiện thông số chuẩn của ĐÚNG động cơ / đầu phát đi kèm cấu hình, tải chỉ khi mở chi tiết.
test("chi tiết LG22C @ 4B3.9-G1: khối 'Thông số động cơ Cummins 4B3.9-G1' đủ mục của doc, trường trống 'Chưa có số'; đầu phát; tải khi mở", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/#to-may");
  await listReady(page);
  expect(await page.evaluate(() => window.__gb.specstdPart || [])).toEqual([]); // danh sách không tải doc bộ phận
  await page.locator("#gsSup").selectOption("longkai-power");
  await page.locator("#gsQ").fill("LG22C");
  await page.locator(`#catList tr[data-catitem="${G1}"] .hlname`).click();
  const r = ROWS.find((x) => x.id === G1);
  const eng = page.locator('dl[data-tmpart="engine"]');
  await expect(eng).toBeVisible();
  await expect(page.locator(".tmparthead", { hasText: "Thông số động cơ" })).toHaveText(`Thông số động cơ ${r.engines[0].make} 4B3.9-G1`);
  await expect(page.locator("#catBody")).toContainText("không phải số nhà cung cấp ghi cho tổ máy này");
  const doc = PARTS["engine:4B39G1"];
  for (const f of TM.PART_FIELDS.engine) {
    const dd = eng.locator(`dd[data-tmp="${f.id}"]`);
    const xs = doc.fields[f.id] || [];
    if (!xs.length) { await expect(page.locator(`dl[data-tmpart="engine"] + details.tmempty dd[data-tmp="${f.id}"]`)).toHaveText("Chưa có số"); continue; }
    await expect(dd.locator(".tmval")).toHaveCount(xs.length);
    const text = await dd.innerText();
    // Nước (brand_country / made_in) hiện bằng tên nước của trang; còn lại so đúng chữ.
    if (f.id !== "brand_country" && f.id !== "made_in") for (const it of xs) expect(text).toContain(TM.partItem("engine", f.id, it).text);
  }
  await expect(eng.locator('dd[data-tmp="cylinders"]')).toContainText("4");
  // Không trộn: khối tổ máy vẫn là số NCC ghi cho tổ máy; khối động cơ tách riêng sau đó.
  await expect(page.locator('dl.tmkv:not(.tmpart) dd[data-tmf="engine_model"]')).toContainText("4B3.9-G1");
  // Đầu phát lắp kèm cũng có khối riêng (doc có hoặc chưa có trong bản chuẩn).
  for (const a of r.alternators) await expect(page.locator(".tmparthead", { hasText: `Thông số đầu phát` }).first()).toContainText(a.model);
  const calls = await page.evaluate(() => window.__gb.specstdPart);
  expect(calls).toEqual([...r.engines.map((e) => ({ part: "engine", key: e.key })), ...r.alternators.map((a) => ({ part: "alternator", key: a.key }))]);
  // Egress mỗi lần mở (JSON như API trả): tổ máy + bộ phận.
  const bytes = JSON.stringify(GENSET["longkai-power"]["LG22C@4B39G1"]).length + calls.reduce((s, c) => s + JSON.stringify(PARTS[`${c.part}:${c.key}`] ?? null).length, 0);
  console.log(`egress mở chi tiết LG22C@4B39G1: ${(bytes / 1024).toFixed(1)} KB`);
  await shot(page, "thong-so-dong-co-may-tinh.png");
  await page.locator(".tmparthead", { hasText: "Thông số động cơ" }).scrollIntoViewIfNeeded();
  await shot(page, "thong-so-dong-co-may-tinh-2.png");
  // Mở lại cùng chi tiết: không tải lại (nhớ trong trang).
  await page.locator("#catBack").click();
  await page.locator(`#catList tr[data-catitem="${G1}"] .hlname`).click();
  await expect(eng).toBeVisible();
  expect((await page.evaluate(() => window.__gb.specstdPart)).length).toBe(calls.length);
});
// Khí thải không ghi thang (loc-dong-co-tiep C1, Khoa duyệt 15/12/2026): chi tiết hiện "Stage 2" / "Tier 2" theo chữ nguồn, không gán
// EPA / EU; không chữ nào bị cắt ở 360–1920 px, sáng + tối. Mục như doc thật TAD530GE ("Stage II / Tier 2" saudi-diesel, "Stage 2" elcos).
test.describe("khí thải không ghi thang", () => {
  const EM = [{ value: [{ scale: "CN", level: "2" }], raw: "国Ⅱ", suppliers: 3, ids: ["a", "b", "c"] },
    { value: [{ scale: null, level: "2", word: "Stage" }, { scale: null, level: "2", word: "Tier" }], missing: ["scale"], raw: "Stage II / Tier 2", suppliers: 1, ids: ["saudi-diesel"] },
    { value: [{ scale: null, level: "2", word: "Stage" }], missing: ["scale"], raw: "Stage 2", suppliers: 1, ids: ["elcos"] }];
  const P2 = { ...PARTS, "engine:4B39G1": { ...PARTS["engine:4B39G1"], fields: { ...PARTS["engine:4B39G1"].fields, emission: EM } } };
  test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET, specstdPart: P2 } });
  for (const w of [360, 390, 768, 1024, 1366, 1920]) for (const theme of ["dark", "light"]) {
    test(`${w} px ${theme === "dark" ? "tối" : "sáng"}: "Stage 2, Tier 2" theo chữ nguồn, không gán thang, không cắt chữ`, async ({ page }) => {
      test.setTimeout(120000);
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto("/#to-may");
      await listReady(page);
      if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
      if (w < 700) await openFilter(page);
      await page.locator("#gsSup").selectOption("longkai-power");
      await page.locator("#gsQ").fill("LG22C");
      await page.locator(`#catList tr[data-catitem="${G1}"] .hlname`).click();
      const dd = page.locator('dl[data-tmpart="engine"] dd[data-tmp="emission"]');
      await expect(dd).toBeVisible();
      const vals = await dd.locator(".tmval").allInnerTexts();
      expect(vals.length).toBe(3);
      expect(vals.some((t) => t.includes("Stage 2, Tier 2"))).toBe(true);
      expect(vals.some((t) => /(^|\n)Stage 2(\n|$| )/.test(t))).toBe(true);
      expect(vals.join(" ")).not.toMatch(/EPA|EU Stage/);
      await dd.scrollIntoViewIfNeeded();
      expect(await clipReport(page, 'dl[data-tmpart="engine"]')).toEqual([]);
    });
  }
});
test("bản chuẩn lỗi khi tải doc bộ phận: câu lý do có mã HTTP, không hiện số", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdPart: "fail", specstdFailStatus: 503 }; });
  await page.goto("/#to-may");
  await listReady(page);
  await page.locator("#gsSup").selectOption("longkai-power");
  await page.locator("#gsQ").fill("LG22C");
  await page.locator(`#catList tr[data-catitem="${G1}"] .hlname`).click();
  await expect(page.locator("#catBody .note", { hasText: "máy chủ trả 503" }).first()).toBeVisible();
  await expect(page.locator('dl[data-tmpart="engine"]')).toHaveCount(0);
});

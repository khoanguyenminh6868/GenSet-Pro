// Ba việc màn hình (ba-viec-man-hinh, Khoa duyệt 12/12/2026; web/to-may.js sheetOf / sheetLines / sheetHtml / findRow):
// (1) chi tiết Tổ máy: dòng nguồn là tờ riêng (không `line`) hiện đủ các dòng của tờ (nhãn | giá trị nguyên văn), tờ dài gập phần
//     sau có nút mở hết; model chỉ một phần dòng nguyên văn hiện cả dòng bảng lẫn tờ; mở chi tiết không tải thêm byte nào.
// (2) Gợi ý cấu hình: bấm tổ máy tham chiếu mở chi tiết Tổ máy của đúng NCC + model; Back / Escape về Gợi ý; không tìm được thì
//     giữ cách cũ (hồ sơ NCC, superadmin thấy dòng gốc tô sáng).
// (3) Hồ sơ NCC: "Bảng gốc từ website" ở cuối trang, chỉ superadmin; thành viên thường không thấy mục, không có link tới nó.
// BVMH_SHOT=<thư mục> thì chụp ảnh máy tính + điện thoại.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, RICH, openApp, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
// repower-gas: tờ 35 dòng (tờ dài); kaichen-jiangsu (có trong dữ liệu mẫu): KCP-300GF có cả dòng bảng lẫn tờ 6 dòng (một phần).
const IDS = ["repower-gas", "abz-power"];
const EXTRA = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8"))]));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const SUPS = Object.values({ ...SEED.colls.supplier, ...EXTRA });
const BY = new Map(SUPS.map((s) => [s.id, s]));
const ROWS = TM.indexOf(CAT.build(SUPS.filter((s) => s.status !== "incomplete")), CAT.gensetKeyOf);
const SHOT = process.env.BVMH_SHOT;
const shot = async (page, name, full = false) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, name), fullPage: full }); } };
// Cách tách ô của trang (supCells của index.html), để tính số mong đợi ở Node.
const supCells = (line) => { const s = String(line).trim(), c = s.split("|").map((x) => x.trim()); if (!s.startsWith("|")) return c; c.shift(); if (c.length > 1 && !c[c.length - 1]) c.pop(); return c; };

const listReady = (page) => expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
const openRow = async (page, id) => {
  const r = ROWS.find((x) => x.id === id);
  await openFilter(page);
  await page.locator("#gsSup").selectOption(r.sid);
  await page.locator("#gsQ").fill(r.model);
  await page.locator(`#catList tr[data-catitem="${id}"] .hlname`).click();
  await expect(page.locator("#catBody h3")).toHaveText(r.model);
  return r;
};
// Mọi dòng của tờ có trên màn, đúng thứ tự, chữ nguyên văn.
async function sheetShown(sheet, t) {
  const want = TM.sheetLines(t, supCells).map((x) => (x.label ? `${x.label}\t${x.value}` : x.value));
  const got = await sheet.locator(".tmsheetkv").evaluateAll((dls) => dls.flatMap((dl) => {
    const out = [];
    for (const e of dl.children) { if (e.tagName === "DT") out.push(e.textContent + "\t"); else if (e.classList.contains("tmsheetfull")) out.push(e.textContent); else out[out.length - 1] += e.textContent; }
    return out;
  }));
  expect(got).toEqual(want);
  return want.length;
}

test.describe("(1) chi tiết Tổ máy: tờ riêng", () => {
  test.use({ patch: { colls: { supplier: EXTRA } } });
  test("tờ dài: đủ 35 dòng nguyên văn, 12 dòng đầu hiện sẵn, nút mở hết; không tải thêm byte nào", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#to-may");
    await listReady(page);
    const id = "repower-gas|" + CAT.gensetKeyOf("500GF-T7"), row = ROWS.find((x) => x.id === id);
    const u = row.uses.find((x) => !x.line), t = TM.sheetOf(BY.get(row.sid), u);
    expect(t && t.rows.length).toBeGreaterThan(20);
    // Đo mạng khi mở chi tiết: mọi yêu cầu từ lúc bấm tới khi tờ hiện.
    const reqs = [];
    page.on("request", (q) => reqs.push(q.url()));
    await openRow(page, id);
    const sheet = page.locator("#catBody .tmsheet");
    await expect(sheet).toHaveCount(1);
    await expect(sheet).toContainText("Bảng thông số một model:");
    await expect(sheet).toContainText(t.title);
    const n = await sheetShown(sheet, t);
    expect(n).toBe(35);
    // 12 dòng đầu hiện, phần sau gập; bấm "Mở hết" thì thấy dòng cuối.
    const more = sheet.locator("details.tmsheetmore");
    await expect(more.locator("summary")).toHaveText(`Mở hết ${n} dòng (còn ${n - TM.SHEET_LIMIT} dòng)`);
    const last = TM.sheetLines(t, supCells).at(-1);
    await expect(more.locator("dd").last()).toBeHidden();
    await shot(page, "1-to-dai-gap-may-tinh.png");
    await more.locator("summary").click();
    await expect(more.locator("dd").last()).toBeVisible();
    await expect(more.locator("dd").last()).toHaveText(last.value);
    // Link nguồn của dòng giữ ở cột Nguồn.
    const src = BY.get(row.sid).sources.find((x) => x.n === u.n).url;
    await expect(page.locator(`#catBody td[data-l="Nguồn"] a[href="${src}"]`)).toHaveText(`Nguồn [${u.n}]`);
    await sheet.scrollIntoViewIfNeeded();
    await shot(page, "1-to-dai-mo-het-may-tinh.png");
    // Không có yêu cầu mạng nào để vẽ tờ (specTables đã có trên máy); bản chuẩn của model đi qua genbidSpecStdGenset giả, không mạng.
    expect(reqs.filter((x) => !/\/(favicon|logo)/.test(x))).toEqual([]);
    expect(await page.evaluate(() => window.__gb.specstdGenset)).toEqual([{ sid: "repower-gas", key: CAT.gensetKeyOf("500GF-T7") }]);
  });

  test("model một phần dòng nguyên văn: dòng bảng giữ <code>, dòng tờ hiện đủ các dòng của tờ", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#to-may");
    await listReady(page);
    const row = ROWS.find((x) => x.sid === "kaichen-jiangsu" && x.uses.some((u) => u.line) && x.uses.some((u) => !u.line));
    expect(row, "kaichen-jiangsu có model một phần").toBeTruthy();
    await openRow(page, row.id);
    const tds = page.locator('#catBody td[data-l="Dòng"]');
    await expect(tds).toHaveCount(row.uses.length);
    await expect(page.locator('#catBody td[data-l="Dòng"] code')).toHaveCount(row.uses.filter((u) => u.line).length);
    const sheets = page.locator("#catBody .tmsheet");
    await expect(sheets).toHaveCount(row.uses.filter((u) => !u.line).length);
    for (const [i, u] of row.uses.filter((x) => !x.line).entries()) {
      const n = await sheetShown(sheets.nth(i), TM.sheetOf(BY.get(row.sid), u));
      if (n <= TM.SHEET_LIMIT + 2) await expect(sheets.nth(i).locator("details.tmsheetmore")).toHaveCount(0);
    }
    // Không còn câu cũ "Bảng thông số một model (<tiêu đề>)" chỉ có tiêu đề.
    await expect(page.locator("#catBody")).not.toContainText("Bảng thông số một model (");
  });

  test("điện thoại 390: tờ dài không tràn ngang, mở hết được", async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#to-may");
    await listReady(page);
    await openRow(page, "repower-gas|" + CAT.gensetKeyOf("500GF-T7"));
    const sheet = page.locator("#catBody .tmsheet");
    await sheet.scrollIntoViewIfNeeded();
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(await wide()).toBeLessThanOrEqual(0);
    await shot(page, "1-to-dai-gap-dien-thoai.png");
    const sum = sheet.locator("details.tmsheetmore > summary");
    expect((await sum.boundingBox()).height).toBeGreaterThanOrEqual(28);
    await sum.click();
    expect(await wide()).toBeLessThanOrEqual(0);
    await shot(page, "1-to-dai-mo-het-dien-thoai.png");
  });
});

// Gợi ý cấu hình của gói mẫu: #1 có tổ máy tham chiếu TG220P của tecgen-fujian (có trong dữ liệu mẫu).
const CFG = SEED.colls.configmatch[RICH];
const C1 = CFG.result.configs.find((c) => c.genset?.src?.supplierId === "tecgen-fujian");
const openCfg = async (page) => {
  await openApp(page, "#goi/" + RICH);
  await page.locator('#dtabs [data-dt="config"]').click();
  await expect(page.locator('#dtabs [data-dt="config"]')).toHaveAttribute("aria-selected", "true");
  return page.locator(`#dbody [data-gsfind="${C1.genset.src.supplierId}"]`, { hasText: C1.genset.model }).first();
};

test.describe("(2) Gợi ý cấu hình → chi tiết Tổ máy", () => {
  test("bấm tổ máy tham chiếu: mở đúng NCC + model; Back về Gợi ý; Escape về Gợi ý", async ({ page }) => {
    test.setTimeout(120000);
    expect(C1, "gói mẫu có tổ máy tham chiếu của tecgen-fujian").toBeTruthy();
    const id = TM.findRow(ROWS, { sid: "tecgen-fujian", model: C1.genset.model, engine: C1.engine?.model, line: C1.genset.src.line }, CAT.gensetKeyOf, CAT.keyOf);
    expect(id).toBe(`tecgen-fujian|${CAT.gensetKeyOf(C1.genset.model)}`);
    const link = await openCfg(page);
    await expect(link).toHaveAttribute("data-gseng", C1.engine.model);
    await page.locator("#dbody").evaluate((el) => (el.scrollTop = 0));
    await link.scrollIntoViewIfNeeded();
    const top = await page.locator("#dbody").evaluate((el) => el.scrollTop);
    await shot(page, "2-goi-y-link-may-tinh.png");
    await link.click();
    await expect(page.locator("#catBody h3")).toHaveText(ROWS.find((r) => r.id === id).model, { timeout: 60000 });
    await expect(page.locator("#catBody .muted.small a[data-supopen]")).toHaveText(/./);
    await expect(page.locator("#supBody")).toHaveCount(0);
    await shot(page, "2-chi-tiet-tu-goi-y-may-tinh.png");
    // Back: màn Thông số cấu hình đóng, Gợi ý cấu hình của gói vẫn mở ở đúng chỗ.
    await page.goBack();
    await expect(page.locator("#ov")).toBeHidden(); await expect(page.locator("#drawer")).toHaveClass(/\bopen\b/);
    await expect(page.locator('#dtabs [data-dt="config"]')).toHaveAttribute("aria-selected", "true");
    await expect(link).toBeVisible();
    await shot(page, "2-sau-back-may-tinh.png");
    expect(Math.abs((await page.locator("#dbody").evaluate((el) => el.scrollTop)) - top)).toBeLessThanOrEqual(2);
    // Escape: cũng về Gợi ý.
    await link.click();
    await expect(page.locator("#catBody h3")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#ov")).toBeHidden(); await expect(page.locator("#drawer")).toHaveClass(/\bopen\b/);
    await expect(page.locator('#dtabs [data-dt="config"]')).toHaveAttribute("aria-selected", "true");
    await expect(link).toBeVisible();
  });

  test("điện thoại 390: bấm mở chi tiết, Back về Gợi ý", async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 390, height: 844 });
    const link = await openCfg(page);
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await expect(page.locator("#catBody h3")).toBeVisible({ timeout: 60000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await shot(page, "2-chi-tiet-tu-goi-y-dien-thoai.png");
    await page.goBack();
    await expect(page.locator("#ov")).toBeHidden(); await expect(page.locator("#drawer")).toHaveClass(/\bopen\b/);
    await expect(link).toBeVisible();
  });

  // Không tìm được tổ máy: model không có trong tab Tổ máy, dòng là một dòng của bảng gốc không thuộc tổ máy nào.
  const T = SEED.colls.supplier["tecgen-fujian"];
  const used = new Set(ROWS.filter((r) => r.sid === "tecgen-fujian").flatMap((r) => r.uses.map((u) => u.line)));
  const ORPHAN = T.specTables.flatMap((t) => t.rows).find((l) => !used.has(l) && supCells(l).filter(Boolean).length >= 2);
  const FAKE = JSON.parse(JSON.stringify(CFG));
  const fc = FAKE.result.configs.find((c) => c.genset?.src?.supplierId === "tecgen-fujian");
  fc.genset = { ...fc.genset, model: "KHONG-CO-TO-MAY-NAY", src: { ...fc.genset.src, line: ORPHAN } };
  for (const role of ["superadmin", "member"]) test.describe(`không tìm được tổ máy (${role})`, () => {
    test.use({ patch: { role, colls: { configmatch: { [RICH]: FAKE } } } });
    test("giữ cách cũ: mở hồ sơ NCC; superadmin thấy dòng gốc tô sáng, thành viên thường không có mục bảng gốc", async ({ page }) => {
      test.setTimeout(120000);
      expect(TM.findRow(ROWS, { sid: "tecgen-fujian", model: fc.genset.model, line: ORPHAN }, CAT.gensetKeyOf, CAT.keyOf)).toBeNull();
      await openApp(page, "#goi/" + RICH);
      await page.locator('#dtabs [data-dt="config"]').click();
      const link = page.locator('#dbody [data-gsfind="tecgen-fujian"]', { hasText: fc.genset.model });
      await link.click();
      await expect(page.locator("#supBody h3")).toContainText(/./, { timeout: 60000 });
      await expect(page.locator("#catBody")).toHaveCount(0);
      if (role === "superadmin") await expect(page.locator("#supRawTables tr.rowhit")).toBeVisible();
      else { await expect(page.locator("#supRawTables")).toHaveCount(0); await expect(page.locator("#supBody .rowhit")).toHaveCount(0); }
      await page.goBack();
      await expect(page.locator("#ov")).toBeHidden(); await expect(page.locator("#drawer")).toHaveClass(/\bopen\b/);
      await expect(link).toBeVisible();
    });
  });
});

// Hồ sơ NCC: abz-power có bảng gốc mà 0 tổ máy; tecgen-fujian có cả hai.
for (const role of ["superadmin", "member"]) test.describe(`(3) Bảng gốc từ website (${role})`, () => {
  test.use({ patch: { role, colls: { supplier: EXTRA } } });
  for (const sid of ["tecgen-fujian", "abz-power"]) test(`${sid}: ${role === "superadmin" ? "mục ở cuối trang, mở được bảng" : "không có mục, không link nào tới nó"}`, async ({ page }) => {
    test.setTimeout(120000);
    const s = BY.get(sid);
    expect(s.specTables.length).toBeGreaterThan(0);
    expect(ROWS.filter((r) => r.sid === sid).length > 0).toBe(sid === "tecgen-fujian");
    await openApp(page);
    await page.locator("#supBtn").click();
    await page.locator(`#supBody tr[data-supopen="${sid}"] .hlname`).click();
    await expect(page.locator("#supModels:not([data-id])")).toBeVisible({ timeout: 60000 });
    const body = page.locator("#supBody");
    await expect(body).not.toContainText("Cấu hình các model");
    if (role === "superadmin") {
      const d = page.locator("#supRawTables");
      await expect(d.locator("> summary")).toContainText("Bảng gốc từ website");
      // Cuối trang: sau mục Nguồn, không phần tử nào của hồ sơ đứng sau.
      expect(await page.locator("#supSrcBox").evaluate((e) => e.nextElementSibling?.id)).toBe("supRawTables");
      expect(await d.evaluate((e) => e.nextElementSibling)).toBeNull();
      await d.locator("> summary").click();
      const t0 = d.locator(`details[data-spect="${sid}|0"]`);
      await t0.locator("> summary").click({ position: { x: 4, y: 6 } }); // không bấm trúng nút nguồn [n] trong summary
      await expect(t0.locator("table.suptable tbody tr")).toHaveCount(s.specTables[0].rows.length);
      await d.scrollIntoViewIfNeeded();
      await shot(page, `3-bang-goc-${sid}-superadmin-may-tinh.png`);
    } else {
      await expect(page.locator("#supRawTables")).toHaveCount(0);
      await expect(page.locator("#supBody [data-spect]")).toHaveCount(0);
      await expect(body).not.toContainText("Bảng gốc từ website");
      // Không link / nút nào trỏ tới mục (id, data-spect, data-supline) trong hồ sơ.
      await expect(page.locator('#supBody [href="#supRawTables"], #supBody [data-supline]')).toHaveCount(0);
      await page.locator("#supSrcBox").scrollIntoViewIfNeeded();
      await shot(page, `3-cuoi-ho-so-${sid}-thanh-vien-may-tinh.png`);
    }
  });
  test(`điện thoại 390: cuối hồ sơ tecgen-fujian (${role})`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    await page.locator("#supBtn").click();
    await page.locator('#supBody tr[data-supopen="tecgen-fujian"] .hlname').click();
    await expect(page.locator("#supModels:not([data-id])")).toBeVisible({ timeout: 60000 });
    await expect(page.locator("#supRawTables")).toHaveCount(role === "superadmin" ? 1 : 0);
    await page.locator("#supSrcBox").scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await shot(page, `3-cuoi-ho-so-${role}-dien-thoai.png`);
  });
});

// findRow (hàm thuần): một model nhiều dòng theo động cơ (khi nhánh tách theo động cơ vào: r.mid, r.eng) chọn đúng dòng động cơ.
test("findRow: chọn theo động cơ, rồi theo dòng nguồn, còn nhiều thì khoá model", () => {
  const u = (line) => ({ line });
  const rows = [
    { id: "s|M@A1", mid: "s|M", sid: "s", eng: "A1", engines: [{ model: "A-1" }], uses: [u("l1")] },
    { id: "s|M@B2", mid: "s|M", sid: "s", eng: "B2", engines: [{ model: "B-2" }], uses: [u("l2")] },
    { id: "s|M@-", mid: "s|M", sid: "s", eng: "", engines: [], uses: [u("l3")] },
    { id: "s|N", mid: "s|N", sid: "s", eng: "A1", engines: [{ model: "A-1" }], uses: [u("l4")] },
    { id: "t|M", sid: "t", engines: [], uses: [u("l5")] },
  ];
  const k = (x) => CAT.keyOf(x), f = (q) => TM.findRow(rows, q, k, k);
  expect(f({ sid: "s", model: "M", engine: "B-2" })).toBe("s|M@B2");
  expect(f({ sid: "s", model: "M", engine: "Z-9", line: "l3" })).toBe("s|M@-");
  expect(f({ sid: "s", model: "M" })).toBe("s|M");
  expect(f({ sid: "s", model: "N", engine: "B-2" })).toBe("s|N");
  expect(f({ sid: "t", model: "M" })).toBe("t|M");
  expect(f({ sid: "s", model: "khác", line: "l4" })).toBe("s|N");
  expect(f({ sid: "s", model: "khác", line: "zz" })).toBeNull();
  expect(f({ sid: "", model: "M" })).toBeNull();
});

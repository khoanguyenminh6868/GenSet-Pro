// Chỉ mục tab Tổ máy dựng trong worker (tang-toc-to-may Q1, điều phối 12/12/2026): catalog-worker.js dựng GenbidToMay.indexOf cùng
// danh mục, gửi / lưu trong cat.gsRows kèm băm to-may.js (cat.gsCode); trang chỉ dùng khi băm = to-may.js của trang. Mọi đường phải
// ra CÙNG danh sách (so với indexOf ở Node): worker mới, F5 đọc bản lưu, bản lưu cũ không có chỉ mục, băm lệch, không có worker,
// worker cũ (không nạp to-may.js).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const IDS = ["awt-aiweite", "biao-xiamen", "superwatt-swt"];
const EXTRA = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8"))]));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const SUPS = [...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)];
const ROWS = TM.indexOf(CAT.build(SUPS.filter((s) => s.status !== "incomplete")), CAT.gensetKeyOf);
const TM_SHA = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "web", "to-may.js"))).digest("hex");
const WORKER = fs.readFileSync(path.join(ROOT, "web", "catalog-worker.js"), "utf8");

test.use({ patch: { colls: { supplier: EXTRA } } });

const shownIds = (page) => page.locator("#catList tr[data-catitem]").evaluateAll((rs) => rs.map((r) => r.dataset.catitem));
// Danh sách mặc định (công suất tăng dần) như cách cũ: số đếm, 60 dòng đầu, số thanh tab.
async function sameList(page) {
  await expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
  const want = TM.sortRows(ROWS, "power", (x) => x);
  await expect(page.locator("#catCount")).toHaveText(TM.countText(ROWS));
  await expect(page.locator('#catBody [data-catkind="genset"] .c')).toHaveText(String(TM.countsOf(ROWS).models));
  await expect.poll(() => shownIds(page)).toEqual(want.slice(0, 60).map((r) => r.id));
  // Tìm + mở một dòng (Gợi ý → chi tiết dùng cùng chỉ mục: byId).
  const r = ROWS.find((x) => x.sid === "awt-aiweite");
  await page.locator("#gsQ").fill(r.model);
  await page.locator(`#catList tr[data-catitem="${r.id}"] .hlname`).click();
  await expect(page.locator("#catBack")).toBeVisible();
  await page.locator("#catBack").click();
  await page.locator("#gsQ").fill("");
}
// Bản lưu trong IndexedDB "genbid-catalog" (store "built", khoá "cat"): đọc vài số, hoặc sửa bằng fn (chuỗi thân hàm, đối số cat).
const saved = (page, fix) => page.evaluate((fix) => new Promise((res) => {
  const o = indexedDB.open("genbid-catalog");
  o.onsuccess = () => {
    const t = o.result.transaction("built", "readwrite"), s = t.objectStore("built"), g = s.get("cat");
    let out = null;
    g.onsuccess = () => {
      const cat = g.result;
      out = cat ? { rows: Array.isArray(cat.gsRows) ? cat.gsRows.length : null, code: cat.gsCode ?? null, uses: !!cat.gsRows?.[0]?.uses?.length } : null;
      if (cat && fix) { new Function("cat", fix)(cat); s.put(cat, "cat"); }
    };
    t.oncomplete = () => { o.result.close(); res(out); };
  };
}), fix || null);
const savedReady = (page) => expect.poll(() => saved(page).then((x) => x?.rows ?? -1), { timeout: 30000 }).toBe(ROWS.length);

test("worker dựng chỉ mục cùng danh mục: lưu kèm băm to-may.js, F5 đọc bản lưu ra cùng danh sách", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#to-may");
  await sameList(page);
  await savedReady(page);
  expect(await saved(page)).toEqual({ rows: ROWS.length, code: TM_SHA, uses: true });
  await page.reload();
  await sameList(page);
});

test("trang DÙNG chỉ mục của bản lưu khi băm khớp, KHÔNG dùng khi băm lệch; bản lưu cũ không có chỉ mục vẫn chạy", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#to-may");
  await sameList(page);
  await savedReady(page);
  // Băm đúng + chỉ mục bị cắt còn 5 dòng: trang hiện đúng 5 dòng đó (chứng tỏ đường dựng sẵn đang chạy).
  await saved(page, "cat.gsRows = cat.gsRows.slice(0, 5);");
  await page.reload();
  await expect(page.locator("#catCount")).toHaveText(TM.countText(ROWS.slice(0, 5)), { timeout: 60000 });
  // Băm lệch (to-may.js đổi sau khi lưu): trang tự dựng, ra đủ danh sách.
  await saved(page, "cat.gsCode = 'khac';");
  await page.reload();
  await sameList(page);
  // Bản lưu của bản trước (không có gsRows / gsCode).
  await saved(page, "delete cat.gsRows; delete cat.gsCode;");
  await page.reload();
  await sameList(page);
});

test("không có worker: trang tự dựng danh mục + chỉ mục như cũ", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => { delete window.Worker; });
  await page.goto("/#to-may");
  await sameList(page);
});

test("worker cũ (không nạp to-may.js): danh mục không có chỉ mục, trang tự dựng", async ({ page }) => {
  test.setTimeout(120000);
  const old = WORKER.replace('try { importScripts("/to-may.js"); } catch {}', "");
  expect(old).not.toBe(WORKER);
  await page.route(/\/catalog-worker\.js$/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: old }));
  await page.goto("/#to-may");
  await sameList(page);
  await expect.poll(() => saved(page).then((x) => x && x.code), { timeout: 30000 }).toBe(null);
  expect((await saved(page)).rows).toBe(null);
});

test("to-may.js không tải được trong worker: danh mục vẫn dựng ở worker, trang tự dựng chỉ mục", async ({ page }) => {
  test.setTimeout(120000);
  // importScripts lỗi (mạng) chỉ được bắt bằng try: worker vẫn trả danh mục.
  await page.route(/\/catalog-worker\.js$/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: WORKER.replace('importScripts("/to-may.js")', 'importScripts("/khong-co-to-may.js")') }));
  await page.goto("/#to-may");
  await sameList(page);
  await expect.poll(() => saved(page).then((x) => x && "ok"), { timeout: 30000 }).toBe("ok");
  expect((await saved(page)).rows).toBe(null);
});

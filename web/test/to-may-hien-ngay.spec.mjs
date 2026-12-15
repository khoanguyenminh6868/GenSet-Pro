// Tab "Tổ máy" hiện ngay (to-may-hien-ngay, điều phối 13/12/2026; Khoa: "mỗi lần vào từng tổ máy thì phải tải lại data mất vài
// giây"; sửa soát #1633): doc động cơ / đầu phát / BĐK đồng bộ nền về IndexedDB khi vào tab (api/specstd.js ?sync=part, con trỏ
// keyset); doc tổ máy tải khi mở (song song với dấu + bộ phận) rồi nhớ theo từng model đã mở, dưới đúng dấu. Mở từ kho vẫn đọc lại
// phần đầu của dấu ở nền ("đang đăng"). Dữ liệu: hồ sơ thật jiuan-power + hồ sơ hãng BĐK, bản chuẩn = standardOf THẬT, dòng ?sync
// dựng như DB (MỖI doc MỘT dòng, syncRowOf của API). Mạng chậm giả lập: patch.specstdDelayMs. HIEN_NGAY_SHOT=<thư mục> thì chụp ảnh;
// HIEN_NGAY_DELAY=<ms> đổi độ trễ (mặc định 300).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const IDS = ["jiuan-power", "deep-sea-electronics", "smartgen", "comap"];
const EXTRA = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8"))]));
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { gensetModelOf, partDocOf, syncRowOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
await import(pathToFileURL(path.join(ROOT, "web", "to-may.js")).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const SUPS = [...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)];
const ALL = standardOf(SUPS), DOCS = ALL.filter((d) => d.part === "genset");
const PARTS = Object.fromEntries(ALL.filter((d) => d.part !== "genset").map((d) => [d.id, partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, d.part, d.key)]));
const GENSET = Object.fromEntries(DOCS.map((d) => [d.supplierId, Object.fromEntries(Object.entries(d.models).map(([k, m]) => [k, gensetModelOf({ id: d.id, hash: d.hash }, m, k, "model")]))]));
// Bảng spec_std bộ phận như DB: mỗi doc một dòng; một lượt đăng = một updated_at. Hai lượt: nửa đầu AT1, nửa sau AT1B (nhóm CUỐI).
const AT1 = "2026-12-13T09:00:00.000+00:00", AT1B = "2026-12-13T09:30:00.000+00:00", AT2 = "2026-12-13T10:00:00.000+00:00";
const partRows = ALL.filter((d) => d.part !== "genset").sort((a, b) => a.id.localeCompare(b.id));
const TABLE = partRows.map((d, i) => syncRowOf({ id: d.id, part: d.part, hash: d.hash, updated_at: i < partRows.length / 2 ? AT1 : AT1B, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }));
const ROWS = TM.indexOf(CAT.build(SUPS.filter((s) => s.status !== "incomplete")), CAT.gensetKeyOf);
const withCtl = (t) => ROWS.find((r) => r.sid === "jiuan-power" && r.controllers.some((c) => c.text === t));
const R = withCtl("Deep Sea DSE7320 / SmartGen HGM6120 (AMF + ATS)"), R2 = withCtl("DSE7320 / SmartGen");
const DELAY = Number(process.env.HIEN_NGAY_DELAY) || 300;
const SHOT = process.env.HIEN_NGAY_SHOT;
const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, name), fullPage: false }); } };

test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET, specstdPart: PARTS, specstdSync: { part: TABLE }, specstdDelayMs: DELAY } });
const listReady = (page) => expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
const calls = (page) => page.evaluate(() => ({ genset: (window.__gb.specstdGenset || []).length, part: (window.__gb.specstdPart || []).length, head: (window.__gb.specstdMeta || []).filter((x) => x === "head").length, sync: (window.__gb.specstdSync || []).map((c) => c.kind + ":" + (c.cursor ? `${c.cursor.since}|${c.cursor.after}` : "-")) }));
// Bấm mở r và đo ms tới khi khối tổ máy + khối bộ điều khiển có số (đo trong trang); window.__spun = có vòng chờ ở khung hình nào.
async function openTimed(page, r, mobile = false) {
  if (await page.locator("#catBack").isVisible().catch(() => false)) { await page.locator("#catBack").click(); await listReady(page); }
  if (mobile && !(await page.locator("#gsSup").isVisible())) await openFilter(page);
  await page.locator("#gsSup").selectOption(r.sid);
  await page.locator("#gsQ").fill(r.model);
  await expect(page.locator(`#catList tr[data-catitem="${r.id}"]`)).toBeVisible();
  return page.evaluate((id) => new Promise((res) => {
    const t0 = performance.now();
    window.__spun = false;
    document.querySelector(`#catList tr[data-catitem="${CSS.escape(id)}"] .hlname`).click();
    const tick = () => { if (document.querySelector("#catBody .loading")) window.__spun = true; return document.querySelector("#catBody dl.tmkv") && document.querySelector("#catBody .tmctl .ctlsec") ? res(Math.round(performance.now() - t0)) : performance.now() - t0 > 30000 ? res(-1) : requestAnimationFrame(tick); };
    tick();
  }), r.id);
}
// Đọc kho mà không tạo kho rỗng thay trang.
const idb = (page, fn) => page.evaluate((src) => new Promise((res) => { try { const r = indexedDB.open("genbid-specstd"); r.onupgradeneeded = () => r.transaction.abort(); r.onsuccess = () => { const d = r.result; try { new Function("d", "res", src)(d, (v) => { d.close(); res(v); }); } catch { d.close(); res(null); } }; r.onerror = () => res(null); } catch { res(null); } }), fn);
const syncAt = (page) => idb(page, 'const g = d.transaction("meta").objectStore("meta").get("sync-v3"); g.onsuccess = () => res(g.result?.at || null); g.onerror = () => res(null);');
const recOf = (page, id) => idb(page, `const g = d.transaction("doc").objectStore("doc").get(${JSON.stringify(id)}); g.onsuccess = () => res(g.result ?? null); g.onerror = () => res(null);`);
const synced = (page, at = "auto") => expect.poll(() => syncAt(page), { timeout: 60000 }).toBe(at);
const meta = (at, extra = {}) => ({ v: 1, state: "done", at, readers: { "web/catalog.js": "auto" }, ahead: [], suppliers: "auto", ...extra });

test("dữ liệu thử", () => {
  expect(R && R2 && R.id !== R2.id).toBeTruthy();
  expect(TABLE.length).toBe(partRows.length);
  expect(new Set(TABLE.map((x) => x.at))).toEqual(new Set([AT1, AT1B]));
});

test("ba số: mở lần đầu (chưa có kho), mở tổ máy chưa từng xem (kho bộ phận đủ), sau F5 (đã mở)", async ({ page }) => {
  test.setTimeout(240000);
  // 1. Lần đầu: đồng bộ treo → tải doc tổ máy + bộ phận song song.
  await page.addInitScript(() => { if (!sessionStorage.getItem("hn-1")) { sessionStorage.setItem("hn-1", "1"); window.__gbPatch = { ...window.__gbPatch, specstdSync: () => new Promise(() => {}) }; } });
  await page.goto("/#to-may");
  await listReady(page);
  const t1 = await openTimed(page, R);
  let c = await calls(page);
  expect(c.genset).toBe(1);
  expect(c.part).toBeGreaterThan(0);
  expect(t1).toBeLessThan(DELAY * 3.5); // dấu || doc || bộ phận, rồi phần đầu của dấu: ~2 vòng (cách cũ nối tiếp ≥ 4)
  // 2. Tải lại: đồng bộ chạy xong → mở tổ máy CHƯA từng xem: doc tổ máy tải (1 yêu cầu), bộ phận 0 yêu cầu.
  await page.reload();
  await listReady(page);
  await synced(page);
  let before = await calls(page);
  const t2 = await openTimed(page, R2);
  c = await calls(page);
  expect(c.genset - before.genset).toBe(1);
  expect(c.part - before.part).toBe(0);
  // 3. F5 rồi mở lại tổ máy đã xem: 0 yêu cầu doc, không vòng chờ.
  await page.reload();
  await listReady(page);
  await page.waitForTimeout(DELAY * 3);
  before = await calls(page);
  const t3 = await openTimed(page, R2);
  c = await calls(page);
  expect(c.genset - before.genset).toBe(0);
  expect(c.part - before.part).toBe(0);
  expect(await page.evaluate(() => window.__spun)).toBe(false);
  expect(t3).toBeLessThan(DELAY); // không chờ mạng (một yêu cầu bất kỳ tốn DELAY)
  console.log(`BA SỐ (trễ ${DELAY} ms / yêu cầu): lần đầu ${t1} ms · tổ máy chưa từng xem ${t2} ms · sau F5 (đã mở) ${t3} ms`);
  await shot(page, "hien-ngay-sau-f5-may-tinh.png");
});

test("soát #1633 lỗi 1: doc bộ phận đổi khi đang ở nhóm updated_at CUỐI của con trỏ vẫn được tải về (dữ liệu dạng DB)", async ({ page }) => {
  test.setTimeout(240000);
  await page.goto("/#to-may");
  await listReady(page);
  await synced(page);
  const last = TABLE.filter((x) => x.at === AT1B), moved = last[Math.floor(last.length / 2)];
  expect((await recOf(page, moved.id))?.hash).toBe(moved.hash);
  // Lượt đăng 2: doc đó ghi lại → RỜI nhóm AT1B sang AT2 (DB chỉ có một dòng mỗi doc), dấu mới.
  const next = TABLE.map((x) => (x.id === moved.id ? { ...x, hash: "h-moi", at: AT2 } : x));
  await page.addInitScript((t) => { window.__gbPatch = { ...window.__gbPatch, specstdSync: { part: t.next }, specstdMeta: t.meta }; }, { next, meta: meta("auto-2") });
  await page.reload();
  await listReady(page);
  await synced(page, "auto-2");
  expect((await recOf(page, moved.id))?.hash).toBe("h-moi");
  const c = await calls(page);
  expect(c.sync.every((x) => x !== "part:-")).toBe(true); // không tải lại từ đầu
});

test("soát #1633 lỗi 2: mở từ kho mà dấu trên máy chủ đã đổi / đang đăng → câu 'đang đăng', không hiện số bản cũ", async ({ page }) => {
  test.setTimeout(240000);
  await page.goto("/#to-may");
  await listReady(page);
  await synced(page);
  await openTimed(page, R); // doc tổ máy vào kho
  await page.reload();
  await listReady(page);
  await page.waitForTimeout(DELAY * 3);
  // Lượt đăng bắt đầu sau khi vào tab: phần đầu của dấu đổi.
  await page.evaluate(() => { window.__gbPatch.specstdMetaHead = { state: "writing", at: "w" }; });
  await page.locator("#gsSup").selectOption(R.sid);
  await page.locator("#gsQ").fill(R.model);
  await page.locator(`#catList tr[data-catitem="${R.id}"] .hlname`).click();
  await expect(page.locator("#catBody .note").first()).toContainText("Bản chuẩn đang được đăng lại");
  await expect(page.locator("#catBody dl.tmkv:not(.tmpart)")).toHaveCount(0);
  await expect(page.locator("#catBody .tmctl .ctlsec")).toHaveCount(0);
  expect((await calls(page)).genset).toBe(0);
});

test("NCC vừa sửa trên web sau lần đăng: kho có doc vẫn không hiện số, câu lý do (như cũ)", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("/#to-may");
  await listReady(page);
  await synced(page);
  await openTimed(page, R);
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdMeta: { v: 1, state: "done", at: "auto", readers: { "web/catalog.js": "auto" }, ahead: [], suppliers: "auto", autoDrop: ["jiuan-power"] } }; });
  await page.reload();
  await listReady(page);
  await page.waitForTimeout(DELAY * 3);
  await page.locator("#gsSup").selectOption(R.sid);
  await page.locator("#gsQ").fill(R.model);
  await page.locator(`#catList tr[data-catitem="${R.id}"] .hlname`).click();
  await expect(page.locator("#catBody .note").first()).toContainText("Nhà cung cấp này vừa sửa trên web, bản chuẩn chưa tính tới.");
  await expect(page.locator("#catBody dl.tmkv:not(.tmpart)")).toHaveCount(0);
});

test("đang đăng khi vào tab: không đồng bộ; đồng bộ lỗi: tải từng doc như cũ", async ({ page }) => {
  test.setTimeout(180000);
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdSync: "fail", specstdFailStatus: 500 }; });
  await page.goto("/#to-may");
  await listReady(page);
  expect(await openTimed(page, R)).toBeGreaterThan(0);
  expect((await calls(page)).genset).toBe(1);
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdSync: undefined, specstdMeta: { v: 1, state: "writing", at: "w", readers: { "web/catalog.js": "auto" }, ahead: [], suppliers: "auto" } }; });
  await page.reload();
  await listReady(page);
  await page.waitForTimeout(DELAY * 3);
  expect((await calls(page)).sync).toEqual([]);
});

test("hết quyền giữa chừng (401 / 403): kho bị xoá khỏi máy; shim.js xoá kho khi đăng xuất / không còn quyền", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("/#to-may");
  await listReady(page);
  await synced(page);
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdSync: "fail", specstdFailStatus: 403, specstdMeta: { v: 1, state: "done", at: "auto-3", readers: { "web/catalog.js": "auto" }, ahead: [], suppliers: "auto" } }; });
  await page.reload();
  await listReady(page);
  await expect.poll(() => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).includes("genbid-specstd")), { timeout: 30000 }).toBe(false);
  const shim = fs.readFileSync(path.join(ROOT, "web", "shim.js"), "utf8");
  expect(shim).toMatch(/wipe: \(\) => \{ for \(const n of \[[^\]]*"genbid-specstd"/);
});

test("kho trùng tên bị mở trước mà không có store: trang mở lại ở phiên bản kế và đồng bộ được", async ({ page }) => {
  test.setTimeout(180000);
  await page.addInitScript(() => { try { const r = indexedDB.open("genbid-specstd"); r.onsuccess = () => r.result.close(); } catch {} });
  await page.goto("/#to-may");
  await listReady(page);
  await synced(page);
  expect(await page.evaluate(async () => (await indexedDB.databases()).find((d) => d.name === "genbid-specstd")?.version)).toBeGreaterThan(1);
});

for (const kind of ["open treo", "giao dịch treo"]) test(`soát #1633 lần 2 M1: IndexedDB ${kind} (không bao giờ trả lời): chi tiết vẫn mở bằng đường mạng sau ≤ 1,5 s, thôi dùng kho`, async ({ page }) => {
  test.setTimeout(180000);
  await page.addInitScript((k) => {
    const real = indexedDB.open.bind(indexedDB);
    indexedDB.open = (name, v) => {
      if (name !== "genbid-specstd") return v ? real(name, v) : real(name);
      if (k === "open treo") return {}; // không onsuccess / onerror nào được gọi
      const r = v ? real(name, v) : real(name);
      // Mở được, nhưng mọi giao dịch không bao giờ xong (yêu cầu không gọi lại, giao dịch không oncomplete).
      r.addEventListener("success", () => { r.result.transaction = () => ({ objectStore: () => ({ get: () => ({}), put: () => ({}), delete: () => ({}) }) }); }, { once: true });
      return r;
    };
  }, kind);
  await page.goto("/#to-may");
  await listReady(page);
  const t = await openTimed(page, R);
  console.log(`IndexedDB ${kind}: mở chi tiết ${t} ms`);
  expect(t).toBeGreaterThan(0);
  expect(t).toBeLessThan(1500 + DELAY * 4);
  expect((await calls(page)).genset).toBe(1);
  // Mở model khác: kho đã bị bỏ trong trang này, không chờ lại 1,5 s.
  const t2 = await openTimed(page, R2);
  expect(t2).toBeGreaterThan(0);
  expect(t2).toBeLessThan(DELAY * 4);
});

test.describe("điện thoại 390", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("sau F5 mở ngay tổ máy đã xem, không tràn ngang", async ({ page }) => {
    test.setTimeout(180000);
    await page.goto("/#to-may");
    await listReady(page);
    await synced(page);
    await openTimed(page, R, true);
    await page.reload();
    await listReady(page);
    await page.waitForTimeout(DELAY * 3);
    const before = await calls(page);
    const t = await openTimed(page, R, true);
    const c = await calls(page);
    console.log(`điện thoại sau F5 (đã mở): ${t} ms`);
    expect(c.genset - before.genset).toBe(0);
    expect(await page.evaluate(() => window.__spun)).toBe(false);
    expect(t).toBeLessThan(DELAY);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await shot(page, "hien-ngay-sau-f5-dien-thoai.png");
  });
});

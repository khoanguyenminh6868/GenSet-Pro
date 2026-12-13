// Tab "Tổ máy" hiện ngay (to-may-hien-ngay, điều phối 13/12/2026; Khoa: "mỗi lần vào từng tổ máy thì phải tải lại data mất vài
// giây"): bản chuẩn đồng bộ nền về IndexedDB khi vào tab (api/specstd.js ?sync), mở một tổ máy đọc kho (0 yêu cầu mạng) khi kho đủ
// cho dấu đang dùng; chưa đủ thì tải từng model, dấu + doc + bộ phận SONG SONG. Dữ liệu: hồ sơ thật jiuan-power + hồ sơ hãng BĐK
// (có khối bộ điều khiển), bản chuẩn = standardOf THẬT, dòng ?sync dựng bằng syncRowOf của API. Mạng chậm giả lập:
// patch.specstdDelayMs. HIEN_NGAY_SHOT=<thư mục> thì chụp ảnh; HIEN_NGAY_DELAY=<ms> đổi độ trễ (mặc định 300).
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
// Dòng ?sync như API trả (cùng hàm cắt của API), một lượt đăng = một updated_at.
const AT1 = "2026-12-13T09:00:00.000+00:00", AT2 = "2026-12-13T10:00:00.000+00:00";
const syncOf = (at, docs = ALL) => ({
  genset: docs.filter((d) => d.part === "genset").map((d) => syncRowOf({ id: d.id, hash: d.hash, updated_at: at, models: d.models }, "genset")).sort((a, b) => a.id.localeCompare(b.id)),
  part: docs.filter((d) => d.part !== "genset").map((d) => syncRowOf({ id: d.id, part: d.part, hash: d.hash, updated_at: at, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, "part")).sort((a, b) => a.id.localeCompare(b.id)),
});
const ROWS = TM.indexOf(CAT.build(SUPS.filter((s) => s.status !== "incomplete")), CAT.gensetKeyOf);
const R = ROWS.find((r) => r.sid === "jiuan-power" && r.controllers.some((c) => c.text === "Deep Sea DSE7320 / SmartGen HGM6120 (AMF + ATS)"));
const DELAY = Number(process.env.HIEN_NGAY_DELAY) || 300;
const SHOT = process.env.HIEN_NGAY_SHOT;
const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, name), fullPage: false }); } };

test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET, specstdPart: PARTS, specstdSync: syncOf(AT1), specstdDelayMs: DELAY } });
const listReady = (page) => expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
const calls = (page) => page.evaluate(() => ({ genset: (window.__gb.specstdGenset || []).length, part: (window.__gb.specstdPart || []).length, sync: (window.__gb.specstdSync || []).map((c) => c.kind + ":" + (c.cursor?.since || "-") + ":" + (c.cursor?.skip ?? "-")) }));
// Bấm mở R và đo ms tới khi khối tổ máy + khối bộ điều khiển có số (đo trong trang: không tính độ trễ của Playwright).
async function openTimed(page, mobile = false) {
  if (mobile) await openFilter(page);
  await page.locator("#gsSup").selectOption(R.sid);
  await page.locator("#gsQ").fill(R.model);
  const tr = page.locator(`#catList tr[data-catitem="${R.id}"]`);
  await expect(tr).toBeVisible();
  return page.evaluate((id) => new Promise((res) => {
    // window.__spun: có vòng chờ (.loading) hiện ở bất kỳ khung hình nào giữa lúc bấm và lúc đủ số.
    const t0 = performance.now();
    window.__spun = false;
    document.querySelector(`#catList tr[data-catitem="${CSS.escape(id)}"] .hlname`).click();
    const tick = () => { if (document.querySelector("#catBody .loading")) window.__spun = true; return document.querySelector("#catBody dl.tmkv") && document.querySelector("#catBody .tmctl .ctlsec") ? res(Math.round(performance.now() - t0)) : performance.now() - t0 > 30000 ? res(-1) : requestAnimationFrame(tick); };
    tick();
  }), R.id);
}
const syncAt = (page) => page.evaluate(() => new Promise((res) => { try { const r = indexedDB.open("genbid-specstd"); r.onupgradeneeded = () => r.transaction.abort(); /* chưa có: đừng tạo kho rỗng thay trang */ r.onsuccess = () => { try { const g = r.result.transaction("meta").objectStore("meta").get("sync"); g.onsuccess = () => { r.result.close(); res(g.result?.at || null); }; g.onerror = () => res(null); } catch { r.result.close(); res(null); } }; r.onerror = () => res(null); } catch { res(null); } }));
const synced = (page) => expect.poll(() => syncAt(page), { timeout: 60000 }).toBeTruthy();

test("dữ liệu thử", () => {
  expect(R).toBeTruthy();
  expect(syncOf(AT1).genset.length).toBe(DOCS.length);
});

test("lần đầu: đồng bộ nền khi vào tab, danh sách không chờ; bấm trước khi xong thì tải riêng model, dấu + doc + bộ phận song song", async ({ page }) => {
  test.setTimeout(180000);
  // Đồng bộ treo (mạng rất chậm): danh sách vẫn hiện, chi tiết đi đường tải từng model.
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdSync: () => new Promise(() => {}) }; });
  await page.goto("/#to-may");
  await listReady(page);
  const t = await openTimed(page);
  const c = await calls(page);
  console.log(`lần đầu (đồng bộ chưa xong, trễ ${DELAY} ms / yêu cầu): ${t} ms; doc tổ máy ${c.genset}, doc bộ phận ${c.part}`);
  expect(t).toBeGreaterThan(0);
  expect(c.genset).toBe(1);
  expect(c.part).toBeGreaterThan(0);
  expect(c.sync.length).toBeGreaterThan(0);
  // Song song: dấu, doc tổ máy, bộ phận cùng lúc rồi đọc lại phần đầu của dấu = ~2 vòng chờ (cách cũ nối tiếp ≥ 4 vòng).
  expect(t).toBeLessThan(DELAY * 3.5);
});

test("lần hai và sau F5: kho trên máy, 0 yêu cầu mạng, không vòng chờ khi mở; lần đăng sau chỉ tải doc đổi", async ({ page }) => {
  test.setTimeout(240000);
  await page.goto("/#to-may");
  await listReady(page);
  await synced(page);
  let c = await calls(page);
  expect(c.sync.slice(0, 2).sort()).toEqual(["genset:-:-", "part:-:-"]); // lần đầu: từ đầu, hai loại song song
  await page.reload();
  await listReady(page);
  // Sau F5: dấu đọc lúc vào tab; đợi đọc xong rồi mới bấm (người dùng bấm sau khi thấy danh sách).
  await page.waitForFunction(() => (window.__gb.specstdMeta || []).length > 0);
  await page.waitForTimeout(DELAY * 3);
  const before = await calls(page);
  const t = await openTimed(page);
  c = await calls(page);
  console.log(`sau F5 (kho đủ): ${t} ms; doc tổ máy ${c.genset - before.genset}, doc bộ phận ${c.part - before.part}, đồng bộ ${c.sync.length - before.sync.length}`);
  expect(c.genset - before.genset).toBe(0);
  expect(c.part - before.part).toBe(0);
  expect(t).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__spun)).toBe(false); // không vòng chờ
  // Không chờ mạng: một yêu cầu bất kỳ đã tốn DELAY. Số thật in ở dòng trên (một worker: 17–79 ms; CI chạy song song chậm hơn).
  expect(t).toBeLessThan(DELAY);
  await expect(page.locator(".tmctl").first()).toContainText("Datasheet của Deep Sea");
  await shot(page, "hien-ngay-sau-f5-may-tinh.png");
  // Lượt đăng mới (dấu khác, một doc tổ máy đổi): chỉ tải dòng sau con trỏ.
  const changed = { ...syncOf(AT1), genset: [...syncOf(AT1).genset, { ...syncOf(AT2).genset.find((x) => x.id === "genset:jiuan-power"), hash: "h2" }] };
  await page.addInitScript((s) => { window.__gbPatch = { ...window.__gbPatch, specstdSync: s, specstdMeta: { v: 1, state: "done", at: "auto-2", readers: { "web/catalog.js": "auto" }, ahead: [], suppliers: "auto" } }; }, changed);
  await page.reload();
  await listReady(page);
  await expect.poll(() => syncAt(page), { timeout: 60000 }).toBe("auto-2");
  c = await calls(page);
  // Chỉ hỏi tiếp từ con trỏ (không tải lại từ đầu), và chỉ nhận dòng đổi.
  expect(c.sync.every((x) => !x.endsWith(":-:-"))).toBe(true);
  const got = await page.evaluate(() => window.__gb.specstdSync.length);
  expect(got).toBe(2);
  expect(c.sync.some((x) => x.startsWith(`genset:${AT1}:`))).toBe(true);
  console.log(`lần đăng sau: đồng bộ ${JSON.stringify(c.sync)}`);
});

test("NCC vừa sửa trên web sau lần đăng: kho có doc vẫn không hiện số, câu lý do (như cũ)", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("/#to-may");
  await listReady(page);
  await synced(page);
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

test("đang đăng (dấu writing): không đồng bộ, không dùng kho; đồng bộ lỗi: tải từng model như cũ", async ({ page }) => {
  test.setTimeout(180000);
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdSync: "fail", specstdFailStatus: 500 }; });
  await page.goto("/#to-may");
  await listReady(page);
  const t = await openTimed(page);
  expect(t).toBeGreaterThan(0);
  expect((await calls(page)).genset).toBe(1);
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdSync: undefined, specstdMeta: { v: 1, state: "writing", at: "w", readers: { "web/catalog.js": "auto" }, ahead: [], suppliers: "auto" } }; });
  await page.reload();
  await listReady(page);
  await page.waitForTimeout(DELAY * 3);
  expect((await calls(page)).sync).toEqual([]);
});

test("hết quyền giữa chừng (401): kho bị xoá khỏi máy; shim.js xoá kho khi đăng xuất / không còn quyền", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("/#to-may");
  await listReady(page);
  await synced(page);
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdSync: "fail", specstdFailStatus: 401, specstdMeta: { v: 1, state: "done", at: "auto-3", readers: { "web/catalog.js": "auto" }, ahead: [], suppliers: "auto" } }; });
  await page.reload();
  await listReady(page);
  await expect.poll(() => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).includes("genbid-specstd")), { timeout: 30000 }).toBe(false);
  const shim = fs.readFileSync(path.join(ROOT, "web", "shim.js"), "utf8");
  expect(shim).toMatch(/wipe: \(\) => \{ for \(const n of \[[^\]]*"genbid-specstd"/);
});

test("kho trùng tên bị mở trước mà không có store (công cụ khác / bản cũ): trang mở lại ở phiên bản kế và đồng bộ được", async ({ page }) => {
  test.setTimeout(180000);
  await page.addInitScript(() => { try { const r = indexedDB.open("genbid-specstd"); r.onsuccess = () => r.result.close(); } catch {} });
  await page.goto("/#to-may");
  await listReady(page);
  await synced(page);
  expect(await page.evaluate(async () => (await indexedDB.databases()).find((d) => d.name === "genbid-specstd")?.version)).toBeGreaterThan(1);
});

test.describe("điện thoại 390", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("sau F5 mở ngay, không tràn ngang", async ({ page }) => {
    test.setTimeout(180000);
    await page.goto("/#to-may");
    await listReady(page);
    await synced(page);
    await page.reload();
    await listReady(page);
    await page.waitForTimeout(DELAY * 3);
    const t = await openTimed(page, true);
    console.log(`điện thoại sau F5: ${t} ms`);
    expect(t).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.__spun)).toBe(false);
    expect(t).toBeLessThan(DELAY);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await shot(page, "hien-ngay-sau-f5-dien-thoai.png");
  });
});

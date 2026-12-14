// Tab "Tổ máy", khối "Thông số bộ điều khiển" của chi tiết (to-may-bdk, điều phối 13/12/2026): chữ ô "controller" của dòng nguồn →
// model theo controllersIn (cùng bộ nhận của cột / ô lọc) → doc bản chuẩn theo GenbidSpecStd.ctlDocsOf (đời NCC không ghi thì doc của
// đời có datasheet, tiêu đề ghi rõ + "cần hỏi lại"); ô hai bộ hiện cả hai; không nhận ra thì ghi chữ nguồn + "chưa có datasheet".
// Dữ liệu: hồ sơ thật jiuan-power (ô một / hai bộ, "DSE7320 / SmartGen"), eastern-lion-fuan ("RUIFEN6120", "Mebay 6120"), và hồ sơ
// hãng deep-sea-electronics / smartgen / comap (datasheet). Bản chuẩn giả = standardOf THẬT, cắt như api/specstd.js.
// BDK_TM_SHOT=<thư mục> thì chụp ảnh.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const IDS = ["jiuan-power", "eastern-lion-fuan", "deep-sea-electronics", "smartgen", "comap"];
// soát #1631 lỗi 2: dữ liệu hôm nay không có ô ghi đuôi viết cách, nên hai ô của jiuan-power đổi chữ thành dạng đó (chỉ trong test).
const SWAP = [["| Controller | Deepsea DSE7320\"", "| Controller | Deepsea 6120 MKII\""], ["| Controller | Deep Sea DSE7320 / SmartGen HGM6120\"", "| Controller | HGM 6120 U\""]];
const readRec = (id) => { let t = fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8"); if (id === "jiuan-power") for (const [a, b] of SWAP) { if (!t.includes(a)) throw new Error(`thiếu ${a}`); t = t.split(a).join(b); } return JSON.parse(t); };
const EXTRA = Object.fromEntries(IDS.map((id) => [id, readRec(id)]));
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { gensetModelOf, partDocOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
await import(pathToFileURL(path.join(ROOT, "web", "to-may.js")).href);
await import(pathToFileURL(path.join(ROOT, "web", "spec-std.js")).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog, SS = globalThis.GenbidSpecStd;
const SUPS = [...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)];
const ALL = standardOf(SUPS), DOCS = ALL.filter((d) => d.part === "genset");
const PARTS = Object.fromEntries(ALL.filter((d) => d.part !== "genset").map((d) => [d.id, partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, d.part, d.key)]));
const GENSET = Object.fromEntries(DOCS.map((d) => [d.supplierId, Object.fromEntries(Object.entries(d.models).map(([k, m]) => [k, gensetModelOf({ id: d.id, hash: d.hash }, m, k, "model")]))]));
const BUILT = CAT.build(SUPS.filter((s) => s.status !== "incomplete"));
const ROWS = TM.indexOf(BUILT, CAT.gensetKeyOf);
const SHOT = process.env.BDK_TM_SHOT;
const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, name), fullPage: false }); } };
const rowWith = (sid, text) => ROWS.find((r) => r.sid === sid && r.controllers.some((c) => c.text === text));
const sections = (key) => SS.groupOf("ctl", PARTS[`controller:${key}`].fields).sections.length;

test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET, specstdPart: PARTS } });
const listReady = (page) => expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
async function open(page, r) {
  // Mở lần sau trong cùng trang: "← Danh sách" (danh mục đã dựng), không nạp lại trang.
  if (await page.locator("#catBack").isVisible().catch(() => false)) await page.locator("#catBack").click();
  else await page.goto("/#to-may");
  await listReady(page);
  await page.locator("#gsSup").selectOption(r.sid);
  await page.locator("#gsQ").fill(r.model);
  await page.locator(`#catList tr[data-catitem="${r.id}"] .hlname`).click();
  await expect(page.locator("#catBody h3")).toContainText(r.model);
}
const ctlBlock = (page) => page.locator(".tmparthead", { hasText: "Thông số bộ điều khiển" });

test("dữ liệu thử có đủ ca", () => {
  for (const [sid, t] of [["jiuan-power", "Deep Sea DSE7320 / SmartGen HGM6120 (AMF + ATS)"], ["jiuan-power", "DSE7320 / SmartGen"], ["eastern-lion-fuan", "RUIFEN6120"], ["eastern-lion-fuan", "Mebay 6120"]]) expect(rowWith(sid, t), `${sid} ${t}`).toBeTruthy();
  for (const k of ["DSE7320MKII", "HGM6120N"]) expect(SS.groupOf("ctl", PARTS[`controller:${k}`]?.fields), k).toBeTruthy();
  // Doc của mã trơ (DSE7320) không có số bộ điều khiển: phải lấy đời có tờ hãng.
  expect(SS.groupOf("ctl", PARTS["controller:DSE7320"]?.fields || {})).toBeNull();
  expect(ROWS.some((r) => r.sid === "jiuan-power" && !r.controllers.length)).toBeTruthy();
});

test("ô ghi hai bộ: hiện cả hai, 'một trong hai, theo nguồn'; DSE7320 không ghi đời → datasheet DSE7320 MKII, 'cần hỏi lại'", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1280, height: 900 });
  const r = rowWith("jiuan-power", "Deep Sea DSE7320 / SmartGen HGM6120 (AMF + ATS)");
  await open(page, r);
  await expect(ctlBlock(page)).toBeVisible();
  const body = page.locator("#catBody");
  await expect(body).toContainText('Ô nguồn ghi "Deep Sea DSE7320 / SmartGen HGM6120 (AMF + ATS)": một trong hai bộ điều khiển, theo nguồn (Deep Sea DSE7320 hoặc SmartGen HGM6120).');
  const blocks = page.locator(".tmctl");
  await expect(blocks).toHaveCount(2);
  const dse = blocks.nth(0), hgm = blocks.nth(1); // thứ tự như ô nguồn ghi
  await expect(dse).toContainText(`Datasheet của Deep Sea ${PARTS["controller:DSE7320MKII"].model}`);
  await expect(dse).toContainText("không ghi đời");
  await expect(dse).toContainText("cần hỏi lại NCC đời bộ điều khiển");
  // HGM6120 → HGM6120N là biến thể (hậu tố N), không phải đời (soát #1631 lỗi 3).
  await expect(blocks.nth(1)).toContainText("không ghi biến thể");
  await expect(blocks.nth(1)).not.toContainText("không ghi đời");
  await expect(dse.locator(".ctlsec")).toHaveCount(sections("DSE7320MKII"));
  await expect(hgm).toContainText(`Datasheet của SmartGen ${PARTS["controller:HGM6120N"].model}`);
  await expect(hgm.locator(".ctlsec")).toHaveCount(sections("HGM6120N"));
  // Bố cục = catStdCtlHtml (chi tiết bộ điều khiển): khối .ctlsec + dl.kv.ctl.
  await expect(dse.locator("dl.kv.ctl").first()).toBeVisible();
  // Mọi khối (Giao tiếp, Điện / cơ…) cùng một cột nhãn ≤ 210 px, không co theo nhãn dài nhất của từng khối (Khoa 14/12/2026).
  const cols = await page.locator("#catBody dl.kv.ctl").evaluateAll((ds) => ds.filter((d) => d.offsetParent).map((d) => parseFloat(getComputedStyle(d).gridTemplateColumns)));
  expect(cols.length).toBeGreaterThan(1);
  for (const x of cols) expect(x).toBe(cols[0]);
  expect(cols[0]).toBeLessThanOrEqual(210);
  await expect(dse.locator('a[data-catopen="controller"][data-catkey="DSE7320MKII"]')).toBeVisible();
  // Yêu cầu doc chạy song song, chỉ các khoá có thể là doc của hai model.
  const calls = await page.evaluate(() => window.__gb.specstdPart.filter((c) => c.part === "controller").map((c) => c.key));
  expect(calls.sort()).toEqual([...new Set([...SS.ctlDocCandidates("DSE7320", BUILT.controllers.map((e) => e.key)), ...SS.ctlDocCandidates("HGM6120", BUILT.controllers.map((e) => e.key))])].sort());
  await ctlBlock(page).evaluate((e) => e.scrollIntoView({ block: "start" }));
  await shot(page, "bdk-hai-bo-may-tinh.png");
});

test("'DSE7320 / SmartGen': hãng không model cũng là một bộ; không nhận ra / chỉ hãng / không ghi: ghi chữ nguồn, không im lặng", async ({ page }) => {
  test.setTimeout(180000);
  await open(page, rowWith("jiuan-power", "DSE7320 / SmartGen"));
  await expect(page.locator("#catBody")).toContainText("một trong hai bộ điều khiển, theo nguồn (Deep Sea DSE7320 hoặc SmartGen (không ghi model))");
  await open(page, rowWith("eastern-lion-fuan", "RUIFEN6120"));
  await expect(page.locator("#catBody")).toContainText('Nguồn ghi "RUIFEN6120": chưa nhận ra model bộ điều khiển; chưa có datasheet trong hệ thống.');
  await open(page, rowWith("eastern-lion-fuan", "Mebay 6120"));
  await expect(page.locator("#catBody")).toContainText('Nguồn ghi "Mebay 6120" (hãng Mebay, không ghi model); chưa có datasheet trong hệ thống.');
  await open(page, ROWS.find((r) => r.sid === "jiuan-power" && !r.controllers.length));
  await expect(page.locator("#catBody")).toContainText("Nhà cung cấp không ghi bộ điều khiển cho tổ máy này.");
});

test("hãng bộ điều khiển vừa sửa trên web sau lần đăng: không hiện số của doc, câu lý do", async ({ page }) => {
  test.setTimeout(120000);
  const r = rowWith("jiuan-power", "Deep Sea DSE7320 / SmartGen HGM6120 (AMF + ATS)");
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdMeta: { v: 1, state: "done", at: "x", readers: { "web/catalog.js": "auto" }, ahead: [], suppliers: "auto", autoDrop: ["deep-sea-electronics"] } }; });
  await page.goto("/#to-may");
  await listReady(page);
  await page.locator("#gsSup").selectOption(r.sid);
  await page.locator("#gsQ").fill(r.model);
  await page.locator(`#catList tr[data-catitem="${r.id}"] .hlname`).click();
  const dse = page.locator(".tmctl").nth(0);
  await expect(dse).toContainText("vừa sửa trên web");
  await expect(page.locator(".tmctl").nth(1).locator(".ctlsec").first()).toBeVisible(); // HGM6120N (smartgen) vẫn hiện
  await expect(dse.locator(".ctlsec")).toHaveCount(0);
});

test("bản chuẩn lỗi khi tải doc bộ điều khiển: câu lý do có mã HTTP, không hiện số", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdPart: "fail", specstdFailStatus: 503 }; });
  await open(page, rowWith("jiuan-power", "DSE7320 / SmartGen"));
  await expect(page.locator(".tmctl").first()).toContainText("máy chủ trả 503");
  await expect(page.locator(".tmctl .ctlsec")).toHaveCount(0);
});

// DSE6120 MKII nay có số (manual 057-236, #1638): ca "đuôi / đời chưa có số" giả doc MKII rỗng.
test.describe("giả DSE6120 MKII chưa có số", () => {
  test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET, specstdPart: { ...PARTS, "controller:DSE6120MKII": { ...PARTS["controller:DSE6120MKII"], fields: {} } } } });
  test("soát #1631: ô hai bộ mà một bộ không nhận ra; đuôi viết cách chỉ lấy doc đúng đuôi; DSE6120 nêu MKII chưa có số", async ({ page }) => {
    test.setTimeout(240000);
    await page.setViewportSize({ width: 1280, height: 900 });
    // Lỗi 1: "DSE7320 / EMCP4.4".
    await open(page, rowWith("jiuan-power", "DSE7320 / EMCP4.4"));
    const body = page.locator("#catBody");
    await expect(body).toContainText('Ô nguồn ghi "DSE7320 / EMCP4.4": một trong hai bộ điều khiển, theo nguồn (Deep Sea DSE7320 hoặc "EMCP4.4" (chưa nhận ra model)).');
    await expect(page.locator(".tmctlunk")).toContainText("EMCP4.4: chưa có datasheet trong hệ thống");
    await expect(page.locator(".tmctl").first().locator(".ctlsec").first()).toBeVisible();
    // Lỗi 2: đuôi MKII không có số → không số, không lấy MKIII, không nói "không ghi đời".
    await open(page, rowWith("jiuan-power", "Deepsea 6120 MKII"));
    await expect(body).toContainText('(Deep Sea DSE6120, đuôi "MKII"): chưa có datasheet trong hệ thống của đúng Deep Sea DSE6120 MKII; không lấy số của đời / biến thể khác.');
    await expect(page.locator(".tmctl").first()).not.toContainText("không ghi đời");
    await expect(body.locator(".ctlsec")).toHaveCount(0);
    // Đuôi U có doc riêng → đúng doc đó.
    await open(page, rowWith("jiuan-power", "HGM 6120 U"));
    await expect(body).toContainText("Datasheet của SmartGen HGM6120U");
    for (const t of ["không ghi đời", "không ghi biến thể"]) await expect(page.locator(".tmctl").first()).not.toContainText(t);
    await expect(body.locator(".ctlsec").first()).toBeVisible();
    // Lỗi 3: DSE6120 → MKIII, nói hệ thống còn MKII chưa có số.
    await open(page, rowWith("jiuan-power", "Deep Sea DSE6120 / SmartGen HGM6120"));
    await expect(page.locator(".tmctl").first()).toContainText(/Hệ thống còn DSE6120 ?MKII nhưng chưa có số\./);
  });
});

test("DSE6120 MKII có số: ô ghi MKII → đúng doc MKII; ô chỉ ghi DSE6120 → cả MKII và MKIII, hỏi lại NCC đời nào", async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 1280, height: 900 });
  const ctl = page.locator(".tmctl").first();
  await open(page, rowWith("jiuan-power", "Deepsea 6120 MKII"));
  await expect(ctl).toContainText(`Datasheet của Deep Sea ${PARTS["controller:DSE6120MKII"].model}`);
  await expect(ctl).not.toContainText("không ghi đời");
  await expect(ctl.locator(".ctlsec")).toHaveCount(sections("DSE6120MKII"));
  await open(page, rowWith("jiuan-power", "Deep Sea DSE6120 / SmartGen HGM6120"));
  await expect(ctl).toContainText("hệ thống có datasheet của 2 đời");
  await expect(ctl).toContainText("cần hỏi lại NCC đời nào");
  await expect(ctl.locator("summary", { hasText: "Datasheet của" })).toHaveCount(2); // trong mỗi đời còn ô gập của từng mục
  for (const k of ["DSE6120MKII", "DSE6120MKIII"]) await expect(ctl.locator("details.ctlfold summary", { hasText: new RegExp(`${PARTS[`controller:${k}`].model}$`) })).toHaveCount(1);
  await expect(ctl).not.toContainText("chưa có số");
});

test.describe("điện thoại 390", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("khối bộ điều khiển không tràn ngang", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#to-may");
    await listReady(page);
    const r = rowWith("jiuan-power", "Deep Sea DSE7320 / SmartGen HGM6120 (AMF + ATS)");
    await openFilter(page);
    await page.locator("#gsSup").selectOption(r.sid);
    await page.locator("#gsQ").fill(r.model);
    await page.locator(`#catList tr[data-catitem="${r.id}"] .hlname`).click();
    await expect(page.locator(".tmctl .ctlsec").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await ctlBlock(page).evaluate((e) => e.scrollIntoView({ block: "start" }));
    await shot(page, "bdk-hai-bo-dien-thoai.png");
  });
});

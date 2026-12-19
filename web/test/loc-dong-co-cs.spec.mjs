// loc-dong-co-cs (Khoa duyệt 15/12/2026): ô lọc CÔNG SUẤT ĐỘNG CƠ (kWm / HP) + khí thải theo tờ hãng ở tab Động cơ của Danh mục, và
// "tránh các ô bị mất chữ": cả hàng ô lọc (cả ô cũ) không chữ nào bị cắt / đè / cuộn ngang ở 360 / 390 / 768 / 1024 / 1366 / 1920 px,
// sáng + tối, với DỮ LIỆU THẬT (mọi NCC của suppliers/cn: nhãn và giá trị dài nhất là của dữ liệu thật) — đo bằng khong-cat-chu.mjs
// (scrollWidth ↔ clientWidth, bề rộng mỗi lựa chọn cần, khung cha overflow ẩn, chiều dọc).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, openFilter } from "./fixtures.mjs";
import { clipReport } from "./khong-cat-chu.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 120000 });
async function shownKeys(page) {
  while (await page.locator("#catMore").count()) await page.locator("#catMore").click();
  return (await page.locator("#catList tr[data-catitem]").evaluateAll((rs) => rs.map((r) => r.dataset.catitem))).sort();
}

// ---------- Lọc theo số (dữ liệu mẫu + bản chuẩn giả) ----------
// 4BT39G2: bản chuẩn chỉ HP (100 hp = 74,57 kW). 4BTA39G2: tờ hãng (NCC "h" là hãng) 75 kWm, NCC khác 90 kW → ô lọc theo số hãng.
// 6BTA59G2: NCC không ghi khí thải; tờ hãng ghi "Stage IIIA" (bản chuẩn { scale: null, level: "3A", word: "Stage" }) → "Stage IIIA (không rõ thang)".
// 1104C44TAG2: không có bản chuẩn, chữ catalog "103" (kW).
const STD = { engine: [
  { id: "engine:4BT39G2", key: "4BT39G2", hash: "h1", model: "4BT3.9G2", make: "Cummins", fields: { power_hp: [{ value: { rating: null, rpm: 1500, hp: 100 }, unit: "hp", suppliers: 1, ids: ["tecgen-fujian"] }] } },
  { id: "engine:4BTA39G2", key: "4BTA39G2", hash: "h2", model: "4BTA3.9-G2", make: "Cummins", makers: ["hosem-power"], makerKeys: ["engPower"], fields: { power_kwm: [
    { value: { rating: "prime", rpm: 1500, kwm: 75 }, unit: "kWm", suppliers: 1, ids: ["hosem-power"], maker: true },
    { value: { rating: "prime", rpm: 1500, kwm: 90 }, unit: "kW", suppliers: 1, ids: ["kaichen-jiangsu"] }] } },
  { id: "engine:6BTA59G2", key: "6BTA59G2", hash: "h3", model: "6BTA5.9-G2", make: "Cummins", makers: ["hosem-power"], makerKeys: ["emission"], fields: {
    emission: [{ value: [{ scale: null, level: "3A", word: "Stage" }], suppliers: 1, ids: ["hosem-power"], maker: true }] } },
] };

test.describe("công suất động cơ + khí thải tờ hãng", () => {
  test.use({ patch: { specstd: STD } });

  test("lọc kWm / HP theo số hãng, bản chuẩn, chữ catalog; khác đơn vị quy đổi; chưa có số nói rõ số máy; nhãn khác ô Tổ máy cần", async ({ page }) => {
    test.setTimeout(180000);
    await page.goto("/#dong-co");
    await ready(page);
    await openFilter(page);
    await expect(page.locator("#catPowBox label")).toHaveText("Công suất động cơ");
    await expect(page.locator("#catPowerBox label")).toHaveText("Tổ máy cần");
    await expect(page.locator("#catPowUnit option")).toHaveText(["kWm", "HP", /^chưa có số \(\d+\)$/]);
    // Bản chuẩn đã về (ô lọc theo số hãng của 4BTA3.9-G2).
    await expect(page.locator("#catPowTo")).toHaveCount(0); // chỉ ô "từ" (loc-dong-co-dt-gon, Khoa 19/12/2026)
    await page.fill("#catPowFrom", "74");
    await expect.poll(async () => { const ks = await shownKeys(page); return ["4BT39G2", "4BTA39G2"].every((k) => ks.includes(k)); }, { timeout: 30000 }).toBe(true); // 74,57 kW (100 hp) và 75 kWm của hãng
    await expect(page.locator("#catPowBox")).toHaveClass(/\bon\b/);
    // Số hiển thị không đổi: chi tiết vẫn ghi 100 HP, không ghi kW quy đổi.
    await page.fill("#catPowFrom", "89");
    expect(await shownKeys(page)).not.toContain("4BTA39G2"); // 90 kW là số NCC, không phải số hãng
    await page.fill("#catPowFrom", "103");
    expect(await shownKeys(page)).toContain("1104C44TAG2");
    await page.selectOption("#catPowUnit", "HP");
    await page.fill("#catPowFrom", "100");
    expect(await shownKeys(page)).toContain("4BT39G2"); // cùng đơn vị: so thẳng
    await page.fill("#catPowFrom", "100.5");
    expect(await shownKeys(page)).not.toContain("4BT39G2"); // 100 hp < 100,5
    expect(await shownKeys(page)).toContain("4BTA39G2"); // 75 kWm = 100,58 hp
    await page.fill("#catPowFrom", "138"); // 103 kW = 138,1 hp
    expect(await shownKeys(page)).toContain("1104C44TAG2");
    // Động cơ không có số: câu nói rõ số máy (cả trên điện thoại), bấm "chưa có số" thì hiện đúng chừng ấy máy.
    await expect(page.locator("#catPowMiss")).toBeVisible();
    const miss = Number((await page.locator("#catPowMiss").textContent()).match(/^(\d+) động cơ/)[1]);
    const none = Number((await page.locator("#catPowUnit option[value=none]").textContent()).match(/\((\d+)\)/)[1]);
    expect(miss).toBe(none);
    await page.selectOption("#catPowUnit", "none");
    await expect(page.locator("#catPowFrom")).toBeDisabled();
    await expect(page.locator("#catPowMiss")).toBeHidden();
    const noneKeys = await shownKeys(page);
    expect(noneKeys.length).toBe(none);
    expect(noneKeys).not.toContain("4BT39G2");
    expect(noneKeys).toContain("4BT39G1");
    await page.click("#catClear");
    await expect(page.locator("#catPowUnit")).toHaveValue("kW");
    await expect(page.locator("#catPowFrom")).toHaveValue("");
  });

  test("khí thải: tờ hãng ghi Stage IIIA (không kèm EU) mà NCC không ghi → \"Stage IIIA (không rõ thang)\", không gán thang EU", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#dong-co");
    await ready(page);
    await openFilter(page);
    const opt = page.locator("#catEmis option", { hasText: /^Stage IIIA \(không rõ thang\) \(\d+\)$/ });
    await expect(opt).toHaveCount(1, { timeout: 30000 });
    await page.selectOption("#catEmis", "?stage|3A");
    expect(await shownKeys(page)).toContain("6BTA59G2");
    expect(await page.locator("#catEmis option").evaluateAll((os) => os.map((o) => o.value))).not.toContain("EU Stage|3A");
  });
});

// ---------- Không mất chữ (dữ liệu thật) ----------
// Mọi NCC của suppliers/cn thay cho NCC mẫu (seed.json): nhãn / lựa chọn dài nhất là của dữ liệu thật ("Hãng: Chongqing Camel Power
// Machinery Co., Ltd (1)", "Khí thải: Miễn (không áp tiêu chuẩn) (16)", số model 4 chữ số…).
const CN = path.join(HERE, "..", "..", "suppliers", "cn");
let realSeed = null;
const seedOf = () => {
  if (realSeed) return realSeed;
  const seed = JSON.parse(fs.readFileSync(path.join(HERE, "fixtures", "seed.json"), "utf8"));
  seed.colls.supplier = Object.fromEntries(fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => { const d = JSON.parse(fs.readFileSync(path.join(CN, f), "utf8")); return [d.id, d]; }));
  return (realSeed = JSON.stringify(seed));
};
async function openReal(page, w, theme) {
  await page.route("**/__test/seed.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: seedOf() }));
  await page.setViewportSize({ width: w, height: w < 700 ? 800 : 1000 });
  await page.goto("/#dong-co");
  await ready(page);
  if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  await openFilter(page);
  await expect(page.locator("#catPowBox")).toBeVisible();
}

test("bộ đo khong-cat-chu bắt được chữ bị cắt (tự kiểm)", async ({ page }) => {
  await page.goto("/#dong-co");
  await ready(page);
  await openFilter(page);
  expect(await clipReport(page, "#catFilt")).toEqual([]);
  await page.evaluate(() => { const s = document.querySelector("#catMake"); s.style.setProperty("width", "40px", "important"); s.style.setProperty("flex", "none", "important"); });
  expect((await clipReport(page, "#catFilt")).map((x) => x.what)).toContain("lựa chọn bị cắt");
  await page.evaluate(() => { const s = document.querySelector("#catMake"); s.style.removeProperty("width"); s.style.removeProperty("flex"); document.querySelector("#catPowBox label").style.cssText = "width:20px;overflow:hidden;white-space:nowrap;flex:none"; });
  expect((await clipReport(page, "#catFilt")).map((x) => x.what)).toContain("chữ bị cắt");
  await page.evaluate(() => { document.querySelector("#catPowBox label").style.cssText = ""; document.querySelector("#catQ").style.cssText = "flex:none!important;width:3000px!important;max-width:none!important"; });
  expect((await clipReport(page, "#catFilt")).map((x) => x.what)).toEqual(expect.arrayContaining(["ra ngoài vùng"]));
});

// Thứ tự ô theo nhóm (Khoa 15/12/2026, C2 của cau-hoi/soat-1741.md): tìm + nguồn gốc → công suất → tần số + tốc độ → hình học → hệ thống →
// phụ trợ → hiển thị. Kiểm cả thứ tự HIỆN (vị trí trên màn, từng dòng trái → phải), vì CSS order của điện thoại từng đẩy ô số xuống cuối.
// Ô "Thông số" bỏ khỏi tab Động cơ (dong-co-loc-gon, Khoa 15/12/2026). Máy tính: "Sắp xếp" dời lên cuối dòng 2 (sau Bố trí xi lanh), dòng
// đếm / "Xoá lọc" lên cuối dòng 1, để cả khối còn 3 dòng; DOM và điện thoại giữ thứ tự cũ.
const LK_ORDER = ["catQ", "catMake", "catBrand", "catMade", "catUse", "catPowerBox", "catPowBox", "catFreq", "catSpeed", "catCyl", "catLay", "catComprBox",
  "catEmis", "catGov", "catCool", "catAsp", "catStart", "catSort"];
// Ô "Loại" (may-tau-phan-loai C6): DOM sau "Nơi sản xuất", máy tính hiện ở đầu dòng 3 (dòng 1 / 2 hết chỗ).
const LK_ROW12 = LK_ORDER.slice(0, LK_ORDER.indexOf("catComprBox")).filter((id) => id !== "catUse");
const LK_SHOWN_DESK = [...LK_ROW12, "catSort", "catUse", ...LK_ORDER.slice(LK_ORDER.indexOf("catComprBox"), -1)];
const LK_SHOWN_PHONE = ["catQ", "catMake", "catBrand", "catMade", "catPowerBox", "catPowBox", "catFreq", "catSpeed", "catCyl", "catLay", "catUse", "catComprBox",
  "catEmis", "catGov", "catCool", "catAsp", "catStart", "catSort"];
for (const w of [360, 1366]) {
  test(`thứ tự ô lọc theo nhóm ${w} px: DOM và vị trí hiện`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/#dong-co");
    await ready(page);
    await openFilter(page);
    expect(await page.locator(".lkfilt > [id]").evaluateAll((xs) => xs.map((x) => x.id))).toEqual(LK_ORDER);
    await expect(page.locator("#catSpec")).toHaveCount(0);
    // Cùng dòng = trùng nhau theo chiều dọc (ô cao thấp khác nhau vài px).
    const shown = await page.evaluate((ids) => {
      const ps = ids.map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return { id, top: r.top, bot: r.bottom, x: r.left }; }).sort((a, b) => a.top - b.top);
      const lines = [];
      for (const p of ps) { const l = lines.find((l) => p.top < l.bot && p.bot > l.top); if (l) { l.items.push(p); l.bot = Math.max(l.bot, p.bot); } else lines.push({ top: p.top, bot: p.bot, items: [p] }); }
      return lines.flatMap((l) => l.items.sort((a, b) => a.x - b.x).map((p) => p.id));
    }, LK_ORDER);
    // Điện thoại (Khoa 19/12/2026): xi lanh cạnh bố trí xi lanh, ô Loại bên trái tỉ số nén (thay "Loại chung dòng Sắp xếp" của 17/12).
    expect(shown).toEqual(w > 640 ? LK_SHOWN_DESK : LK_SHOWN_PHONE);
  });
}

// Máy tính: cả khối lọc tab Động cơ (mọi ô + dòng đếm / "Xoá lọc") đúng 3 DÒNG, không chữ nào cắt (dong-co-loc-gon, Khoa 15/12/2026;
// đo ở 1280 / 1440 / 1920 px, sáng / tối, dữ liệu thật). Cũng giữ 3 dòng khi nút "Xoá lọc" hiện (một ô số đang lọc).
const lineCount = (page) => page.evaluate(() => {
  const ps = [...document.querySelectorAll(".lkfilt > *")].map((x) => x.getBoundingClientRect()).filter((r) => r.height > 0).sort((a, b) => a.top - b.top);
  const lines = [];
  for (const r of ps) { const l = lines.find((l) => r.top < l.bot && r.bottom > l.top); if (l) l.bot = Math.max(l.bot, r.bottom); else lines.push({ top: r.top, bot: r.bottom }); }
  return lines.length;
});
for (const w of [1280, 1440, 1920]) for (const theme of ["dark", "light"]) {
  test(`3 dòng ${w} px ${theme === "dark" ? "tối" : "sáng"}: khối lọc tab Động cơ, không mất chữ (dữ liệu thật)`, async ({ page }) => {
    test.setTimeout(180000);
    await openReal(page, w, theme);
    await expect(page.locator("#catCount")).not.toBeEmpty();
    expect(await lineCount(page)).toBe(3);
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    await page.fill("#catPower", "500");
    await expect(page.locator("#catClear")).toBeVisible();
    expect(await lineCount(page)).toBe(3);
    expect(await clipReport(page, "#catFilt")).toEqual([]);
  });
}

for (const w of [360, 390, 768, 1024, 1366, 1920]) for (const theme of ["dark", "light"]) {
  test(`không mất chữ ${w} px ${theme === "dark" ? "tối" : "sáng"}: mọi ô, mọi lựa chọn, nhãn và giá trị dài nhất (dữ liệu thật)`, async ({ page }) => {
    test.setTimeout(400000);
    await openReal(page, w, theme);
    // (1) Mặc định; (2) lần lượt từng lựa chọn của từng ô chọn (như người dùng chọn).
    expect(await clipReport(page, "#catFilt", { allOptions: theme === "dark" })).toEqual([]);
    // (3) Cùng lúc: mỗi ô chọn chọn lựa chọn DÀI NHẤT, ô số gõ số dài nhất có thể có, ô tìm chữ dài.
    const longest = await page.evaluate(() => {
      const c = document.createElement("canvas").getContext("2d"), out = {};
      for (const s of document.querySelectorAll("#catFilt select")) { const cs = getComputedStyle(s); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; let best = null; for (const o of s.options) if (!best || c.measureText(o.text).width > c.measureText(best.text).width) best = o; if (best && s.id) out[s.id] = best.value; }
      return out;
    });
    for (const [id, v] of Object.entries(longest)) if (!["catPowUnit", "catComprNone"].includes(id)) await page.selectOption("#" + id, v);
    await page.selectOption("#catPowUnit", "HP");
    for (const [id, v] of [["catQ", "Wuxi Huayuan Kama Engine Co., Ltd."], ["catPower", "2500"], ["catComprFrom", "17.25"], ["catPowFrom", "1500.5"]]) await page.fill("#" + id, v);
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    // (4) Câu "N động cơ … chưa có số" (dài nhất của dòng đếm) cũng không bị cắt.
    for (const id of Object.keys(longest)) if (!["catPowUnit", "catComprNone"].includes(id) && await page.locator(`#${id} option[value=""]`).count()) await page.selectOption("#" + id, "");
    await page.fill("#catQ", ""); await page.fill("#catPower", ""); await page.fill("#catComprFrom", "");
    await page.fill("#catPowFrom", "1");
    await expect(page.locator("#catPowMiss")).toBeVisible();
    expect(await clipReport(page, "#catFilt")).toEqual([]);
  });
}

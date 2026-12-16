// Các ô lọc tab Động cơ (loc-dong-co, Khoa 14/12/2026; web/loc-dong-co.js): tỉ số nén từ – đến, xi lanh + bố trí, khí thải theo
// thang nguồn ghi, điều tốc, làm mát, khởi động, tốc độ quay, nạp khí. Giá trị = thứ chi tiết động cơ hiện (bản chuẩn có thì theo bản chuẩn).
// Đối chiếu: với MỌI giá trị của mọi ô, danh sách lọc = danh sách tính lại trong ca từ chữ nguồn (e.specs) bằng bộ đọc viết riêng ở
// đây (`expectOf`, không gọi GenbidLocDongCo), số bản chuẩn đọc thẳng từ doc giả.
import { test, expect, openFilter } from "./fixtures.mjs";
import { clipReport } from "./khong-cat-chu.mjs";

const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const count = async (page) => Number((await page.locator("#catCount").textContent()).match(/\d+/)[0]);
const SELS = { catCyl: "cyl", catLay: "lay", catEmis: "emis", catSpeed: "speed", catGov: "gov", catCool: "cool", catStart: "start", catAsp: "asp" };
// Danh sách khoá model đang hiện: bấm "Xem thêm" tới hết rồi đọc các dòng bảng.
async function shownKeys(page) {
  while (await page.locator("#catMore").count()) await page.locator("#catMore").click();
  return (await page.locator("#catList tr[data-catitem]").evaluateAll((rs) => rs.map((r) => r.dataset.catitem))).sort();
}

// Bản chuẩn giả của hai động cơ có trong dữ liệu mẫu: 4BT3.9G2 ghi "4" ở nguồn, bản chuẩn có 4 và 6 (bằng phiếu), thẳng hàng,
// tỉ số nén 17,3 / 17,34 (gộp làm tròn), tốc độ 1500 + 1800. 1104C-44TAG2: bản chuẩn có 4 xi lanh, tốc độ trộn (đường cũ).
const STD = { engine: [
  { id: "engine:4BT39G2", key: "4BT39G2", hash: "h1", model: "4BT3.9G2", make: "Cummins", fields: {
    cylinders: [{ value: 4, suppliers: 2 }, { value: 6, suppliers: 2 }], cyl_layout: [{ value: "inline", suppliers: 3 }],
    compression: [{ value: 17.3, suppliers: 3, ids: ["a", "b", "c"] }, { value: 17.34, suppliers: 1, ids: ["c"] }],
    speed: [{ value: 1500, unit: "rpm", suppliers: 2, ids: ["a", "b"] }, { value: 1800, unit: "rpm", suppliers: 1, ids: ["d"] }] } },
  { id: "engine:1104C44TAG2", key: "1104C44TAG2", hash: "h2", model: "1104C-44TAG2", make: "Perkins", fields: { cylinders: [{ value: 4, suppliers: 1 }],
    speed: [{ value: 1800, unit: "rpm", suppliers: 1, ids: ["a"] }, { value: "3000 3600", unit: "rpm", suppliers: 1, ids: ["b"] }] } },
  // Ca soát ảnh #1668 (số như bản chuẩn thật): 4BTA3.9-G2 có 4 xi lanh (40 NCC), một nguồn ghi 6; tỉ số nén 17,3 (10) / 16,5 (3).
  // Giá trị CHÍNH (danh sách in đậm) là 4 / 17,3 / thẳng hàng: lọc 6 xi lanh, chữ V, tỉ số nén 16–16,9 KHÔNG ra model này.
  { id: "engine:4BTA39G2", key: "4BTA39G2", hash: "h3", model: "4BTA3.9-G2", make: "Cummins", fields: {
    cylinders: [{ value: 4, suppliers: 40 }, { value: 6, suppliers: 1 }], cyl_layout: [{ value: "inline", suppliers: 12 }, { value: "V", suppliers: 1 }],
    compression: [{ value: 17.3, suppliers: 10 }, { value: 16.5, suppliers: 3 }] } },
] };

// Khoá lọc tính lại trong ca (bộ đọc riêng của test; khí thải đọc bằng spec-norm như màn chi tiết, nhóm theo thang + mức tại đây).
async function expectOf(page, std = STD) {
  return page.evaluate(async (std) => {
    if (!window.GenbidSpecNorm) await new Promise((r) => { const s = document.createElement("script"); s.src = "/spec-norm.js"; s.onload = r; document.head.appendChild(s); });
    const SN = window.GenbidSpecNorm, nf = (s) => String(s).normalize("NFKC");
    const gov = (t) => { t = nf(t); const o = []; if (/\becu\b|\becm\b|\bems\s*\d?\b|common[\s-]*rail|unit[\s-]*pump|电控/i.test(t)) o.push("ecu"); else if (/electr|电子|电调/i.test(t)) o.push("elec"); if (/m?mechan|机械|^\s*mech\s*$/i.test(t)) o.push("mech"); return o.length ? o : ["khac"]; };
    const cool = (t) => { t = nf(t).replace(/\b(?:air|water|oil)[\s-]*(?:to|[-/])[\s-]*(?:air|water)[\s-]*(?:charge[\s-]*)?(?:inter|after)[\s-]*cool\w*/gi, " ").replace(/\bcharge[\s-]*air[\s-]*cool\w*/gi, " "); if (/air\s*[-/]\s*water|water\s*[-/]\s*air|\bto\s+air\b|\bair\s+to\b/i.test(t)) return ["khac"]; const o = []; if (/water|liquid|radiator|wasser|水冷|循环水|冷却水/i.test(t)) o.push("water"); if (/air[\s-]*cool|风冷|luftgek/i.test(t)) o.push("air"); return o.length ? o : ["khac"]; };
    const start = (t) => { t = nf(t); const o = [], a = /(?<![\d.])12\s*(v\b|vdc\b|volts?\b|\/\s*24\s*v)|dc\s*12\s*v/i.test(t), b = /(?<![\d.])24\s*(v\b|vdc\b|volts?\b)|dc\s*24\s*v|12\s*v?\s*\/\s*24\s*v/i.test(t);
      if (a) o.push("e12"); if (b) o.push("e24"); if (!a && !b && /electr|电|battery|starter|\bmotor\b|key\s*start/i.test(t.replace(/\b(?:air|pneumatic)[\s-]*(?:start(?:er|ing)?(?:[\s-]*motor)?|motor(?:[\s-]*start(?:er|ing)?)?)\b/gi, " "))) o.push("e"); if (/air[\s-]*(?:start|motor)|pneumatic|气动|压缩空气/i.test(t)) o.push("air"); if (/recoil|manual|hand\s*start|手/i.test(t)) o.push("recoil"); return o.length ? o : ["khac"]; };
    // Nạp khí (Khoa 14/12/2026): tăng áp / tăng áp + làm mát khí nạp / tự nhiên; nêu cả hai, chỉ ghi làm mát khí nạp, ô cắt cụt = khac.
    const asp = (t) => { const r0 = nf(t), r = r0.replace(/\b(no|non)[\s-]*(inter|after)[\s-]*cool\w*/gi, " ").trim(), neg = r !== r0.trim();
      const code = /\b(LTA|TTA|TAA|TA|T\s*C\s*A)\b/.test(r), tb = code || /turbo|增压|super[\s-]*charg/i.test(r), na = /natur(?!al[\s-]*cool)|自然|\bNA\b|non[\s-]*turbo/i.test(r);
      if (tb === na) return ["khac"]; if (na) return ["natural"];
      if (code || /(inter|after|iner)[\s-]*coo|charg\w*[\s-]*air[\s-]*cool|charge[\s-]*cool|chargecool|air[\s-]*(to|-|\/)[\s-]*(air|water)|water[\s-]*(-|\/)[\s-]*air|\bA2[AW]\b|\bCAC\b|low[\s-]*temperat|中冷|后冷/i.test(r)) return ["turbo_aftercooled"];
      return !neg && /(\band|&|﹠|\bwith|,|，|、|\bair|\bcharge|\blow|\bto|-)\s*$/i.test(r) ? ["khac"] : ["turbo"]; };
    const nums = (t, lo, hi) => [...nf(t).replace(/\d+\s*hz/gi, " ").matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0])).filter((n) => n >= lo && n <= hi);
    const out = {};
    const C = window.GenbidCatalog, S = window.GenbidSpecStd, docs = new Map((std?.engine || []).map((d) => [d.key, d.fields]));
    for (const e of C.build(Object.values(window.__gb.colls.supplier)).engines) {
      const k = {}, add = (f, x) => { (k[f] ||= []); if (!k[f].includes(x)) k[f].push(x); };
      // Xi lanh / tỉ số nén: chỉ giá trị chính (values[0] và giá trị ngang số NCC với nó); trường khác: mọi giá trị.
      for (const g of e.specs || []) for (const v of ["cyl", "compr"].includes(g.key) ? g.values.filter((x) => x.suppliers.length === g.values[0].suppliers.length) : g.values) {
        const t = String(v.value);
        if (g.key === "gov") gov(t).forEach((x) => add("gov", x));
        if (g.key === "cooling") cool(t).forEach((x) => add("cool", x));
        if (g.key === "start") start(t).forEach((x) => add("start", x));
        if (g.key === "compr") { const m = nf(t).match(/(\d+(?:[.,]\d+)?)\s*:\s*1\b/) || nf(t).match(/^\s*(\d+(?:[.,]\d+)?)\s*$/), n = m && +m[1].replace(",", "."); /* dấu phẩy thập phân "17,5 : 1" */ if (m && n >= 4 && n <= 30) add("compr", n); else add("compr", "khac"); }
        if (g.key === "cyl") { const m = nf(t).replace(/\d{2,3}\s*°/g, " ").match(/\d{1,2}/); if (m) add("cyl", +m[0]); else add("cyl", "khac"); }
        if (g.key === "speed") { const ns = nums(t, 300, 6000); if (ns.length) ns.forEach((n) => add("speed", n)); else add("speed", "khac"); }
        if (g.key === "emission") { const r = SN.normalize({ key: "emission", label: v.label, value: v.value }); let any = false;
          if (r?.cond?.exempt) { add("emis", "exempt"); any = true; }
          for (const x of r?.enum || []) { add("emis", `${x.scale || (/tier|^t\s*\d/i.test(x.text) ? "?tier" : /stage/i.test(x.text) ? "?stage" : "?")}|${x.level}`); any = true; }
          if (!any) add("emis", "khac"); }
      }
      // Nạp khí: NCC khác nhau mỗi nhóm đã xếp, nhóm nhiều NCC nhất (bằng thì cả); khac chỉ khi không ô nào đọc được.
      const ga = (e.specs || []).find((g) => g.key === "asp");
      if (ga) {
        const by = {};
        for (const v of ga.values) for (const x of asp(String(v.value))) { (by[x] ||= new Set()); v.suppliers.forEach((y) => by[x].add(y)); }
        const ks = Object.keys(by).filter((x) => x !== "khac" || Object.keys(by).length === 1), best = Math.max(...ks.map((x) => by[x].size));
        for (const x of ks) if (by[x].size === best) add("asp", x);
      }
      // Bố trí: riêng khỏi số xi lanh, trên MỌI giá trị: bố trí nhiều NCC nhất (NCC khác nhau đếm một lần), bằng thì cả hai.
      const gc = (e.specs || []).find((g) => g.key === "cyl");
      if (gc) {
        const by = { V: new Set(), L: new Set() };
        for (const v of gc.values) { const t = nf(String(v.value)), l = /\bv\b|\dv\b|v\d|\bv-?type|\bvee\b|°\s*v|v型|-v\b/i.test(t) ? "V" : /\bl\b|\dl\b|l\d|\bl-|-l\b|in\s*-?\s*line|直列|vertical/i.test(t) ? "L" : null; if (l) v.suppliers.forEach((x) => by[l].add(x)); }
        const best = Math.max(by.V.size, by.L.size);
        for (const l of ["L", "V"]) if (by[l].size && by[l].size === best) add("lay", l);
      }
      // Bản chuẩn: nhóm chi tiết hiện (GenbidSpecStd.groupOf, như catGroups) thay xi lanh / tỉ số nén / tốc độ.
      const f = docs.get(e.key);
      if (f) for (const name of ["cyl", "compr", "speed"]) {
        const c = S.groupOf(name, f);
        if (!c) continue;
        const vs = name === "speed" ? c.values : c.values.filter((v) => c.top.includes(v.n));
        k[name] = [...new Set(vs.flatMap((v) => [v.n, ...(v.members || []).map((m) => m.n)]))];
        if (name === "cyl") {
          const lay = c.layouts || [], best = Math.max(0, ...lay.map((l) => l.suppliers));
          const ls = lay.filter((l) => l.suppliers === best).map((l) => (l.value === "inline" ? "L" : "V"));
          if (ls.length) k.lay = ls; else delete k.lay;
        }
      }
      out[e.key] = k;
    }
    return out;
  }, std);
}
const sortKeys = (o, f) => Object.entries(o).filter(([, k]) => f(k)).map(([key]) => key).sort();
const has = (k, s, v) => v === "none" ? !(k[s] || []).length : (k[s] || []).some((x) => String(x) === String(v));

test.describe("bản chuẩn có hai model", () => {
  test.use({ patch: { specstd: STD } });

  test("mọi giá trị của mọi ô: danh sách lọc = danh sách tính lại; số model cạnh giá trị đúng; giá trị 0 model không hiện", async ({ page }) => {
    test.setTimeout(240000);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/#dong-co");
    await ready(page);
    // Bản chuẩn đã về: 4BT3.9G2 có 6 xi lanh của bản chuẩn.
    await expect(page.locator("#catCyl option", { hasText: /^Xi lanh: 6 \(/ })).toHaveCount(1);
    const want = await expectOf(page), total = await count(page);
    expect(total).toBe(Object.keys(want).length);
    let tried = 0;
    for (const [id, s] of Object.entries(SELS)) {
      const opts = await page.locator(`#${id} option`).evaluateAll((os) => os.map((o) => [o.value, o.textContent]));
      // Giá trị ô chọn = mọi giá trị có ở ≥ 1 model (không thiếu, không thừa) + "chưa ghi" khi có model không ghi.
      const vals = new Set(Object.values(want).flatMap((k) => (k[s] || []).map(String)));
      if (Object.values(want).some((k) => !(k[s] || []).length)) vals.add("none");
      expect(new Set(opts.map(([v]) => v).filter(Boolean)), id).toEqual(vals);
      for (const [v, text] of opts) {
        if (!v) continue;
        await page.selectOption("#" + id, v);
        const keys = sortKeys(want, (k) => has(k, s, v));
        expect(keys.length, `${id}=${v}`).toBeGreaterThan(0);
        expect(await shownKeys(page), `${id}=${v}`).toEqual(keys);
        expect(await count(page)).toBe(keys.length);
        expect(text).toContain(`(${keys.length})`);
        await expect(page.locator("#" + id)).toHaveClass(/\bon\b/);
        tried++;
      }
      await page.selectOption("#" + id, "");
      await expect(page.locator("#" + id)).not.toHaveClass(/\bon\b/);
    }
    expect(tried).toBeGreaterThan(10);
    // Model theo bản chuẩn: 4BT3.9G2 có trong "6 xi lanh" và "Thẳng hàng", không theo chữ nguồn "4" một mình.
    await page.selectOption("#catCyl", "6");
    expect(await shownKeys(page)).toContain("4BT39G2"); // 4 và 6 bằng phiếu: cả hai là giá trị chính
    // Soát ảnh #1668: 4BTA3.9-G2 hiện đậm 4 (40 NCC), một nguồn ghi 6 → lọc 6 KHÔNG ra, lọc 4 ra; chữ V (1 NCC) không ra, thẳng hàng ra.
    expect(await shownKeys(page)).not.toContain("4BTA39G2");
    await page.selectOption("#catCyl", "4");
    expect(await shownKeys(page)).toContain("4BTA39G2");
    await page.selectOption("#catCyl", "");
    await page.selectOption("#catLay", "V");
    expect(await shownKeys(page)).not.toContain("4BTA39G2");
    await page.selectOption("#catLay", "L");
    expect(await shownKeys(page)).toContain("4BTA39G2");
    await page.selectOption("#catLay", "");
    await page.fill("#catQ", "4BTA3.9-G2");
    await expect(page.locator('#catBody tr[data-catitem="4BTA39G2"] td[data-l="Thông số"]')).toContainText("Số xi lanh: 4"); // đúng giá trị in đậm
    await page.fill("#catQ", "");
  });

  test("tỉ số nén từ – đến, chưa ghi; kết hợp bằng VÀ; Xoá lọc xoá cả ô mới; số bộ lọc ở thanh Tìm kiếm / lọc", async ({ page }) => {
    test.setTimeout(180000);
    await page.goto("/#dong-co");
    await ready(page);
    await expect(page.locator("#catCyl option", { hasText: /^Xi lanh: 6 \(/ })).toHaveCount(1);
    const want = await expectOf(page), total = await count(page);
    const inRange = (lo, hi) => sortKeys(want, (k) => (k.compr || []).some((n) => typeof n === "number" && (lo == null || n >= lo) && (hi == null || n <= hi)));
    await page.fill("#catComprFrom", "17");
    await page.fill("#catComprTo", "17.5");
    expect(await shownKeys(page)).toEqual(inRange(17, 17.5));
    expect(await shownKeys(page)).toContain("4BT39G2"); // 17,3 của bản chuẩn
    expect(await shownKeys(page)).toContain("4BTA39G2"); // giá trị chính 17,3
    await page.fill("#catComprFrom", "16");
    await page.fill("#catComprTo", "16.9");
    expect(await shownKeys(page)).not.toContain("4BTA39G2"); // 16,5 chỉ 3 NCC: không phải giá trị chính
    expect(await shownKeys(page)).toEqual(inRange(16, 16.9));
    await page.fill("#catComprFrom", "17");
    await page.fill("#catComprTo", "17.5");
    await expect(page.locator("#catComprBox")).toHaveClass(/\bon\b/);
    await page.fill("#catComprTo", "");
    expect(await shownKeys(page)).toEqual(inRange(17, null));
    await page.fill("#catComprFrom", "");
    await expect(page.locator("#catComprBox")).not.toHaveClass(/\bon\b/);
    await page.selectOption("#catComprNone", "1");
    await expect(page.locator("#catComprFrom")).toBeDisabled();
    expect(await shownKeys(page)).toEqual(sortKeys(want, (k) => !(k.compr || []).length));
    await page.selectOption("#catComprNone", "");
    // Kết hợp: tốc độ 1500 VÀ khởi động 24 V VÀ hãng (ô sẵn có) = giao của từng tập.
    const make = await page.locator("#catMake option").nth(1).getAttribute("value");
    await page.selectOption("#catSpeed", "1500");
    await page.selectOption("#catStart", "e24");
    await page.selectOption("#catMake", make);
    const byMake = await page.evaluate((m) => window.GenbidCatalog.build(Object.values(window.__gb.colls.supplier)).engines.filter((e) => (e.make || "").split(" / ").includes(m)).map((e) => e.key), make);
    const both = sortKeys(want, (k) => has(k, "speed", 1500) && has(k, "start", "e24")).filter((k) => byMake.includes(k));
    expect(await shownKeys(page)).toEqual(both);
    await expect(page.locator("#catFiltN")).toContainText("3 bộ lọc");
    await expect(page.locator("#catClear")).toBeVisible();
    await page.click("#catClear");
    expect(await count(page)).toBe(total);
    await expect(page.locator("#catClear")).toBeHidden();
    for (const id of [...Object.keys(SELS), "catMake"]) await expect(page.locator("#" + id)).toHaveValue("");
    await expect(page.locator("#catFiltN")).not.toContainText("bộ lọc");
  });
});

test("đổi tab xoá ô mới như ô hãng; mở chi tiết rồi quay lại giữ bộ lọc", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("/#dong-co");
  await ready(page);
  await page.selectOption("#catGov", await page.locator("#catGov option").nth(1).getAttribute("value"));
  const n = await count(page);
  await page.locator("#catBody [data-catitem]").first().click();
  await expect(page.locator("#catBack")).toBeVisible();
  await page.goBack();
  await ready(page);
  await expect(page.locator("#catGov")).not.toHaveValue("");
  expect(await count(page)).toBe(n);
  await page.locator('[data-catkind="alternator"]').click();
  await expect(page.locator("#catCyl")).toHaveCount(0); // tab khác không có ô động cơ
  await page.locator('[data-catkind="engine"]').click();
  await ready(page);
  await expect(page.locator("#catGov")).toHaveValue("");
});

test("khoá lọc dựng sẵn trong worker được lưu cùng danh mục và trang dùng nó (không tự nạp spec-norm.js); trang tự tính ra y hệt", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("/#dong-co");
  await ready(page);
  expect(await page.locator('script[src="/spec-norm.js"]').count()).toBe(0);
  await expect.poll(() => page.evaluate(() => new Promise((done) => {
    const q = indexedDB.open("genbid-catalog");
    q.onsuccess = () => { try { const g = q.result.transaction("built").objectStore("built").get("cat"); g.onsuccess = () => done(g.result ? { code: g.result.lkCode, n: g.result.engines.length } : null); } catch { done(null); } };
    q.onerror = () => done(null);
  })), { timeout: 60000 }).toMatchObject({ code: expect.stringMatching(/^[0-9a-f]{64} [0-9a-f]{64}$/) });
  const same = await page.evaluate(async () => {
    await new Promise((r) => { const s = document.createElement("script"); s.src = "/spec-norm.js"; s.onload = r; document.head.appendChild(s); });
    const saved = await new Promise((done) => { const q = indexedDB.open("genbid-catalog"); q.onsuccess = () => { const g = q.result.transaction("built").objectStore("built").get("cat"); g.onsuccess = () => done(g.result); }; });
    const L = window.GenbidLocDongCo;
    return { all: saved.engines.every((e) => JSON.stringify(e.lk || {}) === JSON.stringify(L.keysOf(e))), n: saved.engines.filter((e) => e.lk).length };
  });
  expect(same.all).toBe(true);
  expect(same.n).toBeGreaterThan(0);
});

test("không có worker (trang tự dựng danh mục): trang nạp spec-norm.js, tự tính khoá, lọc ra y như dựng sẵn", async ({ page }) => {
  test.setTimeout(180000);
  await page.addInitScript(() => { delete window.Worker; });
  await page.goto("/#dong-co");
  await ready(page);
  expect(await page.locator('script[src="/spec-norm.js"]').count()).toBe(1);
  const want = await expectOf(page, null);
  for (const [id, s, v] of [["catCool", "cool", "water"], ["catSpeed", "speed", "1500"], ["catCyl", "cyl", "none"]]) {
    await page.selectOption("#" + id, v);
    expect(await shownKeys(page), `${id}=${v}`).toEqual(sortKeys(want, (k) => has(k, s, v)));
    await page.selectOption("#" + id, "");
  }
});

// Ba dòng trên máy tính (Khoa 14/12/2026 "chỉ còn 3 dòng"): mọi ô lọc và dòng "N model / Xoá lọc" nằm trong 3 dòng, không ô nào tràn.
test("máy tính 1280: bộ lọc tab Động cơ 3 dòng, đủ mọi ô, không chữ nào bị cắt", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/#dong-co");
  await ready(page);
  // Hàng tự xuống dòng (loc-dong-co-cs, Khoa 15/12/2026 "tránh các ô bị mất chữ"): mỗi ô rộng theo chữ nên không ô nào bị cắt (đo đủ ở
  // loc-dong-co-cs.spec.mjs). Bỏ ô "Thông số", thu ô tìm / ô số / ô đơn vị, "Sắp xếp" lên dòng 2 (dong-co-loc-gon, Khoa 15/12/2026): 3 dòng
  // khi các ô chọn ở chữ mặc định (kể cả khi nút "Xoá lọc" hiện). Chọn lựa chọn dài ("Làm mát: nước (N)") thì ô rộng theo chữ và có thể
  // thêm một dòng (phông DejaVu của CI: "Khởi động" xuống dòng 4) — giữ mức cũ tối đa 4 dòng. So tâm dọc của ô.
  const check = async (maxLines, exact) => {
    const boxes = await page.locator("#catBody .lkfilt > *").evaluateAll((xs) => xs.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return { mid: Math.round(r.top + r.height / 2), left: r.left, right: r.right }; }));
    expect(boxes.length).toBe(19); // ô Loại (may-tau-phan-loai C6), ô tìm, hãng, thương hiệu, nơi SX, tổ máy cần, tần số, sắp xếp, tỉ số nén, công suất động cơ (loc-dong-co-cs), 8 ô chọn, dòng đếm; ô "Thông số" bỏ (dong-co-loc-gon)
    const mids = boxes.map((b) => b.mid).sort((a, b) => a - b), n = mids.filter((m, i) => i === 0 || m - mids[i - 1] > 4).length;
    if (exact) expect(n).toBe(maxLines); else expect(n).toBeLessThanOrEqual(maxLines);
    const wrap = await page.locator("#catBody .lkfilt").boundingBox();
    for (const b of boxes) { expect(b.left).toBeGreaterThanOrEqual(wrap.x - 1); expect(b.right).toBeLessThanOrEqual(wrap.x + wrap.width + 1); }
    expect(await clipReport(page, "#catFilt")).toEqual([]);
  };
  await page.fill("#catPower", "500"); // hiện nút Xoá lọc, ô chọn giữ chữ mặc định
  await expect(page.locator("#catClear")).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("may-tinh-3-dong.png") });
  await check(3, true);
  await page.fill("#catPower", "");
  await page.selectOption("#catCool", "water");
  await expect(page.locator("#catClear")).toBeVisible();
  await check(4, false);
});

test("điện thoại 375: bộ lọc gập sẵn, mở ra không tràn ngang, lọc được", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/#dong-co");
  await ready(page);
  await expect(page.locator("#catCyl")).toBeHidden();
  await openFilter(page);
  await expect(page.locator("#catCyl")).toBeVisible();
  const over = await page.locator("#catBody").evaluate((b) => [...b.querySelectorAll(".gsfilt > *")].map((x) => x.getBoundingClientRect()).some((r) => r.right > window.innerWidth + 1 || r.left < -1));
  expect(over).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.selectOption("#catCool", "water");
  await expect(page.locator("#catFiltN")).toContainText("1 bộ lọc");
  await page.screenshot({ path: test.info().outputPath("dien-thoai.png") });
});

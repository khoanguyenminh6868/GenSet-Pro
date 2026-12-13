// Tab Tổ máy nhanh hơn (tang-toc-to-may, điều phối 12/12/2026): ô tìm / công suất vẽ lại sau một nhịp không gõ (GS_TYPE_WAIT),
// danh sách lấy từ GenbidToMay.lister (nhớ bản đã sắp + chữ tìm). Kết quả phải = cách cũ sortRows(rows.filter(matches)) từng dòng:
// so với danh sách tính ở Node (cùng dữ liệu, như tab-to-may.spec.mjs). Gõ nhanh: kết quả của chữ cũ không đè chữ mới, không vẽ
// đè chi tiết đã mở; Back / "← Danh sách" giữ bộ lọc + chỗ cuộn. Máy tính 1366 và điện thoại 390.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const IDS = ["awt-aiweite", "biao-xiamen", "superwatt-swt"];
const EXTRA = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8"))]));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const SUPS = [...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)];
const ROWS = TM.indexOf(CAT.build(SUPS.filter((s) => s.status !== "incomplete")), CAT.gensetKeyOf);
const F0 = { q: "", sup: "", make: "", freq: "", power: "", unit: "kVA", rating: "" };
const LIMIT = 60; // catView.limit lúc mới lọc

test.use({ patch: { colls: { supplier: EXTRA } } });

// Tên NCC như trang ghi (ô chọn "Nhà cung cấp": "<tên> (<số>)"), cho kiểu sắp theo NCC.
const supNames = (page) => page.locator("#gsSup option").evaluateAll((os) => Object.fromEntries(os.filter((o) => o.value).map((o) => [o.value, o.textContent.replace(/ \(\d+\)$/, "")])));
// Cách cũ (origin/main renderGsList): lọc mọi dòng rồi sắp.
const expected = (f, sort, names) => TM.sortRows(ROWS.filter((r) => TM.matches(r, f)), sort, (sid) => names[sid] || sid);
const shownIds = (page) => page.locator("#catList tr[data-catitem]").evaluateAll((rs) => rs.map((r) => r.dataset.catitem));
async function sameAs(page, f, sort) {
  const want = expected(f, sort, await supNames(page));
  await expect(page.locator("#catCount")).toHaveText(TM.countText(want));
  if (!want.length) { await expect(page.locator("#catList .note")).toContainText("Không có tổ máy nào khớp bộ lọc."); return; }
  await expect.poll(() => shownIds(page)).toEqual(want.slice(0, LIMIT).map((r) => r.id));
  await expect(page.locator("#catMore")).toHaveCount(want.length > LIMIT ? 1 : 0);
}
const open = async (page) => {
  await page.goto("/#to-may");
  await expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
  await openFilter(page);
};
// Số lần #catList được vẽ lại (mỗi lần gán innerHTML = một bản ghi childList).
const countDraws = (page) => page.evaluate(() => { window.__draws = 0; new MutationObserver((ms) => { window.__draws += ms.filter((m) => m.type === "childList").length ? 1 : 0; }).observe(document.querySelector("#catList"), { childList: true }); });

for (const mobile of [false, true]) {
  test.describe(mobile ? "điện thoại 390" : "máy tính", () => {
    if (mobile) test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test("gõ nhanh: một lần vẽ cho một loạt phím, kết quả cuối = cách cũ, chữ cũ không đè chữ mới", async ({ page }) => {
      test.setTimeout(120000);
      await open(page);
      await sameAs(page, F0, "power");
      await countDraws(page);
      // Gõ "kc" rồi xoá, gõ "kcc3": các phím cách 15 ms (< GS_TYPE_WAIT) → chỉ một lần vẽ, và là của chữ cuối.
      const q = page.locator("#gsQ");
      await q.pressSequentially("kc", { delay: 15 });
      await q.press("Backspace"); await q.press("Backspace");
      await q.pressSequentially("kcc3", { delay: 15 });
      await sameAs(page, { ...F0, q: "kcc3" }, "power");
      expect(await page.evaluate(() => window.__draws)).toBe(1);
      // Chữ dài hơn chứa chữ cũ (lọc lại kết quả cũ) và chữ ngắn hơn (về bản đã sắp).
      await q.pressSequentially("50", { delay: 15 });
      await sameAs(page, { ...F0, q: "kcc350" }, "power");
      await q.fill("kc");
      await sameAs(page, { ...F0, q: "kc" }, "power");
      // Gõ rồi đổi kiểu sắp ngay (vẽ ngay, chưa tới hẹn): lần hẹn sau đó không vẽ chữ cũ.
      await q.pressSequentially("c4", { delay: 10 });
      await page.locator("#gsSort").selectOption("model");
      await sameAs(page, { ...F0, q: "kcc4" }, "model");
      await page.waitForTimeout(400);
      await sameAs(page, { ...F0, q: "kcc4" }, "model");
      // Công suất cũng là ô gõ: "5" rồi "50" rồi "500".
      await page.locator("#gsSort").selectOption("power");
      await q.fill("");
      await page.locator("#gsPower").pressSequentially("500", { delay: 15 });
      await sameAs(page, { ...F0, power: "500" }, "power");
      await page.locator("#gsUnit").selectOption("kW");
      await sameAs(page, { ...F0, power: "500", unit: "kW" }, "power");
    });

    test("gõ rồi mở ngay một dòng: lần vẽ hẹn sau không đè chi tiết; về danh sách thì theo chữ đã gõ", async ({ page }) => {
      test.setTimeout(120000);
      await open(page);
      const first = ROWS.length && expected(F0, "power", await supNames(page))[0];
      // Gõ + bấm dòng của danh sách cũ trong CÙNG một tác vụ của trang: luôn trước hẹn GS_TYPE_WAIT (150 ms). Bấm bằng Playwright
      // qua từng lệnh thì máy chậm vẽ lại danh sách trước, dòng mất, test hỏng oan (13/12/2026: 8 / 24 lần).
      await page.evaluate((id) => {
        const q = document.querySelector("#gsQ"), row = document.querySelector(`#catList tr[data-catitem="${id}"] .hlname`);
        for (const v of ["k", "kc", "kcc"]) { q.value = v; q.dispatchEvent(new Event("input", { bubbles: true })); }
        row.click();
      }, first.id);
      await expect(page.locator("#catBack")).toBeVisible();
      await page.waitForTimeout(500);
      await expect(page.locator("#catBack")).toBeVisible();
      await expect(page.locator("#gsQ")).toHaveCount(0);
      await page.locator("#catBack").click();
      await expect(page.locator("#gsQ")).toHaveValue("kcc");
      await sameAs(page, { ...F0, q: "kcc" }, "power");
    });

    test("mọi bộ lọc × kiểu sắp = cách cũ; quay lại danh sách giữ bộ lọc và chỗ cuộn (nút và Back)", async ({ page }) => {
      test.setTimeout(180000);
      await open(page);
      const fc = TM.facetsOf(ROWS);
      const sel = { gsSup: ["", ...fc.suppliers.map((x) => x[0])], gsMake: ["", fc.makes[0][0], "—"], gsAlt: ["", ...fc.alts.map((x) => x[0])], gsCtl: ["", ...fc.ctls.map((x) => x[0])], gsFreq: ["", "50", "60"], gsRating: ["", "prime", "standby"] };
      const key = { gsSup: "sup", gsMake: "make", gsAlt: "alt", gsCtl: "ctl", gsFreq: "freq", gsRating: "rating" };
      let f = { ...F0 };
      for (const sort of ["power", "model", "sup"]) {
        await page.locator("#gsSort").selectOption(sort);
        for (const [id, vals] of Object.entries(sel)) for (const v of vals) {
          if (!(await page.locator(`#${id} option[value="${v}"]`).count())) continue;
          await page.locator("#" + id).selectOption(v);
          f = { ...f, [key[id]]: v };
          await sameAs(page, f, sort);
        }
        await page.locator("#gsPower").fill("100");
        f = { ...f, power: "100" };
        await sameAs(page, f, sort);
        await page.locator("#gsClear").click();
        f = { ...F0 };
        await sameAs(page, f, sort);
      }
      // Bộ lọc + "Xem thêm" + cuộn, mở một dòng, về bằng nút rồi bằng Back của trình duyệt.
      await page.locator("#gsSort").selectOption("model");
      await page.locator("#gsFreq").selectOption("50");
      await page.locator("#gsQ").fill("a");
      f = { ...F0, q: "a", freq: "50" };
      await sameAs(page, f, "model");
      await page.locator("#catMore").click();
      const ids = await shownIds(page);
      expect(ids.length).toBeGreaterThan(LIMIT);
      const sc = page.locator("#catBody .mscroll");
      // Dòng thứ 71 (phần "Xem thêm") vào giữa khung cuộn trước: bấm không cuộn thêm, chỗ cuộn lúc bấm = top.
      const row = page.locator(`#catList tr[data-catitem="${ids[70]}"] .hlname`);
      await row.evaluate((e) => e.scrollIntoView({ block: "center" }));
      const top = await sc.evaluate((e) => e.scrollTop);
      expect(top).toBeGreaterThan(300);
      for (const how of ["nút", "Back"]) {
        await row.click();
        await expect(page.locator("#catBack")).toBeVisible();
        if (how === "nút") await page.locator("#catBack").click(); else await page.goBack();
        await expect(page.locator("#gsQ")).toHaveValue("a");
        await expect(page.locator("#gsFreq")).toHaveValue("50");
        await expect(page.locator("#gsSort")).toHaveValue("model");
        await expect.poll(() => shownIds(page)).toEqual(ids);
        await expect.poll(() => sc.evaluate((e) => e.scrollTop)).toBe(top);
      }
    });
  });
}

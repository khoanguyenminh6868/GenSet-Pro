// Web 3 (rà soát nội bộ R324, R330, R332, R333, R336): bộ nhớ đệm phải theo mọi nguồn nó đọc, việc chạy dở không
// được ghi vào màn đã đóng / màn của tệp khác. Dữ liệu trong tệp này là BỊA.
import { test, expect, openApp, RICH } from "./fixtures.mjs";
import { tinyPdf } from "./fixtures/files.mjs";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const HTML = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"), "utf8");
const SUP_ALL = HTML.split("\n").find((l) => l.startsWith("const supAll = "));

const AT = "2026-11-10T02:00:00.000Z";
const TAX = "8888888801"; // MST bịa, không có trong dữ liệu mẫu
const bidder = (won) => ({ name: "CÔNG TY BỊA WEB3", taxCode: TAX, bidPrice: 100000000, finalPrice: 100000000, discount: "", won, reason: "" });
const tender = (no, openedAt) => ({ notifyNo: no, bidName: "Mua sắm máy phát điện 100 kVA (BỊA)", openedAt, final: true,
  lots: [{ lotNo: "", lotName: "", price: 120000000, goods: [], bidders: [bidder(true)] }] });

test.describe("Nhà thầu", () => {
  test.use({ patch: { colls: { bidhist: { IB2599000301: tender("IB2599000301", "2025-03-01T02:00:00.000Z"), IB2699000302: tender("IB2699000302", "2026-03-01T02:00:00.000Z") } } } });

  test("R333: lọc năm thì số gói chỉ đếm gói của năm đó", async ({ page }) => {
    await openApp(page, "#nha-thau");
    await expect(page.locator("#bdList [data-bdopen]").first()).toBeVisible();
    await page.locator("#bdYear").selectOption("2026");
    await page.locator("#bdQ").fill("BỊA WEB3");
    await page.locator(`#bdList [data-bdopen="${TAX}"]`).click();
    await expect(page.locator("#bdBody")).toContainText("1 lượt dự thầu ở 1 gói");
  });

  test("R332: kết quả mở thầu mới của gói đang theo dõi (bidders) có ngay trong danh sách nhà thầu", async ({ page }) => {
    await openApp(page, "#nha-thau");
    await expect(page.locator("#bdList [data-bdopen]").first()).toBeVisible();
    await page.locator("#bdQ").fill("8888888802");
    await expect(page.locator("#bdList")).toContainText("Không có nhà thầu nào khớp");
    await page.evaluate(() => window.__gb.push("bidders", "IB2699000303", { at: "2026-11-10T02:00:00.000Z", final: true, url: "", packagePrice: 1,
      list: [{ name: "CÔNG TY MỚI BỊA", taxCode: "8888888802", bidPrice: 1, priceAfterDiscount: 1, won: true, note: "" }] }));
    await page.locator("#bdQ").fill("");
    await page.locator("#bdQ").fill("8888888802");
    await expect(page.locator('#bdList [data-bdopen="8888888802"]')).toHaveCount(1);
  });
});

// partTables nằm trong khối script của trang (không gọi được từ page.evaluate): trích nguyên văn từ index.html như
// cap-read.test.mjs, chạy với state giả. Như realtime: state.supdeleted được THAY object khi có NCC bị xoá mềm.
test("R336: NCC bị xoá mềm sau khi bảng mã đã dựng thì không còn là nơi trỏ tới", () => {
  const lines = HTML.split("\n");
  const from = lines.findIndex((l) => l.startsWith("let partTab ")), to = lines.findIndex((l, k) => k > from && l.startsWith("function partStatusHtml"));
  expect(from).toBeGreaterThan(0);
  const ctx = { state: { supplier: { s1: { id: "s1", status: "verified", specTables: [{ title: "", rows: ["| Model | ABC1234X"] }] } }, supdeleted: {} },
    window: { GenbidCatalog: { keyOf: (s) => String(s).toUpperCase().replace(/[^A-Z0-9]/g, "") } } };
  vm.runInNewContext(SUP_ALL + "\n" + lines.slice(from, to).join("\n") + "\nthis.partTables = partTables;", ctx);
  expect(ctx.partTables().ABC1234X).toBe("s1");
  ctx.state.supdeleted = { s1: { at: AT } };
  expect(ctx.partTables().ABC1234X).toBeUndefined();
});

test.describe("trình xem PDF", () => {
  const FILES = [{ name: "A (BỊA).pdf", size: 1000, hasText: true, url: "/_gh/w3-a" }, { name: "B (BỊA).pdf", size: 1000, hasText: true, url: "/_gh/w3-b" }];
  test.use({ patch: { colls: { hsmt: { [RICH]: { files: FILES, textChunks: 0, updatedAt: AT } } } } });

  test("R324: tệp A tải chậm; đóng trình xem rồi mở tệp B thì nút Tải về vẫn lưu tệp B, không lỗi", async ({ page }) => {
    test.setTimeout(60000);
    await openApp(page, "#goi/" + RICH);
    await expect(page.locator("#dbody .docrow")).toHaveCount(2);
    const a = [...tinyPdf(["FILE A (FAKE)"])], b = [...tinyPdf(["FILE B (FAKE)"])];
    await page.evaluate(({ a, b }) => {
      window.__slowA = null;
      window.genbidFetch = (u) => u === "/_gh/w3-a"
        ? new Promise((res) => { window.__slowA = () => res(new Blob([Uint8Array.from(a)], { type: "application/pdf" })); })
        : Promise.resolve(new Blob([Uint8Array.from(b)], { type: "application/pdf" }));
    }, { a, b });
    await page.locator("#dbody .docrow").nth(0).locator("[data-openpdf]").click();
    await expect(page.locator("#pvBody")).toBeVisible();
    await page.evaluate(() => document.querySelector(".modal [data-close]")?.click());
    await expect(page.locator("#pvBody")).toHaveCount(0);
    await page.locator("#dbody .docrow").nth(1).locator("[data-openpdf]").click();
    await expect(page.locator("#pvBody")).toContainText("1 trang", { timeout: 25000 });
    await page.evaluate(() => window.__slowA());
    await page.waitForTimeout(300);
    const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#pvSave").click()]);
    expect(dl.suggestedFilename()).toBe("B (BỊA).pdf");
    const chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
    expect(Buffer.concat(chunks).equals(Buffer.from(b))).toBe(true);
  });

  test("R324: đóng trình xem trong lúc tệp đang tải thì không lỗi khi tệp về", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await expect(page.locator("#dbody .docrow")).toHaveCount(2);
    await page.evaluate(() => {
      window.genbidFetch = () => new Promise((res) => { window.__slowA = () => res(new Blob(["x"], { type: "application/pdf" })); });
    });
    await page.locator("#dbody .docrow").nth(0).locator("[data-openpdf]").click();
    await expect(page.locator("#pvBody")).toBeVisible();
    await page.evaluate(() => document.querySelector(".modal [data-close]")?.click());
    await page.evaluate(() => window.__slowA());
    await page.waitForTimeout(500); // lỗi (nếu có) rơi vào errors của fixture và làm ca đỏ
  });
});

test.describe("Đối chiếu TLKT: PDF tự tải", () => {
  const resultEn = { verdict: "pass", overallScore: 90, summary: "FAKE", items: [{ requirement: "Prime power >= 100 kVA", offered: "100 kVA", status: "met", note: "" }], questionsForSupplier: [], deviations: [] };
  const result = { verdict: "pass", overallScore: 90, summary: "BỊA", items: [] };
  test.use({ patch: { colls: { tlkt: { [RICH]: { at: AT, result, resultEn, resultEnAt: AT } } } } });

  test("R330: bản tiếng Anh về khi tab đối chiếu không mở: PDF vẫn tự tải và cờ chờ chỉ xoá sau khi lưu", async ({ page }) => {
    test.setTimeout(60000);
    await page.addInitScript((k) => { if (!sessionStorage.getItem("w3init")) { sessionStorage.setItem("w3init", "1"); localStorage.setItem("genbid:tlktAutoPdf", JSON.stringify({ [k]: Date.now() })); } }, RICH);
    const dl = page.waitForEvent("download", { timeout: 30000 });
    await openApp(page, "");
    expect((await dl).suggestedFilename()).toBe(`${RICH} Technical compliance review EN.pdf`);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("genbid:tlktAutoPdf"))).toBe("{}");
  });

  test.describe("người dùng từ chối hộp thoại tải", () => {
    test.use({ patch: { colls: { tlkt: { [RICH]: { at: AT, result, resultEn, resultEnAt: AT } } }, downloads: "declined" } });

    // Soát #1435 (nên sửa 1): "Từ chối" là lựa chọn của người dùng, không phải lỗi: cờ chờ xoá ngay, không hỏi lại.
    test("R330: từ chối thì cờ chờ xoá ngay, dữ liệu đổi sau đó không bật lại hộp thoại", async ({ page }) => {
      test.setTimeout(60000);
      await page.addInitScript((k) => { if (!sessionStorage.getItem("w3init")) { sessionStorage.setItem("w3init", "1"); localStorage.setItem("genbid:tlktAutoPdf", JSON.stringify({ [k]: Date.now() })); } }, RICH);
      await openApp(page, "");
      await expect.poll(() => page.evaluate(() => window.__gb.saves.length), { timeout: 30000 }).toBe(1);
      await expect.poll(() => page.evaluate(() => localStorage.getItem("genbid:tlktAutoPdf")), { timeout: 5000 }).toBe("{}");
      await page.evaluate(({ k, v }) => window.__gb.push("tlkt", k, v), { k: RICH, v: { at: AT, result, resultEn, resultEnAt: AT, note: "đổi" } });
      await page.waitForTimeout(1500);
      expect(await page.evaluate(() => window.__gb.saves.length)).toBe(1);
    });
  });
});

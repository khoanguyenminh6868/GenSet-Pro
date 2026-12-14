// Màn Danh mục, bộ điều khiển (danh-muc-bdk-doi, Khoa 14/12/2026 "sửa cho màn danh mục luôn"): model NCC ghi không có số trong bản
// chuẩn thì tra đời / biến thể như tab Tổ máy (catCtlGenStd ← GenbidSpecStd.ctlDocsOf). Một đời có số: hiện số + câu "số của datasheet X,
// cần hỏi lại NCC"; nhiều đời: liệt kê, gập sẵn, không chọn; ô tóm tắt danh sách cũng nói rõ (một đời) hoặc không tóm tắt (nhiều đời).
import { test, expect } from "./fixtures.mjs";

const it = (value, suppliers = 1) => ({ value, suppliers, origin: "ctl-sheet" });
const row = (key, fields) => ({ id: `controller:${key}`, key, hash: "h", model: key, make: null, fields });
const STD = { controller: [
  row("DSE7320MKII", { usb: [it(true, 2)], can: [it(true)], auto_start_stop: [it(true)] }),
  row("DSE6120MKII", { usb: [it(true)] }),
  row("DSE6120MKIII", { rs485: [it(true)] }),
] };
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const detail = (page) => page.locator("#catBody dt", { hasText: "Thông số bộ điều khiển" }).locator("xpath=following-sibling::dd[1]");

test.describe("bộ điều khiển: tra đời ở màn Danh mục", () => {
  test.use({ patch: { specstd: STD } });
  test("một đời có số: hiện số + câu hỏi lại; nhiều đời: liệt kê không chọn; danh sách nói rõ", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#bo-dieu-khien");
    await ready(page);
    // Ô tóm tắt của DSE7320 (NCC ghi DSE7320, số nằm ở DSE7320MKII).
    const cell = page.locator('#catBody tr[data-catitem="DSE7320"] td').nth(3);
    await expect(cell).toContainText("Cổng giao tiếp: USB, CAN");
    await expect(cell).toContainText("Số của datasheet DSE7320MKII, NCC không ghi đời");
    // Nhiều đời: ô không chọn đời nào.
    const c6120 = page.locator('#catBody tr[data-catitem="DSE6120"] td').nth(3);
    if (await c6120.count()) await expect(c6120).not.toContainText("Cổng giao tiếp");

    await page.locator('#catBody [data-catitem="DSE7320"]').first().click();
    const dd = detail(page);
    await expect(dd).toContainText("Nhà cung cấp ghi DSE7320, không ghi đời: số dưới đây là số của datasheet DSE7320MKII, cần hỏi lại NCC đời bộ điều khiển.");
    await expect(dd.locator(".ctlsec > b")).toHaveText(["Giao tiếp", "Chức năng"]);
    await expect(dd).toContainText("2 nhà cung cấp");

    await page.locator("#catBack").click();
    await page.locator('#catBody [data-catitem="DSE6120"]').first().click();
    const d2 = detail(page);
    await expect(d2).toContainText("hệ thống có datasheet của 2 đời (DSE6120MKII, DSE6120MKIII): cần hỏi lại NCC đời nào.");
    await expect(d2.locator("details.ctlfold > summary")).toHaveText([/Số của datasheet DSE6120MKII/, /Số của datasheet DSE6120MKIII/]);
    await expect(d2.locator("details.ctlfold[open]")).toHaveCount(0);
    await d2.locator("details.ctlfold > summary").nth(1).click();
    await expect(d2.locator("details.ctlfold").nth(1)).toContainText("RS485");
  });
});

// comap-tach-doi (Khoa duyệt 14/12/2026): AMF25 không ghi đời là một trong ba đời ComAp khác chức năng; chỉ một đời có số vẫn liệt kê
// (không hiện số như của model), ô tóm tắt không chọn đời. "InteliGen NTC" trơn: hai bản GC / BaseBox, liệt kê.
const COMAP = { controller: [
  row("INTELILITE4AMF25", { usb: [it(true)], rs485: [it(true)] }),
  row("INTELIGENNTCGC", { usb: [it(true)] }),
  row("INTELIGENNTCBASEBOX", { rs485: [it(true)] }),
] };
test.describe("bộ điều khiển ComAp: không chọn đời", () => {
  test.use({ patch: { specstd: COMAP } });
  test("AMF25: liệt kê đời có datasheet kèm câu ba đời", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#bo-dieu-khien");
    await ready(page);
    const cell = page.locator('#catBody tr[data-catitem="AMF25"] td').nth(3);
    if (await cell.count()) await expect(cell).not.toContainText("Cổng giao tiếp");
    await page.locator('#catBody [data-catitem="AMF25"]').first().click();
    const dd = detail(page);
    await expect(dd).toContainText("ComAp có 3 đời AMF25 khác chức năng (InteliLite AMF25 (SW 1.9, không có số 4); InteliLite 4 AMF25; InteliLite NT AMF25)");
    await expect(dd).toContainText("không lấy số của đời khác");
    await expect(dd.locator("details.ctlfold > summary")).toHaveText([/Số của datasheet INTELILITE4AMF25/]);
    await expect(dd.locator("details.ctlfold[open]")).toHaveCount(0);
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/danh-muc-amf25.png`, fullPage: false });
    // "InteliGen NTC" trơn (hai bản GC / BaseBox): danh mục của fixture không có mục này; ctlDocsOf kiểm ở suppliers/comap-keys.test.mjs.
  });
});

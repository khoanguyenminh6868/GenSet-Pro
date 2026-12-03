// Cột "Thông số" của DANH SÁCH bộ điều khiển (cot-thong-so-bdk, điều phối 03/12/2026; `catCtlSummary` / `catCtlCell` của index.html):
// tóm tắt từ bản chuẩn (nhóm ctlSpecs): cổng giao tiếp, tự khởi động / mất lưới, ECU, hoà đồng bộ. Trường nguồn không ghi: không chữ
// (KHÔNG "Không"). Model không có dữ liệu bản chuẩn: ô giữ dòng nguồn như trước. Chưa có ô lọc.
import { test, expect } from "./fixtures.mjs";

const it = (value, suppliers = 1) => ({ value, suppliers, origin: "ctl-sheet" });
const row = (key, fields) => ({ id: `controller:${key}`, key, hash: "h", model: key, make: null, fields });
const STD = { controller: [
  row("DSE7320", { usb: [it(true, 2)], rs485: [it(true)], can: [it(true)], dc_supply: [it("8 to 35 V DC continuous")], auto_start_stop: [it(true)], mains_failure: [it(true)], plc: [it(true)] }),
  // Chỉ có trường Điện / cơ: không có gì của bốn mục tóm tắt → ô giữ dòng nguồn.
  row("DSE7420", { dc_supply: [it("8 to 35 V DC")], front_ip: [it("IP65")] }),
  // ECU + hoà đồng bộ, một cổng nguồn ghi false (chỉ khi nguồn ghi false mới in "không có").
  row("DSE6120", { ethernet: [it(true)], rs232: [it(false)], ecu_support: [it(true)], synchronising: [it(true)] }),
  // DSE6020: trường chưa duyệt, không có trường nào của nhóm.
  row("DSE6020", { brand: [it("Deep Sea")] }),
] };
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const cell = (page, key) => page.locator(`#catBody tr[data-catitem="${key}"] td`).nth(3);

for (const [name, vp] of [["desktop 1280", { width: 1280, height: 900 }], ["mobile 375", { width: 375, height: 800 }]]) {
  test.describe(`danh sách bộ điều khiển: cột Thông số ${name}`, () => {
    test.use({ patch: { specstd: STD }, viewport: vp });
    test("tóm tắt bản chuẩn; model không dữ liệu giữ dòng nguồn; không 'Không' cho trường trống", async ({ page }) => {
      test.setTimeout(120000);
      await page.goto("/#bo-dieu-khien");
      await ready(page);
      await expect(page.locator("#catBody tr[data-catitem]").first().locator("td").nth(3)).toHaveAttribute("data-l", "Thông số");
      if (vp.width > 800) await expect(page.locator("#catBody thead th").nth(3)).toHaveText("Thông số");
      const a = cell(page, "DSE7320");
      await expect(a).toContainText("Cổng giao tiếp: USB, RS485, CAN");
      await expect(a).toContainText("Tự khởi động / dừng theo lưới: Có");
      await expect(a).toContainText("Phát hiện mất lưới (AMF): Có");
      for (const t of ["ECU", "Hoà đồng bộ", "Không", "RS232", "Ethernet", "Dòng nguồn", "PLC", "8 to 35"]) await expect(a).not.toContainText(t);
      const b = cell(page, "DSE6120");
      await expect(b).toContainText("Cổng giao tiếp: Ethernet; nguồn ghi không có RS232");
      await expect(b).toContainText("ECU (J1939): Có");
      await expect(b).toContainText("Hoà đồng bộ: Có");
      await expect(b).not.toContainText("Tự khởi động");
      // Không có trường tóm tắt / không có bản chuẩn: dòng nguồn như trước, ghi rõ "Dòng nguồn:".
      for (const k of ["DSE7420", "DSE6020"]) {
        const c = cell(page, k);
        await expect(c).toContainText("Dòng nguồn:");
        await expect(c.locator(".muted").last()).not.toBeEmpty();
        await expect(c).not.toContainText("Cổng giao tiếp");
      }
      // Không tràn ngang.
      const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      expect(w[0]).toBeLessThanOrEqual(w[1]);
      await page.screenshot({ path: test.info().outputPath(`danh-sach-${vp.width}.png`), fullPage: false });
      await page.locator('#catBody tr[data-catitem="DSE7320"]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: test.info().outputPath(`danh-sach-${vp.width}-dse7320.png`), fullPage: false });
    });
  });
}

test.describe("danh sách bộ điều khiển: bản chuẩn lỗi", () => {
  test.use({ patch: { specstd: STD, specstdFailCalls: [0] } });
  test("cột Dòng nguồn như trước, không tóm tắt", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#bo-dieu-khien");
    await ready(page);
    await expect(page.locator("#catBody thead th").nth(3)).toHaveText("Dòng nguồn");
    await expect(cell(page, "DSE7320")).not.toContainText("Cổng giao tiếp");
    await expect(cell(page, "DSE7320")).not.toContainText("Dòng nguồn:");
  });
});

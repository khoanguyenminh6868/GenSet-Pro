// Màn "Thông số" của BỘ ĐIỀU KHIỂN theo bản chuẩn (man-thong-so-bdk, Khoa chốt 02/12/2026; web/spec-std.js `ctlOf`, `GROUPS.ctl`).
// Bộ điều khiển không có số cũ (e.specs rỗng): mục là TÍNH NĂNG MỚI. Model không có trường nào thì không có mục; trường nguồn
// không ghi thì không có dòng, bool thiếu KHÔNG hiện "Không".
import { test, expect } from "./fixtures.mjs";

const it = (value, suppliers = 1) => ({ value, suppliers, origin: "ctl-sheet" });
const FIELDS_28 = ["usb", "rs232", "rs485", "ethernet", "can", "modbus_rtu", "modbus_tcp", "snmp", "remote_monitoring", "dc_supply", "front_ip", "operating_temp", "dimensions", "measure_voltage",
  "measure_frequency", "measure_current", "accuracy", "auto_start_stop", "mains_failure", "remote_start", "scheduler", "ecu_support", "synchronising", "load_sharing", "load_demand", "dead_bus", "data_logging", "plc"];
const row = (key, fields) => ({ id: `controller:${key}`, key, hash: "h", model: key, make: null, fields });
const STD = { controller: [
  row("DSE7320", { usb: [it(true, 2)], rs485: [it(true)], can: [it(true)], dc_supply: [it("8 to 35 V DC continuous")], front_ip: [it("IP65")], operating_temp: [it("-40 °C to +70 °C")],
    dimensions: [it("216 x 158 x 43 mm (WxHxD)")], measure_voltage: [it("1P2W: AC15V - AC360V (ph-N)"), it("3P3W: AC30V - AC620V (ph-ph)"), it("3P4W: AC15V - AC360V (ph-N)")],
    accuracy: [it("Current Measurement: ±1 % of Nominal (excluding CT error)"), it("Voltage Measurement: ±1 %")], auto_start_stop: [it(true)], mains_failure: [it(true)], plc: [it(true)] }),
  // Chỉ có hãng / model / nơi sản xuất / trường chưa duyệt: không vẽ mục.
  row("DSE6020", { brand: [it("Deep Sea")], model: [it("DSE6020")], made_in: [it("GB")], protections: [it("x")], alarms: [it("y")] }),
  // Không có dòng trong bản chuẩn: không vẽ mục.
] };
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const calls = (page) => page.evaluate(() => window.__gb.specstd || []);

for (const [name, vp] of [["desktop 1280", { width: 1280, height: 900 }], ["mobile 375", { width: 375, height: 800 }]]) {
  test.describe(`bộ điều khiển: mục Thông số ${name}`, () => {
    test.use({ patch: { specstd: STD }, viewport: vp });
    test("một lượt tải, ba nhóm, giá trị khớp bản chuẩn, model không dữ liệu không có mục, chữ không vỡ", async ({ page }) => {
      test.setTimeout(120000);
      await page.goto("/#bo-dieu-khien");
      await ready(page);
      await page.locator('#catBody tr[data-catitem="DSE7320"], #catBody [data-catitem="DSE7320"]').first().click();
      const dt = page.locator("#catBody dt", { hasText: "Chức năng, giao tiếp, điện / cơ" });
      await expect(dt).toHaveCount(1);
      await expect(dt).toContainText("bản chuẩn");
      const dd = dt.locator("xpath=following-sibling::dd[1]");
      // Ba nhóm theo thứ tự.
      await expect(dd.locator(".ctlsec > b")).toHaveText(["Giao tiếp", "Điện / cơ", "Chức năng"]);
      const text = await dd.innerText();
      // Giá trị đúng như bản chuẩn.
      for (const t of ["USB", "RS485", "CAN", "8 to 35 V DC continuous", "IP65", "-40 °C to +70 °C", "216 x 158 x 43 mm (WxHxD)", "1P2W: AC15V - AC360V (ph-N)", "3P3W: AC30V - AC620V (ph-ph)",
        "Current Measurement: ±1 % of Nominal (excluding CT error)", "Voltage Measurement: ±1 %", "Tự khởi động / dừng theo lưới", "Phát hiện mất lưới (AMF)", "PLC lập trình"]) expect(text).toContain(t);
      expect(text).toContain("2 nhà cung cấp"); // USB: 2 NCC
      // Trường nguồn không ghi: không có dòng; bool thiếu KHÔNG là "Không".
      for (const t of ["RS232", "Ethernet", "SNMP", "Modbus", "Chia tải", "Hoà đồng bộ", "Hẹn giờ", "Khởi động từ xa"]) expect(text).not.toContain(t);
      expect(text).not.toMatch(/Không(?! có nghĩa)/);
      await expect(dd.locator("dt")).toHaveCount(12); // 3 giao tiếp + 6 điện / cơ + 3 chức năng, mỗi trường nguồn ghi một dòng
      // Mỗi bool một chữ "Có".
      await expect(dd.locator("dd", { hasText: /^Có/ })).toHaveCount(6); // 6 trường bool
      // Chữ không xuống dòng giữa số / đơn vị: không từ nào bị cắt giữa chừng và trang không tràn ngang.
      const m = await dd.evaluate((e) => {
        const bad = [];
        for (const b of e.querySelectorAll("dd b")) {
          // hộp chữ rơi nhiều dòng thì phải ngắt ở khoảng trắng: so số dòng với số hộp chữ khác cạnh nhau của từ dài nhất.
          const longest = Math.max(...b.textContent.split(/\s+/).map((w) => w.length));
          const probe = document.createElement("span"); probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font:inherit"; probe.textContent = b.textContent.split(/\s+/).sort((x, y) => y.length - x.length)[0];
          b.parentElement.appendChild(probe);
          const w = probe.getBoundingClientRect().width, bw = b.getBoundingClientRect().width; probe.remove();
          if (longest > 1 && bw > 0 && w > b.parentElement.getBoundingClientRect().width + 1) bad.push(b.textContent);
        }
        return { bad, page: document.documentElement.scrollWidth, vw: innerWidth, ddRight: e.getBoundingClientRect().right };
      });
      expect(m.bad).toEqual([]);
      expect(m.page).toBeLessThanOrEqual(m.vw);
      expect(m.ddRight).toBeLessThanOrEqual(m.vw + 1);
      // Một lượt tải: mọi trường của nhóm, KHÔNG has, KHÔNG sup.
      expect(await calls(page)).toEqual([{ part: "controller", fields: FIELDS_28 }]);
      // Model chỉ có hãng / model / trường chưa duyệt: không vẽ mục (không "Thông số bộ điều khiển" và không câu "không có thông số").
      await page.locator("#catBack").click();
      await page.locator('#catBody [data-catitem="DSE6020"]').first().click();
      await expect(page.locator("#catBody .dethead")).toBeVisible();
      await expect(page.locator("#catBody dt", { hasText: "Chức năng, giao tiếp, điện / cơ" })).toHaveCount(0);
      await expect(page.locator("#catBody h4", { hasText: "Thông số bộ điều khiển" })).toHaveCount(0);
      await expect(page.locator("#catBody")).not.toContainText("không có thông số nào");
      // Model không có dòng nào trong bản chuẩn: cũng không có mục.
      await page.locator("#catBack").click();
      await page.locator('#catBody [data-catitem="HGM6110"]').first().click();
      await expect(page.locator("#catBody dt", { hasText: "Chức năng, giao tiếp, điện / cơ" })).toHaveCount(0);
    });

    test("ô chọn Thông số đếm model có mục (1 model), lọc ra đúng model đó", async ({ page }) => {
      test.setTimeout(120000);
      await page.goto("/#bo-dieu-khien");
      await ready(page);
      await expect(page.locator("#catSpec option", { hasText: "Có chức năng, giao tiếp, điện / cơ (1)" })).toHaveCount(1);
      await page.locator("#catSpec").selectOption("ctlSpecs");
      await expect(page.locator("#catBody [data-catitem]")).toHaveCount(1);
      await expect(page.locator("#catBody [data-catitem]")).toHaveAttribute("data-catitem", "DSE7320");
    });
  });
}

test.describe("bộ điều khiển: bản chuẩn lỗi", () => {
  test.use({ patch: { specstd: STD, specstdFailCalls: [0] } });
  test("không có mục Thông số, có dòng ghi chú đúng (không hứa số cũ)", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#bo-dieu-khien");
    await ready(page);
    await page.locator('#catBody [data-catitem="DSE7320"]').first().click();
    await expect(page.locator("#catBody .note", { hasText: "Không tải được bản chuẩn" })).toContainText("mục Thông số bộ điều khiển chưa hiện được");
    await expect(page.locator("#catBody")).not.toContainText("bảng của nhà cung cấp");
    await expect(page.locator("#catBody dt", { hasText: "Chức năng, giao tiếp, điện / cơ" })).toHaveCount(0);
  });
});

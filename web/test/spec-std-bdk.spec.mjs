// Màn "Thông số" của BỘ ĐIỀU KHIỂN theo bản chuẩn (man-thong-so-bdk, Khoa chốt 02/12/2026; web/spec-std.js `ctlOf`, `GROUPS.ctl`).
// Bộ điều khiển không có số cũ (e.specs rỗng): mục là TÍNH NĂNG MỚI. Model không có trường nào thì không có mục; trường nguồn
// không ghi thì không có dòng, bool thiếu KHÔNG hiện "Không".
import { test, expect } from "./fixtures.mjs";

const it = (value, suppliers = 1, extra = {}) => ({ value, suppliers, origin: "ctl-sheet", ...extra });
// 28 trường ba nhóm đầu + 13 trường nhóm "Bảo vệ, hiển thị" (Khoa 03/12/2026), đúng thứ tự CTL_FIELDS.
const FIELDS_41 = ["usb", "rs232", "rs485", "ethernet", "can", "modbus_rtu", "modbus_tcp", "snmp", "remote_monitoring", "dc_supply", "front_ip", "operating_temp", "dimensions", "measure_voltage",
  "measure_frequency", "measure_current", "accuracy", "auto_start_stop", "mains_failure", "remote_start", "scheduler", "ecu_support", "synchronising", "load_sharing", "load_demand", "dead_bus", "data_logging", "plc",
  "protections", "prot_overcurrent", "prot_earth_fault", "prot_reverse_power", "prot_mains_decoupling", "emergency_stop", "alarms", "display", "languages", "event_log", "io", "max_sets", "ul"];
const row = (key, fields) => ({ id: `controller:${key}`, key, hash: "h", model: key, make: null, fields });
const STD = { controller: [
  row("DSE7320", { usb: [it(true, 2)], rs485: [it(true)], can: [it(true)], dc_supply: [it("8 to 35 V DC continuous")], front_ip: [it("IP65")], operating_temp: [it("-40 °C to +70 °C")],
    dimensions: [it("216 x 158 x 43 mm (WxHxD)")], measure_voltage: [it("1P2W: AC15V - AC360V (ph-N)"), it("3P3W: AC30V - AC620V (ph-ph)"), it("3P4W: AC15V - AC360V (ph-N)")],
    accuracy: [it("Current Measurement: ±1 % of Nominal (excluding CT error)"), it("Voltage Measurement: ±1 %")], auto_start_stop: [it(true)], mains_failure: [it(true)], plc: [it(true)] }),
  // Chỉ có hãng / model / nơi sản xuất / trường chưa làm (cellular_sms, governor_avr_control): không vẽ mục.
  row("DSE6020", { brand: [it("Deep Sea")], model: [it("DSE6020")], made_in: [it("GB")], cellular_sms: [it(true)], governor_avr_control: [it(true)] }),
  // Có khối "Bảo vệ, hiển thị" (bdk-web-a): tên trùng nghĩa gộp một tên chuẩn, bool đã có trong danh sách không lặp, cảnh báo dòng riêng.
  // sua-1319: "Gen Over Current" gộp với bool Quá dòng; "Emergency Stop" + bool → dòng riêng "Dừng khẩn"; 81O/U phía lưới ra hai tên chuẩn;
  // "Maintenance Due" nguyên văn ở nhóm "Tên khác" gập sẵn; cả dòng Cảnh báo gập sẵn.
  row("DSE7420", { usb: [it(true)], protections: [it("Overfrequency (ANSI 81H)"), it("Overfrequaency (ANSI 81O)"), it("Overspeed (ANSI 12)"), it("Reverse power (ANSI 32R)"),
    it("Busbar/mains under-voltage (ANSI 27P)"), it("Aux Battery Under Voltage (ANSI 27X)"), it("Gen Over Current"), it("Emergency Stop"), it("Maintenance Due"),
    it("Mains Protection: Over/under frequency (ANSI 81O/U)")], prot_reverse_power: [it(true)], prot_overcurrent: [it(true)], emergency_stop: [it(true)],
    alarms: [it("LOW BATTERY VOLTAGE"), it("Over Speed Warn"), it("Charge Alt Fail")], display: [it("132 × 64 px"), it("Build-in monochromatic 3.2\"")], languages: [it("Chinese, English, Spanish, Russian, Portuguese, Turkish, Polish and French")],
    event_log: [it(150)], io: [it({ kind: "digital_in", count: 8 }), it({ kind: "digital_out", count: 10 }), it({ kind: "analogue_in", count: 6 })],
    max_sets: [it(254, 1, { cond: { application: "gensets and/or bus tie breakers, all controllers must have software version 6.23 or later" } }), it(32, 1, { cond: { application: "Island power management" } })],
    ul: [it(true)] }),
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
      expect(await calls(page)).toEqual([{ part: "controller", fields: FIELDS_41 }]);
      // Model không có trường nào của nhóm thứ tư: không vẽ khối "Bảo vệ, hiển thị".
      await expect(dd.locator(".ctlsec > b", { hasText: "Bảo vệ, hiển thị" })).toHaveCount(0);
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

    test("ô chọn Thông số đếm model có mục (2 model), lọc ra đúng hai model đó", async ({ page }) => {
      test.setTimeout(120000);
      await page.goto("/#bo-dieu-khien");
      await ready(page);
      await expect(page.locator("#catSpec option", { hasText: "Có chức năng, giao tiếp, điện / cơ (2)" })).toHaveCount(1);
      await page.locator("#catSpec").selectOption("ctlSpecs");
      await expect(page.locator("#catBody [data-catitem]")).toHaveCount(2);
      expect((await page.locator("#catBody [data-catitem]").evaluateAll((es) => es.map((e) => e.dataset.catitem))).sort()).toEqual(["DSE7320", "DSE7420"]);
    });

    test("khối Bảo vệ, hiển thị: tên chuẩn + mã ANSI, nhóm con, tên nguồn ở dòng nhỏ, bool không lặp, cảnh báo riêng, io / hoà tối đa, không tràn", async ({ page }, info) => {
      test.setTimeout(120000);
      await page.goto("/#bo-dieu-khien");
      await ready(page);
      await page.locator('#catBody [data-catitem="DSE7420"]').first().click();
      const dd = page.locator("#catBody dt", { hasText: "Chức năng, giao tiếp, điện / cơ" }).locator("xpath=following-sibling::dd[1]");
      await expect(dd.locator(".ctlsec > b")).toHaveText(["Giao tiếp", "Bảo vệ, hiển thị"]);
      const sec = dd.locator(".ctlsec", { has: page.locator("b", { hasText: "Bảo vệ, hiển thị" }) });
      await expect(sec.locator(":scope > dl > dt")).toHaveText(["Bảo vệ", "Dừng khẩn", "Cảnh báo", "Màn hình", "Ngôn ngữ", "Nhật ký sự kiện", "Ngõ vào / ra", "Hoà tối đa", "Chứng nhận UL"]);
      const prot = sec.locator(":scope > dl > dt", { hasText: /^Bảo vệ$/ }).locator("xpath=following-sibling::dd[1]");
      if (process.env.BDK_SHOT) await sec.screenshot({ path: `${process.env.BDK_SHOT}/bdk-bao-ve-${vp.width}-gap.png` });
      await expect(prot.locator(".ctlsub")).toHaveText(["Động cơ", "Máy phát", "Thanh cái / lưới", "Nguồn phụ"]);
      // "Dừng khẩn" không còn trong nhóm Động cơ; bool Quá dòng gộp với "Gen Over Current" (một dòng, không lặp); 81O/U lưới ra hai tên.
      await expect(prot.locator(":scope > div > b")).toHaveText(["Quá tốc độ (ANSI 12)", "Quá tần (ANSI 81H / 81O)", "Quá dòng", "Công suất ngược (ANSI 32R)",
        "Thấp áp thanh cái / lưới (ANSI 27P)", "Thấp tần thanh cái / lưới (ANSI 81U)", "Quá tần thanh cái / lưới (ANSI 81O)", "Thấp áp nguồn phụ / ắc quy (ANSI 27X)"]);
      // Tên nguồn gộp vào tên chuẩn hiện ở dòng nhỏ.
      await expect(prot.locator(".ctlsrc", { hasText: "Overfrequency (ANSI 81H); Overfrequaency (ANSI 81O)" })).toHaveCount(1);
      await expect(prot.locator(".ctlsrc", { hasText: "tên nguồn: Gen Over Current" })).toHaveCount(1);
      await expect(prot.locator(".ctlsrc")).toHaveCount(8);
      // "Tên khác" GẬP sẵn: thấy dòng bấm (số mục), không thấy tên; bấm mới mở.
      const other = prot.locator("details.ctlfold");
      await expect(other).toHaveCount(1);
      await expect(other.locator("summary")).toHaveText("▸Tên khác (nguyên văn nguồn): 1 mục");
      await expect(other).not.toHaveAttribute("open", "");
      await expect(other.getByText("Maintenance Due")).toBeHidden();
      await other.locator("summary").click();
      await expect(other.getByText("Maintenance Due")).toBeVisible();
      // Dòng riêng "Dừng khẩn: Có" ngay dưới Bảo vệ, tên nguồn "Emergency Stop" ở dòng nhỏ.
      const es = sec.locator(":scope > dl > dt", { hasText: "Dừng khẩn" }).locator("xpath=following-sibling::dd[1]");
      await expect(es.locator(":scope > div > b")).toHaveText(["Có"]);
      await expect(es.locator(".ctlsrc")).toHaveText("tên nguồn: Emergency Stop");
      // Cảnh báo GẬP sẵn cả dòng; mở ra thì nhóm con + "Tên khác" bên trong cũng gập.
      const cb = sec.locator(":scope > dl > dt", { hasText: "Cảnh báo" }).locator("xpath=following-sibling::dd[1]");
      const cbf = cb.locator(":scope > details.ctlfold");
      await expect(cbf.locator(":scope > summary")).toHaveText("▸Cảnh báo: 3 mục");
      await expect(cb.getByText("Thấp áp nguồn phụ / ắc quy")).toBeHidden();
      const sum = await cbf.locator(":scope > summary").boundingBox();
      expect(sum.height).toBeGreaterThanOrEqual(28);
      await cbf.locator(":scope > summary").click();
      await expect(cb.locator(".ctlsub")).toHaveText(["Động cơ", "Nguồn phụ"]);
      await expect(cbf.locator(":scope > .ctlfoldb > div > b")).toHaveText(["Quá tốc độ", "Thấp áp nguồn phụ / ắc quy"]);
      await expect(cb.getByText("Charge Alt Fail")).toBeHidden();
      await cb.locator("details.ctlfold details.ctlfold > summary").click();
      await expect(cb.getByText("Charge Alt Fail")).toBeVisible();
      const text = await sec.innerText();
      for (const t of ["132 × 64 px", "Build-in monochromatic 3.2\"", "Chinese, English, Spanish, Russian, Portuguese, Turkish, Polish and French", "150 sự kiện",
        "Vào số 8 · Ra số 10 · Vào tương tự 6", "32 tổ máy — Island power management", "254 tổ máy — gensets and/or bus tie breakers, all controllers must have software version 6.23 or later"]) expect(text).toContain(t);
      // Không suy ra: không "Không", không chạm đất / mất lưới (nguồn không ghi), không dòng LED.
      expect(text).not.toMatch(/Không|Chạm đất|mất lưới|LED/);
      const m = await sec.evaluate((e) => ({ page: document.documentElement.scrollWidth, vw: innerWidth, right: Math.max(...[...e.querySelectorAll("*")].map((x) => x.getBoundingClientRect().right)) }));
      expect(m.page).toBeLessThanOrEqual(m.vw);
      expect(m.right).toBeLessThanOrEqual(m.vw + 1);
      // Ảnh cho báo cáo (chỉ khi đặt BDK_SHOT=<thư mục>): khung nhìn ở đầu khối và ở dòng cuối.
      if (process.env.BDK_SHOT) {
        await sec.screenshot({ path: `${process.env.BDK_SHOT}/bdk-bao-ve-${vp.width}-mo.png` });
        await sec.evaluate((e) => e.scrollIntoView({ block: "start" }));
        await page.screenshot({ path: `${process.env.BDK_SHOT}/bdk-bao-ve-${m.vw}-1.png` });
        await sec.locator(":scope > dl > dt").last().evaluate((e) => e.scrollIntoView({ block: "end" }));
        await page.screenshot({ path: `${process.env.BDK_SHOT}/bdk-bao-ve-${m.vw}-2.png` });
      }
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

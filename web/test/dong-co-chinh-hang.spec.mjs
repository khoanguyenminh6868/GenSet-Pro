// Mục "Thông số động cơ" của chi tiết Danh mục: số của hãng ↔ số nhà cung cấp (man-dong-co-chinh-hang, Khoa 14/12/2026).
// Mỗi dòng: số tờ hãng của đúng mã in đậm kèm tên hãng; không có thì "Không có thông tin chính thức từ hãng"; MỌI số NCC ghi (kể
// cả trùng số hãng) và giá trị một nguồn internet trong khối gập "Số liệu từ Nhà Cung Cấp". Cả động cơ không có số hãng: một câu
// đầu mục + một khối gập. "Hãng" là dữ liệu bản chuẩn (cờ `maker` + `makers` của doc, spec-standard.mjs isPartMaker); trang
// không tự suy. Dữ liệu mẫu: NCC mẫu "tecgen-fujian" đóng vai NCC hãng (chỉ là dữ liệu thử, trang không đọc vai NCC).
// Ảnh chụp nghiệm thu: đặt SHOT_DIR=<thư mục> thì chụp máy tính 1366 (khung mặc định của playwright.config) + điện thoại 375 cho
// ba ca (đủ / một phần / không có), tỉ lệ điểm ảnh 2.
import { test, expect } from "./fixtures.mjs";

const HANG = "tecgen-fujian";
const doc = (key, model, make, fields, extra = {}) => ({ id: `engine:${key}`, key, hash: "h", model, make, fields, ...extra });
const STD = { engine: [
  // Ca 1 "đủ số hãng": mọi dòng có số hãng. Xi lanh 4: hãng + một NCC cùng số (số NCC vẫn có trong khối gập).
  doc("1104C44TAG2", "1104C-44TAG2", "Perkins", {
    cylinders: [{ value: 4, suppliers: 2, ids: [HANG, "hosem-power"], maker: true }],
    compression: [{ value: 16.2, suppliers: 1, ids: [HANG], maker: true }, { value: 16.0, suppliers: 1, ids: ["kaichen-jiangsu"] }],
    displacement: [{ value: 4.41, unit: "L", suppliers: 1, ids: [HANG], maker: true }],
    speed: [{ value: 1500, unit: "rpm", suppliers: 1, ids: [HANG], maker: true }],
    power_kwm: [{ value: { rating: "prime", rpm: 1500, kwm: 103 }, unit: "kW", suppliers: 1, ids: [HANG], maker: true, cond: { rating: "prime", rpm: 1500 } },
      { value: { rating: "standby", rpm: 1500, kwm: 113 }, unit: "kW", suppliers: 1, ids: ["hosem-power"], cond: { rating: "standby", rpm: 1500 } }] },
    { makers: [HANG], makerKeys: ["compr", "cyl", "disp", "engPower", "speed"] }),
  // Ca 2 "một phần": xi lanh chỉ NCC ghi → "Không có thông tin chính thức từ hãng"; dung tích hãng 3,9 trái NCC 4,0 (trái nhau:
  // số hãng in đậm, số NCC trong khối gập); giá trị một nguồn internet nằm trong khối gập, giữ nhãn riêng.
  doc("4BT39G2", "4BT3.9G2", "Cummins", {
    cylinders: [{ value: 4, suppliers: 1, ids: ["hosem-power"] }, { value: 6, suppliers: 0, origin: "one-source" }],
    displacement: [{ value: 3.9, unit: "L", suppliers: 1, ids: [HANG], maker: true }, { value: 4.0, unit: "L", suppliers: 2, ids: ["hosem-power", "kaichen-jiangsu"] }] },
    { makers: [HANG], makerKeys: ["disp"] }),
  // Ca "tờ hãng có ghi mà màn chưa hiện số": NCC hãng có mục điện áp hệ thống (đường cũ) nhưng giá trị catalog của dòng đó là của NCC khác.
  doc("1106A70TAG4", "1106A-70TAG4", "Perkins", { cylinders: [{ value: 6, suppliers: 1, ids: ["hosem-power"] }] }, { makers: [HANG], makerKeys: ["elecv"] }),
  // Ca 3 "không có": không NCC hãng.
  doc("6BTA59G2", "6BTA5.9-G2", "Cummins", { cylinders: [{ value: 6, suppliers: 2, ids: ["hosem-power", "kaichen-jiangsu"] }], displacement: [{ value: 5.9, unit: "L", suppliers: 1, ids: ["kaichen-jiangsu"] }] }),
] };
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
// Chờ bản chuẩn tải xong (đọc lại phần đầu của dấu là bước cuối) rồi mở chi tiết một động cơ.
async function openEng(page, key) {
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(async () => (await page.evaluate(() => window.__gb.specstdMeta || [])).join(), { timeout: 60000 }).toBe("full,head");
  const row = page.locator(`#catBody tr[data-catitem="${key}"]`);
  while (!(await row.count()) && (await page.locator("#catMore").count())) await page.locator("#catMore").click();
  await row.click();
  await expect(page.locator("#catBody h4", { hasText: "Thông số động cơ" })).toBeVisible();
}
const dd = (page, label) => page.locator("#catBody dt", { hasText: label }).first().locator("xpath=following-sibling::dd[1]");
// Màn mở bằng modal (chỉ .mscroll cuộn): fullPage chụp trang nền, nên kéo khung cao đủ mục Thông số rồi chụp khung.
const shot = async (page, name) => {
  if (!process.env.SHOT_DIR) return;
  const w = page.viewportSize().width;
  await page.setViewportSize({ width: w, height: w < 500 ? 1700 : 1250 });
  await page.evaluate(() => document.querySelectorAll(".mscroll").forEach((x) => { x.scrollTop = 0; })); // đầu chi tiết (đầu trang dính che dòng cuộn tới)
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png` });
};

test.use({ patch: { specstd: STD }, ...(process.env.SHOT_DIR ? { deviceScaleFactor: 2 } : {}) });

test("đủ số hãng: mọi dòng in đậm số của hãng kèm tên hãng; số NCC (kể cả trùng số hãng) trong khối gập, gập sẵn", async ({ page }) => {
  test.setTimeout(120000);
  await openEng(page, "1104C44TAG2");
  await expect(page.locator("#catBody .mkno")).toHaveCount(0);
  const cyl = dd(page, "Số xi lanh");
  await expect(cyl.locator(".mkval b")).toHaveText("4");
  await expect(cyl.locator(".mkval")).toContainText("số của hãng FUJIAN TECGEN POWER CO., LTD.");
  const fold = cyl.locator("details.nccfold");
  await expect(fold).not.toHaveAttribute("open", "");
  await expect(fold.locator("summary")).toHaveText(/Số liệu từ Nhà Cung Cấp: 1 giá trị · 1 NCC/);
  await expect(fold.locator(".ctlfoldb")).toBeHidden();
  await fold.locator("summary").click();
  await expect(fold.locator(".ctlfoldb")).toContainText("4 (1 nhà cung cấp)");
  // Tỉ số nén: hãng 16,2 ↔ NCC 16,0.
  const cmp = dd(page, "Tỉ số nén");
  await expect(cmp.locator(".mkval b")).toHaveText("16,2 : 1");
  await expect(cmp.locator("details.nccfold .ctlfoldb")).toContainText("16 : 1 (1 nhà cung cấp)");
  // Công suất: điều kiện của số hãng giữ; số standby chỉ NCC ghi nằm trong khối gập kèm điều kiện.
  const pw = dd(page, "Công suất động cơ");
  // Đơn vị như nguồn ghi (man-dong-co-2 việc 2): mục `unit: "kW"` không cờ kWm → "kW".
  await expect(pw.locator(".mkval")).toContainText("103 kW (");
  // Điều kiện một dòng "•" dưới số, các phần nối " · " (tach-dieu-kien, Khoa 15/12/2026 C1).
  await expect(pw.locator(".mkval .mkconds > div")).toHaveText(["liên tục (prime) · 1500 rpm"]);
  await expect(pw.locator(".mkval")).not.toContainText("điều kiện:");
  const v113 = pw.locator("details.nccfold .ctlfoldb > div", { hasText: "113 kW" });
  await expect(v113.locator(":scope > span.muted")).toHaveText("(1 nhà cung cấp)");
  await expect(v113.locator(".mkconds > div")).toHaveText(["dự phòng (standby) · 1500 rpm (1)"]);
  // Nhóm đường cũ (đường kính × hành trình): giá trị catalog của NCC hãng in đậm.
  await expect(dd(page, "Đường kính").locator(".mkval")).toContainText("số của hãng FUJIAN TECGEN POWER CO., LTD.");
  await shot(page, "du-so-hang-may-tinh");
});

test("một phần: dòng không có số hãng ghi 'Không có thông tin chính thức từ hãng'; hãng và NCC trái nhau: số hãng in đậm, số NCC trong khối gập; giá trị một nguồn giữ nhãn", async ({ page }) => {
  test.setTimeout(120000);
  await openEng(page, "4BT39G2");
  const cyl = dd(page, "Số xi lanh");
  await expect(cyl.locator(".mkno")).toHaveText("Không có thông tin chính thức từ hãng");
  await expect(cyl.locator(".mkval")).toHaveCount(0);
  await expect(cyl.locator("details.nccfold summary")).toHaveText(/2 giá trị · 1 NCC · 1 giá trị một nguồn internet/);
  await expect(cyl.locator("details.nccfold .ctlfoldb")).toContainText("6 (một nguồn internet, chưa nhà cung cấp nào ghi)");
  const disp = dd(page, "Dung tích");
  await expect(disp.locator(".mkval b")).toHaveText("3,9 L");
  await expect(disp.locator("details.nccfold summary")).toHaveText(/1 giá trị · 2 NCC/);
  await expect(disp.locator("details.nccfold .ctlfoldb")).toContainText("4 L (2 nhà cung cấp)");
  await expect(disp.locator("details.nccfold .ctlfoldb")).not.toContainText("3,9");
  await shot(page, "mot-phan-may-tinh");
});

test("tờ hãng có ghi một nhóm đường cũ mà màn chưa hiện số của tờ: nói đúng điều đó, không nói 'không có thông tin chính thức'", async ({ page }) => {
  test.setTimeout(120000);
  await openEng(page, "1106A70TAG4");
  const v = dd(page, "Điện áp");
  await expect(v.locator(".mkhid")).toContainText("Tờ của hãng có ghi mục này nhưng màn chưa hiện được số của tờ");
  await expect(v.locator(".mkno")).toHaveCount(0);
  // Không phải ca "cả động cơ không có số hãng".
  await expect(page.locator("#catBody .note.mkno")).toHaveCount(0);
});

test("không có số hãng: một câu đầu mục + MỘT khối gập cho cả mục; mở ra đủ mọi dòng như cũ", async ({ page }) => {
  test.setTimeout(120000);
  await openEng(page, "6BTA59G2");
  await expect(page.locator("#catBody .note.mkno")).toHaveText("Không có thông tin chính thức từ hãng cho động cơ này: mọi số dưới đây do nhà cung cấp ghi.");
  const folds = page.locator("#catBody details.nccfold");
  await expect(folds).toHaveCount(1);
  await expect(folds.locator("summary")).toHaveText(/Số liệu từ Nhà Cung Cấp: \d+ thông số · \d+ giá trị · \d+ NCC/);
  await expect(page.locator("#catBody dt", { hasText: "Số xi lanh" })).toBeHidden();
  await shot(page, "khong-co-may-tinh");
  await folds.locator("summary").click();
  await expect(dd(page, "Số xi lanh")).toContainText("6 (2 nhà cung cấp)");
  await expect(dd(page, "Làm mát")).toContainText("Water Cooling");
  // Khối "Thông số tổ máy dùng model này" giữ nguyên (không gập, không câu hãng).
  await expect(page.locator("#catBody h4", { hasText: "Thông số tổ máy dùng model này" })).toBeVisible();
});

test("chưa biết NCC nào là hãng (lượt NCC hãng lỗi): cả phần về đường cũ như trước, không khối gập", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => { window.__gbPatch = { ...window.__gbPatch, specstdMakersFail: true }; });
  await page.goto("/#dong-co");
  await ready(page);
  await expect(page.locator("#catList .note")).toContainText("Không tải được bản chuẩn", { timeout: 60000 });
  await page.locator('#catBody tr[data-catitem="1104C44TAG2"]').click();
  await expect(page.locator("#catBody details.nccfold")).toHaveCount(0);
  await expect(page.locator("#catBody")).toContainText("Chưa tách được số của hãng khỏi số nhà cung cấp");
});

test.describe("điện thoại 375", () => {
  test.use({ viewport: { width: 375, height: 800 }, patch: { specstd: STD } });
  for (const [key, name] of [["1104C44TAG2", "du-so-hang-dien-thoai"], ["4BT39G2", "mot-phan-dien-thoai"], ["6BTA59G2", "khong-co-dien-thoai"]]) {
    test(`${name}: không tràn ngang, khối gập bấm được`, async ({ page }) => {
      test.setTimeout(120000);
      await openEng(page, key);
      const fold = page.locator("#catBody details.nccfold > summary").first();
      const box = await fold.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(28);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      await shot(page, name);
    });
  }
});

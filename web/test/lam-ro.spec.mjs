// Tab Tổng quan, mục "Làm rõ HSMT" (Khoa 12/12/2026): chỉ hiện khi lamro/<TBMT> có nội dung; câu hỏi, trả lời, tệp đính kèm
// mở / tải đúng tệp của lamro (không phải tệp cùng số thứ tự của hsmt). Dữ liệu bịa.
import { test, expect, RICH, openApp, writesOf } from "./fixtures.mjs";

const LAMRO = { notifyNo: RICH, at: "2026-12-12T04:00:00.000Z",
  files: [{ id: "a", name: "Cau hoi (BỊA).pdf", size: 271389, url: "/_gh/901" }, { id: "b", name: "Tra loi (BỊA).rar", size: 3019781, url: "/_gh/902" }, { id: "c", name: "Hong (BỊA).pdf", error: "không tải được" }],
  items: [
    { no: "C2", name: "Yêu cầu chưa đáp (BỊA)", reqAt: "2026-12-10T08:00:00+07:00", rounds: [{ resAt: "", rows: [{ subject: "Khác", question: "Câu hỏi hai <b>x</b>", answer: "" }], reqFile: "c" }], more: [] },
    { no: "C1", name: "Yêu cầu làm rõ E-HSMT (BỊA)", reqAt: "2026-12-08T23:58:46+07:00", rounds: [{ resAt: "2026-12-11T15:59:21+07:00", rows: [{ subject: "Yêu cầu về kỹ thuật", question: "Câu hỏi một", answer: "Trả lời một" }], reqFile: "a", resFile: "b" }], more: [{ n: 1, text: "Bổ sung một", at: "2026-12-12T09:00:00+07:00" }] },
  ] };
const HSMT = { [RICH]: { files: [{ name: "HSMT (BỊA).pdf", size: 1000, url: "/_gh/1" }, { name: "HSMT2 (BỊA).rar", size: 1000, url: "/_gh/2" }], updatedAt: "2026-11-02T00:00:00.000Z" } };

test.describe("có làm rõ", () => {
  test.use({ patch: { colls: { lamro: { [RICH]: LAMRO }, hsmt: HSMT } } });
  for (const vp of [{ width: 1280, height: 900 }, { width: 375, height: 812 }]) {
    test(`nội dung, tệp, chưa trả lời (${vp.width}px)`, async ({ page }) => {
      await page.setViewportSize(vp);
      await openApp(page, "#goi/" + RICH);
      const box = page.locator("#lamro");
      await expect(box).toContainText("Làm rõ HSMT (2)");
      for (const s of ["Yêu cầu về kỹ thuật", "Câu hỏi một", "Trả lời một", "Bổ sung một", "Câu hỏi hai <b>x</b>", "Cau hoi (BỊA).pdf", "2.88 MB", "Chưa tải được, bot sẽ thử lại"]) await expect(box).toContainText(s);
      await expect(box.locator("details").nth(0).locator(".chip")).toHaveText("Chưa trả lời");
      await expect(box.locator("details").nth(1).locator(".chip")).toHaveCount(0);
      await expect(box.locator("details").nth(1).locator("summary")).toContainText("08/12/2026");
      expect(await box.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
      if (process.env.LAMRO_SHOT) { await box.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.LAMRO_SHOT}/lamro-${vp.width}.png` }); }
    });
  }
  for (const width of [1280, 375, 360]) test(`lưới: nhãn dưới hình thức đấu thầu (điện thoại: cạnh nút copy), chỉ ở gói có làm rõ (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openApp(page);
    const row = page.locator(`#grid tr[data-key="${RICH}"]`), cell = row.locator("td.c-name"), line = cell.locator(".lrline"), side = row.locator("td.c-no .mlr");
    const [on, off] = width > 640 ? [line, side] : [side, line];
    await expect(on).toBeVisible();
    await expect(on).toHaveText("Có y/c làm rõ HSMT" + (width > 640 ? " (2)" : ""));
    await expect(off).toBeHidden();
    await expect(page.locator("#grid .lrline")).toHaveCount(1);
    if (width > 640) expect(await cell.evaluate((e) => !!(e.querySelector(".fline").compareDocumentPosition(e.querySelector(".lrline")) & 4))).toBe(true);
    else { // cùng hàng với nút copy, bên phải; chỉ xuống dòng khi không đủ chỗ (CI không có IBM Plex, phông thay thế rộng hơn)
      const c = await row.locator("td.c-no .cc-m").boundingBox(), l = await side.boundingBox(), td = await row.locator("td.c-no").boundingBox();
      if (c.x + c.width + 4 + l.width <= td.x + td.width - 1) {
        expect(Math.abs(c.y + c.height / 2 - l.y - l.height / 2)).toBeLessThan(6);
        expect(l.x).toBeGreaterThanOrEqual(c.x + c.width);
      }
      expect(l.x + l.width).toBeLessThanOrEqual(width);
    }
    if (process.env.LAMRO_SHOT) { await cell.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.LAMRO_SHOT}/luoi-${width}.png` }); }
  });
  test("bỏ tệp: hỏi lại, Huỷ không đổi gì; bỏ thì chỉ tệp đó mất, giữ nguyên danh sách tệp HSMT và updatedAt", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    const box = page.locator("#lamro"), row = box.locator(".docrow", { hasText: "Cau hoi (BỊA).pdf" });
    await expect(box.locator("[data-lrdel]")).toHaveCount(3);
    await row.locator("[data-lrdel]").click();
    await page.locator("#ov [data-close]").last().click();
    await expect(box.locator(".docrow")).toHaveCount(3);
    expect(await writesOf(page, "hsmt/")).toHaveLength(0);
    await row.locator("[data-lrdel]").click();
    await expect(page.locator("#ov")).toContainText("Lấy lại tệp");
    await page.locator("#lrDelOk").click();
    await expect(box.locator(".docrow")).toHaveCount(2);
    await expect(box).toContainText("Câu hỏi một");
    const [w] = await writesOf(page, "hsmt/" + RICH);
    expect(Object.keys(w.data.lamroOff)).toEqual(["a"]);
    expect(w.data.files).toEqual(HSMT[RICH].files);
    expect(w.data.updatedAt).toBe(HSMT[RICH].updatedAt);
  });
  test("bấm tệp: lấy đúng địa chỉ tệp làm rõ", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await page.evaluate(() => { window.__got = []; window.genbidFetch = async (u) => { window.__got.push(u); return new Blob(["x"]); }; });
    const dl = page.waitForEvent("download");
    await page.locator('#lamro [data-dlfile]').click();
    expect((await dl).suggestedFilename()).toContain("Tra loi");
    await page.locator('#lamro [data-openpdf]').click();
    await expect(page.locator("#mdl h2").first()).toHaveText("Cau hoi (BỊA).pdf");
    expect(await page.evaluate(() => window.__got)).toEqual(["/_gh/902", "/_gh/901"]);
  });
});

for (const [doneAt, n] of [["2026-12-12T03:00:00.000Z", 2], ["2026-12-12T09:00:00.000Z", 3]]) test.describe(`Lấy lại tệp xong lúc ${doneAt}`, () => {
  test.use({ patch: { colls: { lamro: { [RICH]: LAMRO }, hsmt: { [RICH]: { ...HSMT[RICH], lamroOff: { a: "2026-12-12T05:00:00.000Z" } } }, hsmtreq: { [RICH]: { requestedAt: "2026-12-12T02:00:00.000Z", doneAt } } } } });
  test(`tệp đã bỏ: còn ${n}/3 tệp`, async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await expect(page.locator("#lamro .docrow")).toHaveCount(n);
  });
});

test.describe("không có làm rõ", () => {
  test.use({ patch: { colls: { lamro: { [RICH]: { notifyNo: RICH, items: [], files: [], at: "2026-12-12T04:00:00.000Z" } }, hsmt: HSMT } } });
  test("không hiện mục", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await expect(page.locator("#dbody .docrow")).toHaveCount(2);
    await expect(page.locator("#lamro")).toHaveCount(0);
  });
});

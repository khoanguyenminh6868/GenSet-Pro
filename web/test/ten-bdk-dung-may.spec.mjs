// Tên bộ điều khiển + dòng phụ (ten-bdk-dung-may, Khoa 13/12/2026; config-bot ctlNameApply / ctl-offer.mjs): tên chính là model có
// datasheet chứng minh, chữ NCC ghi ở dòng phụ "NCC X ghi DSE7320, cần hỏi đời"; bộ NCC chỉ ghi trong câu không cho máy này: chip
// "NCC có dùng, chưa rõ cho máy này" + dòng phụ; NCC đề xuất: "có dùng …, chưa rõ cho máy này". Màn 360 px không tràn ngang.
// Kết quả cũ (không có các trường mới): như trước.
import { test, expect, SEED, RICH, openApp, openTab } from "./fixtures.mjs";

const cm = SEED.colls.configmatch[RICH];

test("kết quả cũ: không dòng phụ, không chip 'có dùng'", async ({ page }) => {
  await openApp(page, "#goi/" + RICH);
  await openTab(page, "config");
  await expect(page.locator("#dbody .cfgcard").first()).toBeVisible();
  await expect(page.locator("#dbody .cfgctlsub, #dbody .cfgused")).toHaveCount(0);
  await expect(page.locator("#dbody .cfgcard", { hasText: "chưa rõ cho máy này" })).toHaveCount(0);
});

test.describe("tên theo tờ + dòng phụ", () => {
  const c0 = cm.result.configs[0], s0 = c0.suppliers[0];
  const controller = { model: "DSE7320 MKII", make: "Deep Sea", src: { kind: "controller", supplierId: s0.supplierId, n: 101, line: "This model is rated 2000 kW … DSE7320 controller." },
    asked: { model: "DSE7320", by: [s0.supplierId], gen: true, note: `NCC ${s0.supplierId} ghi DSE7320, cần hỏi đời` },
    used: { by: s0.supplierId, kind: "other", label: `NCC ${s0.supplierId} có dùng DSE7320, chưa rõ cho máy này, cần hỏi` } };
  const suppliers = [{ ...s0, hasController: false, ctlUse: "other", ctlAs: "DSE7320" }, ...c0.suppliers.slice(1)];
  const doc = { ...cm, result: { ...cm.result, configs: [{ ...c0, controller, suppliers }, ...cm.result.configs.slice(1)] } };
  test.use({ patch: { colls: { configmatch: { [RICH]: doc } } }, viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

  test("thẻ #1: tên DSE7320 MKII, dòng phụ, chip; NCC 'có dùng'; 360 px không tràn", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await openTab(page, "config");
    const card = page.locator("#dbody .cfgcard").first();
    const blk = card.locator(".cfgblk", { hasText: "Bộ điều khiển:" }).first();
    await expect(blk).toContainText("DSE7320 MKII");
    await expect(blk.locator(".cfgctlsub")).toHaveText(`NCC ${s0.supplierId} ghi DSE7320, cần hỏi đời · NCC ${s0.supplierId} có dùng DSE7320, chưa rõ cho máy này, cần hỏi`);
    await expect(blk.locator(".cfgused")).toHaveText("NCC có dùng, chưa rõ cho máy này");
    const supLi = card.locator("ol.suplist > li").first();
    await expect(supLi).toContainText("có dùng DSE7320, chưa rõ cho máy này");
    await expect(supLi).not.toContainText("có bộ điều khiển DSE7320");
    // Dòng phụ nằm dưới tên (khối riêng), không tràn màn 360 px.
    const [nameBox, subBox] = await Promise.all([blk.locator(".cfgctl, a").first().boundingBox(), blk.locator(".cfgctlsub").boundingBox()]);
    expect(subBox.y).toBeGreaterThan(nameBox.y);
    expect(subBox.x + subBox.width).toBeLessThanOrEqual(361);
    const [sw, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(sw).toBeLessThanOrEqual(vw);
  });
});

// Danh mục không bắt đầu dựng trên bản nhà cung cấp chưa đồng bộ (danh-muc-nhanh, Khoa 01/12/2026): trang hiện hồ sơ NCC
// từ bản trên máy trước, catchUp của shim.js đưa bản mới về sau; dựng ngay thì bản dựng đó bị bỏ khi bản mới về (~42 s phí ở
// ca quan sát 30/11). catEnsure chờ db.synced("supplier" / "supdeleted") (tối đa CAT_SYNC_WAIT) rồi mới dựng.
// fake-shim.js giả lập catchUp bằng patch.catchUp.
import { test, expect } from "./fixtures.mjs";

const counting = (page) => page.addInitScript(() => {
  const n = (window.__w = { made: 0, stopped: 0, sent: [] });
  const W = window.Worker;
  window.Worker = class extends W {
    constructor(u, o) { super(u, o); if (String(u).includes("catalog-worker")) n.made++; }
    postMessage(m, ...a) { if (m?.suppliers) n.sent.push(m.suppliers.map((s) => s.id).sort()); return super.postMessage(m, ...a); }
    terminate() { n.stopped++; return super.terminate(); }
  };
});
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const counts = (page) => page.evaluate(() => window.__w);

test.describe("bản NCC mới về sau khi mở trang", () => {
  test.use({ patch: { catchUp: { ms: 4000, colls: { supplier: { "zz-moi": { id: "zz-moi", name: "ZZ mới" } } } } } });
  test("chờ đồng bộ rồi mới dựng: một lần dựng, trên bản mới", async ({ page }) => {
    test.setTimeout(120000);
    await counting(page);
    await page.goto("/#dong-co");
    await ready(page);
    const w = await counts(page);
    expect(w.made, "không có bản dựng bị bỏ").toBe(1);
    expect(w.stopped).toBe(0);
    expect(w.sent).toHaveLength(1);
    expect(w.sent[0], "dựng trên bản đã có NCC mới về").toContain("zz-moi");
    expect(await page.evaluate(() => window.__gb.synced.supplier)).toBeGreaterThan(0);
  });
});

test.describe("đồng bộ không bao giờ xong (mạng lỗi / treo)", () => {
  test.use({ patch: { catchUp: { hang: true } } });
  test("quá hạn thì vẫn dựng trên bản đang có", async ({ page }) => {
    test.setTimeout(120000);
    await counting(page);
    // CAT_SYNC_WAIT (90 s) rút còn 1 s.
    await page.addInitScript(() => { const later = window.setTimeout; window.setTimeout = (f, ms, ...a) => later(f, ms === 90000 ? 1000 : ms, ...a); });
    await page.goto("/#dong-co");
    await ready(page);
    expect((await counts(page)).made).toBe(1);
  });
});

test.describe("NCC đổi giữa lúc dựng (sau khi đã đồng bộ)", () => {
  test("luật cũ giữ nguyên: bản đang dựng bị dừng, dựng lại trên bản mới", async ({ page }) => {
    test.setTimeout(120000);
    await counting(page);
    // Giữ tin gửi worker để đổi hồ sơ đúng lúc bản dựng đang chạy.
    await page.addInitScript(() => {
      const post = Worker.prototype.postMessage;
      window.__held = [];
      Worker.prototype.postMessage = function (...a) { if (window.__hold && a[0]?.suppliers) window.__held.push(() => post.apply(this, a)); else post.apply(this, a); };
      window.__hold = true;
    });
    await page.goto("/#dong-co");
    await expect.poll(() => page.evaluate(() => window.__held.length)).toBe(1);
    await page.evaluate(async () => (await window.claude.use("db")).doc("supplier/zz-giua").set({ id: "zz-giua", name: "zz" }));
    await expect.poll(async () => (await counts(page)).stopped).toBe(1);
    await page.evaluate(() => { window.__hold = false; window.__held.splice(0).forEach((f) => f()); });
    await ready(page);
    const w = await counts(page);
    expect(w.made).toBe(2);
    expect(w.sent.at(-1)).toContain("zz-giua");
  });
});

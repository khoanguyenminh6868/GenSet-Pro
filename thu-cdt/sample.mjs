// NHÁNH THỬ, không merge (điều phối 12/12/2026, PR B màn Chủ đầu tư): đọc MẪU 3–5 chủ đầu tư trên trang công khai
// "Tổ chức, cá nhân được phê duyệt" của muasamcong, CHỈ ĐỌC, không ghi Supabase, để biết cấu trúc trang trước khi viết bộ đọc.
// Mở trang như người dùng (trình duyệt có cửa sổ qua xvfb, gõ / bấm, giãn cách); gặp xác minh / CAPTCHA / 401 / 403 / 429 thì
// dừng và ghi lại, không lách. Ghi: mọi phản hồi JSON của muasamcong (URL, mã, thân đã che email / số điện thoại), chữ trang,
// ảnh màn hình → thư mục OUT (artifact giữ 1 ngày).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const OUT = process.env.OUT || "out";
const NAMES = (process.env.NAMES || "").split("|").map((s) => s.trim()).filter(Boolean);
const DELAY = 1000 * Number(process.env.DELAY || 6);
const LIST = "https://muasamcong.mof.gov.vn/web/guest/approved-contractors-list";
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { const s = a.join(" "); console.log(s); fs.appendFileSync(path.join(OUT, "log.txt"), s + "\n"); };
// Che email và số điện thoại (chỉ để xem cấu trúc; giữ 3 chữ số đầu và độ dài).
const mask = (s) => String(s).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]").replace(/(?<!\d)(\+?84|0)(\d[\d .-]{7,12}\d)(?!\d)/g, (m) => m.slice(0, 3) + "…(" + m.replace(/\D/g, "").length + " số)");
let stop = "", step = 0;
const responses = [];

const browser = await chromium.launch({ headless: false, args: ["--window-size=1280,900"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "vi-VN" });
const page = await ctx.newPage();
page.on("response", async (r) => {
  const u = r.url();
  if (!/muasamcong\./.test(u)) return;
  const st = r.status(), ct = r.headers()["content-type"] || "";
  if ([401, 403, 429].includes(st)) { stop ||= `HTTP ${st} ${u}`; log("DỪNG:", stop); }
  if (!/json/.test(ct)) return;
  let body = "";
  try { body = await r.text(); } catch {}
  responses.push({ step, url: u, method: r.request().method(), status: st, post: mask(r.request().postData() || "").slice(0, 2000), body: mask(body).slice(0, 20000) });
});
const challenged = () => page.evaluate(() => {
  const f = [...document.querySelectorAll('iframe[src*="recaptcha"][src*="bframe"]')].some((e) => e.getBoundingClientRect().height > 50);
  return f || /xác minh bạn không phải|not a robot|unusual traffic/i.test(document.body.innerText.slice(0, 5000));
}).catch(() => false);
async function snap(name) {
  step++;
  await page.waitForTimeout(2500);
  if (await challenged()) { stop ||= "trang yêu cầu xác minh (CAPTCHA)"; log("DỪNG:", stop); }
  const text = await page.evaluate(() => document.body.innerText).catch(() => "");
  fs.writeFileSync(path.join(OUT, `${String(step).padStart(2, "0")}-${name}.txt`), page.url() + "\n\n" + mask(text).slice(0, 30000));
  const html = await page.evaluate(() => document.querySelector("#content, main, body")?.outerHTML || "").catch(() => "");
  fs.writeFileSync(path.join(OUT, `${String(step).padStart(2, "0")}-${name}.html`), mask(html).slice(0, 400000));
  await page.screenshot({ path: path.join(OUT, `${String(step).padStart(2, "0")}-${name}.png`), fullPage: true }).catch(() => {});
  log(`bước ${step} ${name}: ${page.url()}`);
}
try {
  await page.goto(LIST, { waitUntil: "domcontentloaded", timeout: 90000 });
  await snap("danh-sach");
  if (!stop) {
    const tab = page.getByText("Chủ đầu tư", { exact: true }).first();
    log("tab Chủ đầu tư:", await tab.count());
    if (await tab.count()) { await tab.click(); await snap("tab-chu-dau-tu"); }
  }
  for (const name of NAMES) {
    if (stop) break;
    await page.waitForTimeout(DELAY);
    const inputs = page.locator('input[type="text"]:visible, input:not([type]):visible, input[type="search"]:visible');
    log("ô nhập thấy:", await inputs.count(), JSON.stringify(await inputs.evaluateAll((xs) => xs.map((x) => x.placeholder || x.name || x.id))));
    const box = page.locator('input[placeholder*="Nhập"]:visible, input[placeholder*="Tìm"]:visible, input[placeholder*="mã"]:visible').first();
    if (!(await box.count())) { log("không thấy ô tìm"); break; }
    await box.fill(name);
    await box.press("Enter");
    await snap("tim-" + name.slice(0, 20).replace(/[^\p{L}\p{N}]+/gu, "-"));
    if (stop) break;
    // Mở kết quả đầu (tiêu đề / link trong khối kết quả), xem trang chi tiết có gì.
    const first = page.locator("h2 a, h3 a, a h2, a h3, .card a, .item a, h2, h3").filter({ hasText: /\p{L}{3}/u }).first();
    log("kết quả đầu:", await first.count() ? (await first.innerText()).slice(0, 120) : "(không có)");
    if (await first.count()) {
      const pop = ctx.waitForEvent("page", { timeout: 8000 }).catch(() => null);
      await first.click().catch((e) => log("bấm lỗi:", e.message));
      const np = await pop;
      if (np) { await np.waitForLoadState("domcontentloaded").catch(() => {}); log("mở tab mới:", np.url()); const t = await np.evaluate(() => document.body.innerText).catch(() => ""); fs.writeFileSync(path.join(OUT, `tab-${step}.txt`), np.url() + "\n\n" + mask(t).slice(0, 30000)); await np.close(); }
      await snap("chi-tiet-" + name.slice(0, 20).replace(/[^\p{L}\p{N}]+/gu, "-"));
      if (!np && !stop) { await page.goBack().catch(() => {}); await page.waitForTimeout(2000); }
    }
  }
} catch (e) {
  log("LỖI:", e.stack || e.message);
} finally {
  fs.writeFileSync(path.join(OUT, "responses.json"), JSON.stringify(responses, null, 1));
  log(`xong: ${responses.length} phản hồi JSON; dừng: ${stop || "không"}`);
  for (const r of responses) log(`  [${r.step}] ${r.status} ${r.method} ${r.url.slice(0, 200)} (${r.body.length} ký tự)`);
  await browser.close();
}

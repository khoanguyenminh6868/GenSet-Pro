// NHÁNH THỬ, không merge (điều phối 12/12/2026, PR B màn Chủ đầu tư): đọc MẪU 3–5 chủ đầu tư trên trang công khai
// "Tổ chức, cá nhân được phê duyệt" của muasamcong, CHỈ ĐỌC, không ghi Supabase, để biết cấu trúc trang trước khi viết bộ đọc.
// Mở trang như người dùng (trình duyệt có cửa sổ qua xvfb, bấm / gõ, giãn cách); gặp xác minh / CAPTCHA / 401 / 403 / 429 thì
// dừng và ghi lại, không lách. Log chỉ in CẤU TRÚC: tên trường + kiểu + độ dài; giá trị chỉ in cho trường không thuộc nhóm có thể
// là thông tin cá nhân (người đại diện, liên hệ, điện thoại, email...), và đã che số điện thoại / email.
import { chromium } from "playwright";

const NAMES = (process.env.NAMES || "").split("|").map((s) => s.trim()).filter(Boolean);
const DELAY = 1000 * Number(process.env.DELAY || 6);
const LIST = "https://muasamcong.mof.gov.vn/web/guest/approved-contractors-list";
const log = (...a) => console.log(a.join(" "));
const mask = (s) => String(s).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]").replace(/(?<!\d)(\+?84|0)(\d[\d .-]{7,12}\d)(?!\d)/g, (m) => m.slice(0, 3) + "…(" + m.replace(/\D/g, "").length + " số)");
const PERSONAL = /rep|nguoi|người|contact|phone|mobile|email|mail|fax|tel|dai.?dien|đại diện|legal|person|owner|director|cmnd|cccd|idcard|birth/i;
// Cấu trúc một giá trị JSON: object → { khoá: cấu trúc }, mảng → [cấu trúc phần tử đầu] + độ dài.
function shape(v, depth = 0, key = "") {
  if (v === null) return "null";
  if (Array.isArray(v)) return depth > 4 ? `[mảng ${v.length}]` : { "[mảng]": v.length, "[0]": v.length ? shape(v[0], depth + 1, key) : null };
  if (typeof v === "object") { if (depth > 4) return "{…}"; const o = {}; for (const [k, x] of Object.entries(v)) o[k] = shape(x, depth + 1, k); return o; }
  if (typeof v === "string") return PERSONAL.test(key) ? `chuỗi(${v.length}, ẩn)` : `"${mask(v).slice(0, 120)}"`;
  return PERSONAL.test(key) ? `${typeof v}(ẩn)` : v;
}
let stop = "", step = 0;
const browser = await chromium.launch({ headless: false, args: ["--window-size=1280,900"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "vi-VN" });
const page = await ctx.newPage();
page.on("response", async (r) => {
  const u = r.url();
  if (!/muasamcong\./.test(u) || /js_resolve_modules|\.js(\?|$)|\.css/.test(u)) return;
  const st = r.status(), ct = r.headers()["content-type"] || "";
  if ([401, 403, 429].includes(st)) { stop ||= `HTTP ${st} ${u}`; log("DỪNG:", stop); }
  if (!/json/.test(ct) || /get-time-now/.test(u)) return;
  let body = "";
  try { body = await r.text(); } catch {}
  log(`\n=== [bước ${step}] ${st} ${r.request().method()} ${u}`);
  const post = r.request().postData();
  if (post) log("POST:", mask(post).slice(0, 1500));
  try { log("CẤU TRÚC:", JSON.stringify(shape(JSON.parse(body)), null, 1).slice(0, 6000)); } catch { log("không phải JSON:", body.length); }
});
const challenged = () => page.evaluate(() => {
  const f = [...document.querySelectorAll('iframe[src*="recaptcha"][src*="bframe"]')].some((e) => e.getBoundingClientRect().height > 50);
  return f || /xác minh bạn không phải|not a robot|unusual traffic/i.test(document.body.innerText.slice(0, 5000));
}).catch(() => false);
async function snap(name) {
  step++;
  await page.waitForTimeout(3000);
  if (await challenged()) { stop ||= "trang yêu cầu xác minh (CAPTCHA)"; log("DỪNG:", stop); }
  log(`--- bước ${step} ${name}: ${page.url()}`);
}
try {
  await page.goto(LIST, { waitUntil: "domcontentloaded", timeout: 90000 });
  await snap("danh-sach");
  // Các phần tử có chữ "Chủ đầu tư" và có hiện không (lượt 1: phần tử đầu bị ẩn, bấm hết giờ).
  const cands = await page.evaluate(() => [...document.querySelectorAll("*")].filter((e) => e.children.length === 0 && e.textContent.trim() === "Chủ đầu tư").map((e) => {
    const b = e.getBoundingClientRect(); return { tag: e.tagName, cls: String(e.className).slice(0, 60), vis: b.width > 0 && b.height > 0, parent: e.parentElement?.tagName + "." + String(e.parentElement?.className).slice(0, 60) };
  }));
  log("phần tử 'Chủ đầu tư':", JSON.stringify(cands));
  const tab = page.getByText("Chủ đầu tư", { exact: true }).locator("visible=true").first();
  if (await tab.count()) { await tab.click({ timeout: 10000 }); await snap("tab-chu-dau-tu"); } else log("không thấy tab hiện");
  const inputs = await page.evaluate(() => [...document.querySelectorAll("input")].filter((x) => x.getBoundingClientRect().width > 0).map((x) => ({ type: x.type, ph: x.placeholder, id: x.id, name: x.name })));
  log("ô nhập hiện:", JSON.stringify(inputs));
  const buttons = await page.evaluate(() => [...document.querySelectorAll("button, a.btn, img[src*='search']")].filter((x) => x.getBoundingClientRect().width > 0).map((x) => (x.innerText || x.getAttribute("src") || "").trim().slice(0, 40)).filter(Boolean));
  log("nút hiện:", JSON.stringify(buttons.slice(0, 30)));
  // Bộ lọc: xem danh mục tỉnh / cơ quan chủ quản trang tải (service nào).
  const filt = page.getByText("Bộ lọc", { exact: true }).locator("visible=true").first();
  if (await filt.count()) { await filt.click({ timeout: 10000 }).catch((e) => log("bộ lọc lỗi:", e.message.split("\n")[0])); await snap("bo-loc");
    const t = await page.evaluate(() => document.body.innerText).catch(() => "");
    log("chữ quanh bộ lọc:", JSON.stringify(t.split("\n").map((s) => s.trim()).filter((s) => s && s.length < 60).slice(20, 70))); await page.keyboard.press("Escape").catch(() => {}); }
  for (const name of NAMES) {
    if (stop) break;
    await page.waitForTimeout(DELAY);
    const box = page.locator("input:visible").filter({ hasNot: page.locator("[type=checkbox],[type=radio]") }).first();
    if (!(await box.count())) { log("không thấy ô tìm"); break; }
    await box.fill(name);
    await box.press("Enter");
    await snap("tim " + name);
    if (stop) break;
    // Kết quả: tiêu đề + link (href) để biết trang chi tiết.
    const res = await page.evaluate(() => [...document.querySelectorAll("h2, h3, h4")].filter((e) => e.getBoundingClientRect().width > 0).slice(0, 6).map((e) => ({ tag: e.tagName, text: e.innerText.trim().slice(0, 80), href: e.closest("a")?.href || e.querySelector("a")?.href || "", cursor: getComputedStyle(e).cursor })));
    log("kết quả hiện:", JSON.stringify(res));
    const before = await page.evaluate(() => document.body.innerText).catch(() => "");
    const first = page.locator("h2:visible").filter({ hasNotText: "Tổ chức, cá nhân được phê duyệt" }).first();
    if (await first.count()) {
      const pop = ctx.waitForEvent("page", { timeout: 8000 }).catch(() => null);
      await first.click({ timeout: 10000 }).catch((e) => log("bấm lỗi:", e.message.split("\n")[0]));
      const np = await pop;
      if (np) {
        np.on("response", async (r) => { const u = r.url(); if (!/services/.test(u)) return; let b = ""; try { b = await r.text(); } catch {} log(`\n=== [tab mới] ${r.status()} ${r.request().method()} ${u}`); const p = r.request().postData(); if (p) log("POST:", mask(p).slice(0, 1500)); try { log("CẤU TRÚC:", JSON.stringify(shape(JSON.parse(b)), null, 1).slice(0, 6000)); } catch {} });
        await np.waitForLoadState("networkidle").catch(() => {}); await np.waitForTimeout(3000);
        log("tab mới:", np.url());
        const t = await np.evaluate(() => document.body.innerText).catch(() => "");
        // Chỉ dòng nhãn (chữ trước dấu hai chấm / dòng ngắn không số) để biết trường trang chi tiết có.
        log("nhãn trang chi tiết:", JSON.stringify(t.split("\n").map((s) => s.trim()).filter((s) => s && s.length < 50 && !/\d{4,}/.test(s)).slice(0, 80)));
        await np.close();
      } else {
        await snap("sau bấm " + name);
        const t = await page.evaluate(() => document.body.innerText).catch(() => "");
        const had = new Set(before.split("\n").map((s) => s.trim()));
        log("dòng MỚI sau bấm (nhãn; giá trị dài / có số ẩn):", JSON.stringify(t.split("\n").map((s) => s.trim()).filter((s) => s && !had.has(s)).map((s) => (s.length < 45 && !/\d{3,}/.test(s) ? s : `[${s.length} ký tự]`)).slice(0, 80)));
        log("url:", page.url());
        await page.keyboard.press("Escape").catch(() => {});
        await page.waitForTimeout(1500);
      }
    }
  }
} catch (e) {
  log("LỖI:", e.message.split("\n")[0]);
} finally {
  log(`xong; dừng: ${stop || "không"}`);
  await browser.close();
}

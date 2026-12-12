// Đo MỘT lần dạng dữ liệu thật của trang danh sách chủ đầu tư (muasamcong) trước khi bật lượt 765 mã (soát 12/12/2026, câu 5).
// Repo public, log ai cũng đọc: CHỈ in tên khoá, số đếm, kích thước trang, totalPages / totalElements / last, và số dòng theo từng giá trị
// idTypes / loại hình (mã loại hình). KHÔNG in tên, mã, địa chỉ hay nội dung nào của đơn vị / cá nhân. Tối đa 5 yêu cầu tìm; gặp CAPTCHA /
// 401 / 403 / 429 thì DỪNG ngay, không thử lại.
const path = require("path");
const { chromium } = require(path.join(process.cwd(), "bot/genbid-hsmt/node_modules/playwright-core"));
const URL = "https://muasamcong.mof.gov.vn/web/guest/approved-contractors-list";
const QUERIES = ["0100109106", "z000055565", "0105470482", "2601162707", "Nguyễn"]; // 4 mã đã dùng ở lượt thử trước + 1 từ khoá để có cả dòng cá nhân
const exe = ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) => require("fs").existsSync(p));
const keys = (o) => (o && typeof o === "object" ? Object.keys(o).sort() : []);
const tally = {};
let stop = "";
(async () => {
  const ctx = await chromium.launchPersistentContext(path.join(process.env.RUNNER_TEMP || "/tmp", "probe-profile"), {
    headless: false, ...(exe ? { executablePath: exe } : {}), viewport: { width: 1280, height: 900 }, args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  ctx.setDefaultTimeout(45000);
  const page = ctx.pages()[0] || (await ctx.newPage());
  page.on("response", (r) => {
    if ([401, 403, 429].includes(r.status()) && ["document", "xhr", "fetch"].includes(r.request().resourceType())) stop ||= `HTTP ${r.status()}`;
  });
  const types = []; // danh mục loại hình (get-business-type-list): chỉ mã -> tên loại hình (danh mục chung, không phải dữ liệu đơn vị)
  page.on("response", async (r) => { if (/get-business-type-list/.test(r.url())) { try { const b = await r.json(); if (Array.isArray(b)) types.push(...b.map((x) => ({ code: String(x.code), name: String(x.name) }))); } catch {} } });
  try {
    await page.goto(URL, { waitUntil: "domcontentloaded" });
    await page.getByText("Chủ đầu tư", { exact: true }).locator("visible=true").first().click({ timeout: 30000 });
    await page.waitForTimeout(1500);
    const challenged = () => page.evaluate(() => [...document.querySelectorAll('iframe[src*="recaptcha"][src*="bframe"]')].some((e) => e.getBoundingClientRect().height > 50) || /xác minh bạn không phải|not a robot|unusual traffic/i.test(document.body.innerText.slice(0, 5000))).catch(() => false);
    if (await challenged()) { console.log("DỪNG: CAPTCHA / xác minh"); await ctx.close(); return; }
    const box = page.locator('input[placeholder="Nhập từ khóa tìm kiếm"]:visible').first();
    let n = 0;
    for (const q of QUERIES) {
      if (stop) break;
      n++;
      const resp = page.waitForResponse((r) => /tenderer\/um\/lookup-orgInfo/.test(r.url()) && String(r.request().postData() || "").includes(q), { timeout: 45000 });
      await box.fill(q); await box.press("Enter");
      const body = await (await resp).json();
      const page_ = body?.ebidOrgInfos, rows = Array.isArray(page_?.content) ? page_.content : [];
      const meta = Object.fromEntries(Object.entries(page_ || {}).filter(([k, v]) => k !== "content" && (typeof v === "number" || typeof v === "boolean")));
      console.log(`#${n} khoá gốc phản hồi: ${JSON.stringify(keys(body))}`);
      console.log(`#${n} khoá ebidOrgInfos: ${JSON.stringify(keys(page_))}; số dòng content: ${rows.length}; số liệu trang: ${JSON.stringify(meta)}`);
      if (rows[0]) console.log(`#${n} khoá của một dòng: ${JSON.stringify(keys(rows[0]))}`);
      for (const r of rows) for (const f of ["idTypes", "businessType"]) { const v = String(r?.[f] ?? "(thiếu)"); tally[f + "=" + v] = (tally[f + "=" + v] || 0) + 1; }
      for (const r of rows) { const v = `idTypes=${String(r?.idTypes ?? "(thiếu)")} & businessType=${String(r?.businessType ?? "(thiếu)")}`; tally["cặp " + v] = (tally["cặp " + v] || 0) + 1; }
      if (await challenged()) { console.log("DỪNG: CAPTCHA / xác minh"); break; }
      await page.waitForTimeout(5000);
    }
    console.log(stop ? `DỪNG: ${stop}` : "không gặp 401 / 403 / 429 / CAPTCHA");
    console.log("đếm số dòng theo giá trị:"); for (const [k, v] of Object.entries(tally).sort()) console.log(`  ${k}: ${v}`);
    console.log("danh mục loại hình (mã → tên loại hình):"); for (const t of types.slice(0, 40)) console.log(`  ${t.code}: ${t.name}`);
  } catch (e) { console.log("LỖI (không in nội dung):", String(e.message).split("\n")[0].slice(0, 80)); }
  await ctx.close().catch(() => {});
})();

// HTML tab Gợi ý cấu hình của MỌI lượt configmatch thật, trang main ↔ trang nhánh (server thử web/test/serve.mjs, DB giả; kết quả
// đặt vào gói mẫu IB2600586587 bằng __gbPatch). node render-cmp.mjs <url main> <url nhánh> <runs.json> [pw module]
// runs.json: [{ key, size, r }] hoặc cm.json (mảng doc configmatch).
import fs from "node:fs";
const [ua, ub, file, pw = "/home/user/wt-pr4/web/test/node_modules/playwright-core/index.mjs"] = process.argv.slice(2);
const { chromium } = await import(pw);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const RICH = "IB2600586587";
const raw = JSON.parse(fs.readFileSync(file, "utf8"));
const runs = raw[0]?.data ? raw.flatMap((d) => (d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => ({ key: d.id, size: s.label || "", r: s.result })) : [{ key: d.id, size: "", r: d.data.result }])) : raw;
const render = async (url, r) => {
  const page = await browser.newPage();
  await page.route((u) => !/^http:\/\/127\.0\.0\.1:\d+\//.test(u.href), (route) => route.fulfill({ status: 200, body: "" }));
  await page.addInitScript((p) => { window.__gbPatch = p; }, { colls: { configmatch: { [RICH]: { at: "2026-12-08T00:00:00Z", result: r } } } });
  await page.goto(`${url}#goi/${RICH}`);
  await page.locator('#dtabs [data-dt="config"]').click();
  await page.waitForSelector("#dbody .cfgcard, #dbody .note");
  await page.waitForTimeout(150);
  const html = await page.locator("#dbody").innerHTML();
  await page.close();
  return html;
};
let same = 0; const diff = [];
for (const x of runs) {
  const a = await render(ua, x.r), b = await render(ub, x.r);
  if (a === b) same++; else diff.push(`${x.key}${x.size ? `#${x.size}` : ""}`);
}
console.log(`lượt ${runs.length}, cấu hình ${runs.reduce((n, x) => n + (x.r.configs?.length || 0), 0)}; HTML tab giống ${same}, khác ${diff.length}${diff.length ? `: ${diff.join(", ")}` : ""}`);
await browser.close();

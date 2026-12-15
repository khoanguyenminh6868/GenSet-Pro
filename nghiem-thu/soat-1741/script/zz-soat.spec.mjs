// Phép đo ĐỘC LẬP của phiên soát (không dùng khong-cat-chu.mjs của tác giả). Dữ liệu: mọi NCC của suppliers/cn + bản chuẩn thật
// (docs của spec-standard.mjs: số hãng, tờ hãng). Mỗi ô chọn: lần lượt chọn từng lựa chọn, đo chữ bằng canvas với phông tính được của ô
// + lề + 24 px mũi tên, so với clientWidth của ô; ô nhập: chữ đang có; mọi phần tử có chữ: scrollWidth ≤ clientWidth, không ellipsis,
// hộp chữ (Range) nằm trong hộp cha có overflow ẩn; trang không cuộn ngang; mọi phần tử nằm trong khung nhìn; đếm số dòng của hàng lọc.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CN = path.join(HERE, "..", "..", "suppliers", "cn");
const SCRATCH = process.env.SCRATCH;
const STD = JSON.parse(fs.readFileSync(path.join(SCRATCH, "specstd-engine.json"), "utf8"));
let realSeed = null;
const seedOf = () => {
  if (realSeed) return realSeed;
  const seed = JSON.parse(fs.readFileSync(path.join(HERE, "fixtures", "seed.json"), "utf8"));
  seed.colls.supplier = Object.fromEntries(fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => { const d = JSON.parse(fs.readFileSync(path.join(CN, f), "utf8")); return [d.id, d]; }));
  return (realSeed = JSON.stringify(seed));
};
test.use({ patch: { specstd: { engine: STD } } });

async function audit(page, rootSel, allOptions) {
  return page.evaluate(async ({ rootSel, allOptions }) => {
    const root = document.querySelector(rootSel), out = [];
    const vw = document.documentElement.clientWidth;
    const de = document.documentElement;
    if (de.scrollWidth > vw + 1) out.push(`trang cuộn ngang ${de.scrollWidth}>${vw}`);
    const cv = document.createElement("canvas").getContext("2d");
    const wOf = (el, t) => { const cs = getComputedStyle(el); cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return cv.measureText(t).width + (parseFloat(cs.letterSpacing) || 0) * t.length; };
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; };
    const all = [...root.querySelectorAll("*")].filter(vis);
    for (const el of all) {
      const cs = getComputedStyle(el), r = el.getBoundingClientRect(), id = el.id || el.getAttribute("aria-label") || el.className || el.tagName;
      if (r.right > vw + 1 || r.left < -1) out.push(`ngoài khung nhìn: ${id} ${Math.round(r.left)}..${Math.round(r.right)} / ${vw}`);
      if (el.tagName === "SELECT") {
        const padL = parseFloat(cs.paddingLeft), padR = parseFloat(cs.paddingRight);
        const opts = allOptions ? [...el.options] : [el.selectedOptions[0]];
        const keep = el.value;
        for (const o of opts) {
          if (!o) continue;
          if (allOptions && el.value !== o.value) { el.value = o.value; el.dispatchEvent(new Event("change", { bubbles: true })); await new Promise((f) => setTimeout(f, 0)); }
          const s = document.getElementById(el.id) || el;
          const pr = s.cloneNode(false); pr.removeAttribute("id"); pr.tabIndex = -1;
          pr.style.cssText += ";position:absolute;left:-9999px;top:0;visibility:hidden;width:auto!important;min-width:0!important;max-width:none!important;flex:none!important;grid-column:auto!important";
          pr.appendChild(new Option(o.text, "x")); s.parentElement.appendChild(pr);
          const need = pr.getBoundingClientRect().width; pr.remove();
          if (need > s.getBoundingClientRect().width + 0.5) out.push(`SELECT cắt: ${s.id} "${o.text}" cần ${Math.ceil(need)} có ${Math.floor(s.getBoundingClientRect().width)}`);
          const sr = s.getBoundingClientRect(); if (sr.right > vw + 1) out.push(`SELECT ngoài khung: ${s.id}`);
        }
        if (allOptions && el.value !== keep) { el.value = keep; el.dispatchEvent(new Event("change", { bubbles: true })); }
        continue;
      }
      if (el.tagName === "INPUT") {
        const t = el.value || el.placeholder || "";
        const inner = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        if (t && el.type !== "checkbox" && wOf(el, t) > inner + 1) out.push(`INPUT cắt: ${id} "${t}" cần ${Math.ceil(wOf(el, t))} có ${Math.floor(inner)}`);
        continue;
      }
      // Phần tử có chữ trực tiếp: chữ không tràn khỏi hộp của chính nó, hộp chữ (Range) nằm trong mọi tổ tiên overflow ẩn.
      const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
      if (own.length) {
        if (el.scrollWidth > el.clientWidth + 1 && cs.display !== "inline") out.push(`chữ tràn: ${id} "${el.textContent.trim().slice(0, 50)}" ${el.scrollWidth}>${el.clientWidth}`);
        const rg = document.createRange(); rg.selectNodeContents(el);
        for (const rr of rg.getClientRects()) {
          for (let p = el; p && p !== root.parentElement; p = p.parentElement) {
            const pc = getComputedStyle(p);
            if (["hidden", "clip"].includes(pc.overflowX) || p === root) {
              const pr = p.getBoundingClientRect();
              if (rr.right > pr.right + 1 || rr.left < pr.left - 1) out.push(`hộp chữ ra ngoài khung overflow: ${id} "${el.textContent.trim().slice(0, 40)}" khung=${p.id || p.className}`);
              break;
            }
          }
        }
      }
    }
    // Hai ô con trực tiếp của một hàng không đè nhau.
    for (const g of [root, ...root.querySelectorAll(".gsfilt,.gspow,.gsinfo")]) {
      const kids = [...g.children].filter(vis).map((k) => [k, k.getBoundingClientRect()]);
      for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        const a = kids[i][1], b = kids[j][1];
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(`đè nhau: ${kids[i][0].id || kids[i][0].className} / ${kids[j][0].id || kids[j][0].className}`);
      }
    }
    // Số dòng của hàng lọc (giá trị top khác nhau của các ô con trực tiếp của .gsfilt).
    const gf = root.querySelector(".gsfilt");
    const tops = gf ? [...new Set([...gf.children].filter(vis).map((k) => Math.round(k.getBoundingClientRect().top / 4)))].length : 0;
    return { out, lines: tops, rootW: root.clientWidth, h: Math.round(root.getBoundingClientRect().height) };
  }, { rootSel, allOptions });
}

for (const w of [360, 390, 768, 1024, 1280, 1366, 1920]) for (const theme of ["light", "dark"]) {
  test(`soát ${w}px ${theme}`, async ({ page }, info) => {
    test.setTimeout(600000);
    await page.route("**/__test/seed.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: seedOf() }));
    await page.setViewportSize({ width: w, height: w < 700 ? 800 : 1000 });
    await page.goto("/#dong-co");
    await expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 180000 });
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    await openFilter(page);
    await expect(page.locator("#catPowBox")).toBeVisible();
    // đợi bản chuẩn + số hãng về: số "chưa có số (N)" ổn định
    await expect.poll(async () => (await page.locator("#catPowUnit option[value=none]").textContent()), { timeout: 120000 }).toMatch(/\((4[0-9]{3})\)/);
    const res = { w, theme, steps: {} };
    // 1) mặc định + mọi lựa chọn
    let r = await audit(page, "#catFilt", true); res.steps.allOptions = r;
    await page.screenshot({ path: path.join(SCRATCH, "shots", `mac-dinh-${w}-${theme}.png`), fullPage: false });
    // 2) lựa chọn dài nhất mỗi ô + số dài + câu "chưa có số"
    const longest = await page.evaluate(() => { const c = document.createElement("canvas").getContext("2d"), out = {}; for (const s of document.querySelectorAll("#catFilt select")) { const cs = getComputedStyle(s); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; let b = null; for (const o of s.options) if (!b || c.measureText(o.text).width > c.measureText(b.text).width) b = o; if (b && s.id) out[s.id] = b.value; } return out; });
    for (const [id, v] of Object.entries(longest)) if (!["catPowUnit", "catComprNone"].includes(id)) await page.selectOption("#" + id, v);
    await page.selectOption("#catPowUnit", "HP");
    for (const [id, v] of [["catQ", "Chongqing Camel Power Machinery Co., Ltd"], ["catPower", "2500"], ["catComprFrom", "17.25"], ["catComprTo", "18.5"], ["catPowFrom", "1500.5"], ["catPowTo", "20000"]]) await page.fill("#" + id, v);
    r = await audit(page, "#catFilt", false); res.steps.longest = r;
    await page.screenshot({ path: path.join(SCRATCH, "shots", `dai-nhat-${w}-${theme}.png`), fullPage: false });
    // 3) câu "N động cơ khớp... chưa có số"
    await page.reload(); await expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 180000 });
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    await openFilter(page);
    await page.fill("#catPowFrom", "1");
    await expect(page.locator("#catPowMiss")).toBeVisible({ timeout: 120000 });
    r = await audit(page, "#catFilt", false); res.steps.miss = r;
    await page.screenshot({ path: path.join(SCRATCH, "shots", `chua-co-so-${w}-${theme}.png`), fullPage: false });
    fs.writeFileSync(path.join(SCRATCH, "res", `${w}-${theme}.json`), JSON.stringify(res, null, 1));
    const bad = Object.entries(res.steps).flatMap(([k, v]) => v.out.map((x) => `${k}: ${x}`));
    expect(bad, JSON.stringify({ lines: Object.fromEntries(Object.entries(res.steps).map(([k, v]) => [k, v.lines])) })).toEqual([]);
  });
}

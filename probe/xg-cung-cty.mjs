// Nhánh thử (trinh-cao-vong-link, việc thêm 13/12/2026): jsxggx.com và starlightgenset.com có cùng một công ty không?
// Đọc trang chủ / giới thiệu / liên hệ của hai site bằng get() của bộ cào, in: địa chỉ cuối (chuyển hướng), dòng có tên
// pháp nhân / địa chỉ / điện thoại / email, và mọi link trỏ sang site kia. Không PR, không merge.
import path from "node:path";
const mod = await import(path.join(process.cwd(), "suppliers", "crawl-specs.mjs"));
const SITES = { "jsxggx.com": ["https://www.jsxggx.com/", "https://www.jsxggx.com/about/", "https://www.jsxggx.com/contact/", "https://www.jsxggx.com/lxwm/"],
  "starlightgenset.com": ["https://www.starlightgenset.com/", "https://www.starlightgenset.com/aboutus/", "https://www.starlightgenset.com/contactus/", "https://www.starlightgenset.com/contact/"] };
const KEY = /co\.,?\s*ltd|公司|集团|group|address|add[:：]|地址|tel|phone|电话|手机|fax|传真|e-?mail|邮箱|@|taixing|guxi|泰兴|古溪|icp|1974|21888|218\.88/i;
const other = { "jsxggx.com": /starlightgenset|starlight/i, "starlightgenset.com": /jsxggx|xingguang|星光/i };
for (const [site, urls] of Object.entries(SITES)) {
  for (const u of urls) {
    try {
      const r = await mod.get(u);
      const text = mod.htmlToText(r.html);
      console.log(`== ${u} → ${r.url} (${r.html.length} byte)`);
      const lines = [...new Set(text.split("\n").filter((l) => KEY.test(l) && l.length < 300))].slice(0, 40);
      for (const l of lines) console.log("   | " + l);
      const hrefs = [...r.html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]).filter((h) => /^https?:/i.test(h) && other[site].test(h));
      console.log("   link sang site kia:", [...new Set(hrefs)].join(" ") || "(không)");
      // Chữ "starlight" / "jsxggx" trong mã trang (ngoài href): ảnh, script, chân trang.
      const raw = [...new Set((r.html.match(site === "jsxggx.com" ? /[^"'\s<>]*starlightgenset[^"'\s<>]*/gi : /[^"'\s<>]*jsxggx[^"'\s<>]*/gi) || []))].slice(0, 10);
      console.log("   nhắc tên site kia trong mã:", raw.join(" ") || "(không)");
    } catch (e) { console.log(`== ${u}: LỖI ${e.message}`); }
    await new Promise((ok) => setTimeout(ok, 3000));
  }
}

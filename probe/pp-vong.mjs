// Nhánh thử trinh-cao-vong-link: đọc vài trang máy powerpack bằng get() của bộ cào, in số bảng tablesOf + 15 dòng đầu.
// Không PR, không merge.
import path from "node:path";
const mod = await import(path.join(process.cwd(), "suppliers", "crawl-specs.mjs"));
const P = "https://www.powerpackgenerator.com";
for (const u of [`${P}/baudouin-diesel-generator-pg20-b.html`, `${P}/baudouin-diesel-generator-pg1000-b.html`, `${P}/products/diesel-generators.html`]) {
  try {
    const r = await mod.get(u);
    const text = mod.htmlToText(r.html), t = mod.tablesOf(text);
    console.log(`== ${u} → ${r.url}: ${r.html.length} byte, ${text.split("\n").length} dòng, ${t.length} bảng, ${t.reduce((a, x) => a + x.rows.length, 0)} dòng bảng`);
    console.log("   links:", mod.linksOf(r.html, r.url, "powerpackgenerator.com").slice(0, 40).join(" "));
    console.log(text.split("\n").slice(0, 15).map((l) => "   | " + l).join("\n"));
  } catch (e) { console.log(`== ${u}: LỖI ${e.message}`); }
  await new Promise((ok) => setTimeout(ok, 2000));
}

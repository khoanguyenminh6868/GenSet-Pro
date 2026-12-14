// Tự viết: đối chiếu từng ô của 25 tờ mới keypower (n1810–1834) với chữ TRANG sản phẩm cùng URL (sources/keypower/<n>.md trang), và tên trang / động cơ / công suất.
import fs from "node:fs";
import path from "node:path";
const root = process.argv[2];
const src = path.join(root, "suppliers/sources/keypower");
const kp = JSON.parse(fs.readFileSync(path.join(root, "suppliers/cn/keypower.json"), "utf8"));
const files = fs.readdirSync(src).filter((f) => /^\d+\.md$/.test(f));
const text = {}; for (const f of files) text[+f.replace(".md", "")] = fs.readFileSync(path.join(src, f), "utf8");
const compact = (s) => s.toUpperCase().replace(/[\s®™]+/g, "");
const out = [];
for (let n = 1810; n <= 1834; n++) {
  const t = kp.specTables.find((x) => x.n === n); if (!t) { out.push([n, "KHÔNG CÓ BẢNG"].join("\t")); continue; }
  const md = text[n]; const from = (md.match(/^From: (\S+)/m) || [])[1];
  const pm = from && from.match(/_p(\d+)\.html/); const page = pm && pm[1];
  // chữ trang: mọi nguồn không-tờ có cùng URL From
  const pageTexts = files.map((f) => +f.replace(".md", "")).filter((k) => (k < 1810 || k > 1834) && from && text[k].startsWith("URL: " + from));
  const pt = pageTexts.map((k) => text[k]).join("\n"); const ptc = compact(pt);
  const ptAll = pt;
  let ok = 0, miss = [], total = 0;
  for (const r of t.rows) {
    const cells = r.split("|").map((x) => x.trim()).filter(Boolean);
    if (cells.length < 2) continue;
    const vals = cells.slice(1).filter((c) => !/^(kW\/kVA|r\.p\.m\.|V|Hz|Cosφ|L\/H|kW|Ah|VDC|mm|%|kg|m3\/h|mbar|\(kW \/rpm\))$/i.test(c));
    for (const v of vals) {
      // chia số kiểu 48/60, 52/65 thành từng số
      const parts = /^[\d.\/ ~]+$/.test(v) ? v.split(/[\/~ ]+/).filter(Boolean) : [v];
      for (const p of parts) { total++; const pc = compact(p); if (pc && ptc.includes(pc)) ok++; else miss.push(`${cells[0]}=${p}`); }
    }
  }
  const title = t.title.replace("Datasheet: ", "");
  const eng = (t.rows.find((r) => /Engine model/i.test(r)) || "").split("|").pop().trim();
  out.push([n, title, "p" + page, eng, "trang-có-tên:" + (ptc.includes(compact(title)) ? "có" : "KHÔNG"), "trang-có-động-cơ:" + (ptc.includes(compact(eng)) ? "có" : "KHÔNG"), `ô ${ok}/${total} có trong chữ trang`, "pageSrc=" + pageTexts.join("+"), "chưa đối chiếu: " + miss.join("; ")].join("\t"));
}
console.log(out.join("\n"));

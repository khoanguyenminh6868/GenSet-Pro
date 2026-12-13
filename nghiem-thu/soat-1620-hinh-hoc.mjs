import fs from "node:fs";
const [dir, id, re] = process.argv.slice(2);
const cn = JSON.parse(fs.readFileSync(`${dir}/suppliers/cn/${id}.json`, "utf8")); const bad = [], tot = { n: 0 };
for (const s of cn.sources) { if (!s.file) continue; const t = fs.readFileSync(`${dir}/suppliers/${s.file}`, "utf8"); const L = t.split("\n").map((l) => l.trim());
  const g = (rx) => { const l = L.find((x) => rx.test(x)); if (!l) return null; const c = l.replace(/^\|\s*/, "").split(/\s*\|\s*/); return c; };
  let bore, stroke, cyl, disp;
  const bs = g(/^\| Bore\/Stroke \|/), bs2 = g(/^\| Bore x Stroke/) ;
  const bsl = L.find((x) => /Bore\/Stroke|Bore x Stroke|^\| x \| mm\)/.test(x));
  const m = (t.match(/(\d{2,3})\s*[×xX]\s*(\d{2,3})\b/) || []); // đầu tiên dạng 116 × 148 hoặc 102X120 ở dòng bore
  const bl = L.find((x) => /^\| Bore\/Stroke \|.*\d+[Xx×]\d+/.test(x) || /^\| x \| mm\) \| \d+ [×x] \d+/.test(x));
  if (bl) { const mm = bl.match(/(\d{2,3})\s*[×xX]\s*(\d{2,3})/); if (mm) { bore = +mm[1]; stroke = +mm[2]; } }
  const b1 = L.find((x) => /^\| Bore\(mm\) \|/.test(x)), s1 = L.find((x) => /^\| Stoke\(mm\) \||^\| Stroke\(mm\) \|/.test(x)); if (b1 && s1) { bore = +b1.split("|")[2]; stroke = +s1.split("|")[2]; }
  const cl = L.find((x) => /^\| (Cylinder quantity|Number of cylinders) \|/.test(x)); if (cl) cyl = +cl.split("|")[2];
  const dl = L.find((x) => /^\| (Displacement|Total displacement\(L\)) \|/.test(x)); if (dl) { const mm = dl.split("|").slice(2).join(" ").match(/(\d+(?:\.\d+)?)\s*L?/); if (mm) disp = +mm[1]; }
  if (!(bore && stroke && cyl && disp)) continue; tot.n++; const geo = Math.PI / 4 * bore * bore * stroke * cyl / 1e6; const dev = Math.abs(disp - geo) / geo;
  if (dev > 0.05) bad.push([s.n, bore, stroke, cyl, disp, geo.toFixed(2), (dev * 100).toFixed(0) + "%"].join(" "));
}
console.log(id, "tờ có đủ nòng / hành trình / xi lanh / dung tích:", tot.n, "lệch hình học > 5%:", bad.length); console.log(bad.slice(0, 40).join("\n"));

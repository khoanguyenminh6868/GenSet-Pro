// Quét MỌI bản ghi (MỌI NCC) của cây: ô bore mà regex cũ không khớp, regex mới khớp (có "mm" giữa số và dấu nhân); kiểm hình học.
import { loadSide, records } from "./spec-diff.mjs";
const dir = process.argv[2]; const side = loadSide(dir);
const OLD = /(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)/, NEW = /(\d+(?:\.\d+)?)\s*(?:mm)?\s*[×xX*]\s*(\d+(?:\.\d+)?)/i;
const fig = (sp) => { const m = sp && String(sp.value).replace(",", ".").match(/\d+(?:\.\d+)?/); return m ? +m[0] : null; };
let tot = 0, both = 0, onlyNew = 0, onlyNewDisp = 0; const rows = [["NCC", "n", "bảng", "model", "bore", "cyl", "disp", "L tính", "lệch %", "kết quả"]];
for (const [k, o] of records(side)) {
  const specs = [...(o.specs || []), ...(o.encSpecs || [])];
  const b = specs.filter((s) => s.key === "bore"); if (!b.length) continue;
  for (const bore of b) {
    tot++; const mo = String(bore.value).match(OLD), mn = String(bore.value).match(NEW);
    if (mo) { both++; continue; }
    if (!mn) continue; onlyNew++;
    const cyl = specs.find((s) => s.key === "cyl"), disp = specs.find((s) => s.key === "disp");
    let res = "không đủ cyl/disp", L = "", dev = "";
    if (cyl && disp && /l/i.test(String(disp.value)) && !/cc|ml/i.test(String(disp.value))) {
      onlyNewDisp++; const Lv = fig(cyl) * Math.PI / 4 * (+mn[1]) ** 2 * (+mn[2]) / 1e6, d = fig(disp); L = Lv.toFixed(2); dev = ((Lv / d - 1) * 100).toFixed(1); res = Math.abs(Lv / d - 1) > 0.05 ? "LỆCH > 5 % (sẽ bị bỏ)" : "đạt";
    }
    rows.push([o.supplierId, o.n, o.table, o.model, bore.value, cyl && cyl.value, disp && disp.value, L, dev, res].join("\t"));
  }
}
console.log(JSON.stringify({ bore: tot, regexCuKhop: both, chiRegexMoiKhop: onlyNew, trongDoCoDuCylDisp: onlyNewDisp }));
console.log(rows.slice(1).reduce((a, r) => { const k = r.split("\t")[0] + " | " + r.split("\t")[9]; a[k] = (a[k] || 0) + 1; return a; }, {}));
import fs from "node:fs"; fs.writeFileSync(process.argv[3], rows.map((r) => (Array.isArray(r) ? r.join("\t") : r)).join("\n") + "\n");

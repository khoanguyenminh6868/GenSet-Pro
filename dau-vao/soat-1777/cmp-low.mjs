// So kết quả lowest.mjs hai cây: gói × hãng có bộ chọn đổi; dòng thiết bị; dòng khác nhau ngoài thiết bị.
import fs from "node:fs";
const [A, B, TSV] = process.argv.slice(2);
const a = JSON.parse(fs.readFileSync(A)), b = JSON.parse(fs.readFileSync(B));
const strip = (s) => s.replace(/ DEVICE:.*$/, "");
let packs = 0, pairs = 0, changed = [], devPick = 0, rowsA = 0, rowsB = 0, devRows = 0, otherRowDiff = [], errs = 0, missing = 0, pickLost = [];
const lines = ["goi\thang\tmain\tnhanh\tloai"];
for (const k of Object.keys(a.packs)) {
  const pa = a.packs[k], pb = b.packs[k];
  if (pa.error || pb?.error) { errs++; continue; }
  if (!pb) { missing++; continue; }
  packs++;
  for (const make of new Set([...Object.keys(pa), ...Object.keys(pb)])) {
    const x = pa[make], y = pb[make]; pairs++;
    if (!x || !y) { changed.push([k, make, x?.pick, y?.pick]); lines.push(`${k}\t${make}\t${x?.pick}\t${y?.pick}\tcó/không hãng`); continue; }
    rowsA += x.rows.length; rowsB += y.rows.length;
    devRows += y.rows.filter((r) => r.includes(" DEVICE:")).length;
    if (x.pick !== y.pick) {
      const dev = y.rows.find((r) => r.includes(" DEVICE:") && strip(r) === x.pick);
      const kind = dev ? "bộ cũ là thiết bị" : "KHÁC (không phải thiết bị)";
      changed.push([k, make, x.pick, y.pick, kind]); lines.push(`${k}\t${make}\t${x.pick}\t${y.pick}\t${kind}`);
      if (!y.pick) pickLost.push(k + "|" + make);
    }
    // dòng: so tập dòng đã bỏ nhãn DEVICE
    const sa = x.rows.map(strip).join("\n"), sb = y.rows.map(strip).join("\n");
    if (sa !== sb) otherRowDiff.push(k + "|" + make);
  }
}
console.log(JSON.stringify({ gói: packs, cặpGóiHãng: pairs, bộChọnĐổi: changed.length, dòngA: rowsA, dòngB: rowsB, dòngThiếtBị: devRows, góiLỗi: errs, vắng: missing, dòngKhácNgoàiNhãn: otherRowDiff.length, mấtBộChọn: pickLost.length }));
const by = {}; for (const c of changed) by[c[4]] = (by[c[4]] || 0) + 1; console.log(by);
console.log(changed.slice(0, 40).map((c) => c.join(" | ")).join("\n"));
if (TSV) fs.writeFileSync(TSV, lines.join("\n") + "\n");
// thiết bị nào là bộ chọn ở cây A
const devA = {}; for (const k of Object.keys(a.packs)) { const pa = a.packs[k]; if (pa.error) continue; for (const [m, v] of Object.entries(pa)) { const d = (b.packs[k]?.[m]?.rows || []).find((r) => r.includes(" DEVICE:") && strip(r) === v.pick); if (d) devA[d.replace(/ \d+\/\d+ step\S*/, "")] = (devA[d.replace(/ \d+\/\d+ step\S*/, "")] || 0) + 1; } }
console.log("thiết bị từng là bộ chọn ở A:", devA);

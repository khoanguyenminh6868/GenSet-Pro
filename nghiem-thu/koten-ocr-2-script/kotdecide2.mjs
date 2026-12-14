// node kotdecide.mjs <wt> <ocr/out/koten-power> <xref.json> <out.json> — catalogue series koten: mỗi tờ (sha), mỗi trang, đọc lượt A và B
// (kotrow), nhận ô khi HAI lượt cùng giá trị VÀ qua kiểm chéo:
//   công suất: kW = 0,8 × kVA (làm tròn), standby > prime, số trong mã = kVA prime hoặc standby;
//   động cơ: mã có ở NCC khác (C.keyOf); viết như NCC khác viết;
//   xi lanh / dung tích / điều tốc: bằng giá trị NHIỀU NCC khác nhất của cùng động cơ (dung tích ±0,06 L), ≥ 2 NCC.
// Còn lại (công suất động cơ, đầu phát KA-…, kích thước, khối lượng) không có kiểm chéo: không nạp.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { rowOf, vote } from "./kotrow.mjs";
const [, , wt, dir, xf, outF] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const X = JSON.parse(fs.readFileSync(xf, "utf8"));
const isPair = (kw, kva) => kw != null && kva != null && kva > kw && Math.abs(kva * 0.8 - kw) <= (Number.isInteger(kw) ? 0.5 : 0.05);
const top = (o) => {
  const e = Object.entries(o || {}).map(([v, ids]) => [v, ids.length]).sort((a, b) => b[1] - a[1]);
  return e.length && e[0][1] >= 2 && (e.length < 2 || e[0][1] > e[1][1]) ? e[0] : null;
};
const ROUND = [
  ["f25a06c3ec92", "KB18D5", [[15, 18], [16, 20]]], ["192c481d3780", "KY31D5", [[25, 31], [28, 34]]], ["192c481d3780", "KY75D5", [[60, 75], [66, 80]]],
  ["5150f70093dd", "KF15D5", [[12, 15], [13, 17]]], ["941a773cadde", "KB29D6", [[23, 29], [25, 32]]], ["941a773cadde", "KB38D6", [[30, 38], [33, 42]]],
  ["9b6252524452", "KC475D5", [[380, 475], [418, 520]]], ["9b6252524452", "KC345D5", [[275, 345], [300, 375]]], ["9c3c23cd4b58", "KS15D5", [[12, 15], [13, 17]]],
  ["a857ca039b08", "KP15D5", [[12, 15], [13, 17]]], ["a857ca039b08", "KP900D5", [[728, 900], [800, 1000]]], ["a857ca039b08", "KP1350D5", [[1100, 1350], [1200, 1500]]],
  ["b185a2cf19d7", "KS110D6", [[88, 110], [97, 120]]], ["deca465b0f1c", "KR44D6", [[35, 44], [39, 48]]], ["ef430a327a5f", "KP15D6", [[12, 15], [13, 17]]],
  ["ef430a327a5f", "KDP-357", [[285, 357], [315, 394]]], ["ef430a327a5f", "KDP-1350", [[1100, 1350], [1200, 1500]]],
];
const govN = (g) => (/electr|ecu|eup/i.test(g || "") ? "electronic" : /mech/i.test(g || "") ? "mechanical" : null);
const files = [];
for (const s of fs.readdirSync(dir)) {
  const m = JSON.parse(fs.readFileSync(path.join(dir, s, "meta.json"), "utf8"));
  const name = decodeURIComponent(m.url.split("/").pop());
  const hz = +((name.match(/(\d\d)HZ/i) || [])[1] || 0);
  const res = { sha12: s, url: m.url, name, hz, pages: m.pages, rows: [] };
  files.push(res);
  if (!/Series/i.test(name) || !hz) { res.kind = "khong-phai-catalogue"; continue; }
  res.kind = "catalogue";
  for (let p = 1; p <= m.pages; p++) {
    const read = (pass) => {
      const f = path.join(dir, s, `p${p}.${pass}.txt`);
      const map = new Map();
      if (!fs.existsSync(f)) return map;
      for (const line of fs.readFileSync(f, "utf8").split("\n")) {
        const r = rowOf(line, hz);
        if (!r) continue;
        // Một mã in nhiều dòng (KC250D5: NT855-GA rồi NTA855-G1): mỗi dòng một cấu hình, ghép giữa các lượt theo thứ tự.
        let i = 1;
        while (map.has(`${r.model}#${i}`)) i++;
        map.set(`${r.model}#${i}`, r);
      }
      return map;
    };
    const P = Object.fromEntries(["A", "B", "D"].map((x) => [x, read(x)]));
    const nOf = (m, model) => [...m.keys()].filter((k) => k.split("#")[0] === model).length;
    for (const key of new Set(Object.values(P).flatMap((m) => [...m.keys()]))) {
      const model = key.split("#")[0], occ = +key.split("#")[1];
      const got = Object.entries(P).map(([x, m]) => [x, m.get(key)]).filter(([, r]) => r);
      const row = { page: p, model, occ, raw: Object.fromEntries(got.map(([x, r]) => [x, r.raw])), keep: {}, why: {} };
      res.rows.push(row);
      if (got.length < 2) { row.why.row = `chỉ lượt ${got.map(([x]) => x).join("")} thấy dòng`; continue; }
      const counts = Object.entries(P).map(([x, m]) => nOf(m, model)).filter((n) => n > 0);
      if (new Set(counts).size > 1) { row.why.row = `số dòng mã ${model} khác nhau giữa các lượt (${counts.join("/")})`; continue; }
      const cells = got.map(([x, r]) => [x, r.cells]);
      const named = +model.match(/\d+/)[0];
      const okPow = (v) => { const [[pw, pv], [sw, sv]] = v; return isPair(pw, pv) && isPair(sw, sv) && sv > pv && [pv, sv].some((q) => Math.abs(q - named) <= 1); };
      const pw = vote(cells.map(([x, c]) => [x, c.prime && c.standby ? [c.prime, c.standby] : null]), okPow, (v) => JSON.stringify(v));
      // koten-ocr-2 mục 3 (Khoa 14/12/2026): dòng tờ tự làm tròn kW ≠ 0,8 × kVA, ≥ 2 lượt cùng số, đã soát ảnh → nhận như tờ in.
      // Ngoại lệ TƯỜNG MINH từng dòng (sha12 tệp + mã + 4 số), không nới luật chung; vẫn phải: standby > prime, số trong mã = kVA.
      const exc = ROUND.find((e) => e[0] === s && e[1] === model && occ === 1);
      if (!pw.ok && exc && /trượt kiểm chéo/.test(pw.why)) {
        const r2 = vote(cells.map(([x, c]) => [x, c.prime && c.standby ? [c.prime, c.standby] : null]), (v) => JSON.stringify(v) === JSON.stringify(exc[2]), (v) => JSON.stringify(v));
        const [[a, b], [c2, d]] = exc[2];
        if (r2.ok && d > b && c2 > a && [b, d].some((q) => Math.abs(q - named) <= 1)) { pw.ok = true; pw.v = r2.v; pw.by = r2.by; row.powerExc = true; }
      }
      if (!pw.ok) { row.why.power = pw.why; continue; }
      row.keep.prime = pw.v[0]; row.keep.standby = pw.v[1];
      const en = vote(cells.map(([x, c]) => [x, c.engine]), (v) => !!X[C.keyOf(v)], (v) => C.keyOf(v));
      if (!en.ok) { row.why.engine = en.why; continue; }
      const xe = X[C.keyOf(en.v)];
      row.keep.engine = xe.model; row.engKey = C.keyOf(en.v);
      for (const k of ["cyl", "disp", "gov"]) {
        const t = top(xe[k]);
        if (!t) { row.why[k] = `NCC khác không thống nhất / < 2 NCC: ${JSON.stringify(xe[k])}`.slice(0, 200); continue; }
        const okV = (v) => (k === "disp" ? Math.abs(+v - +t[0]) <= 0.06 : k === "gov" ? govN(v) === t[0] : String(v).replace(/^V/, "") === String(t[0]));
        const r = vote(cells.map(([x, c]) => [x, c[k]]), okV, (v) => (k === "gov" ? govN(v) : String(v)));
        if (!r.ok) { row.why[k] = r.why + ` (NCC khác: ${t[0]}, ${t[1]} NCC)`; continue; }
        row.keep[k] = r.v;
      }
    }
  }
}
fs.writeFileSync(outF, JSON.stringify(files, null, 1));
if (outF) for (const f of files) {
  const k = f.rows.filter((r) => r.keep.engine);
  console.log(`${f.name} [${f.kind}] dòng ${f.rows.length}, nhận ${k.length}, cyl ${k.filter((r) => r.keep.cyl).length}, disp ${k.filter((r) => r.keep.disp).length}, gov ${k.filter((r) => r.keep.gov).length}`);
}

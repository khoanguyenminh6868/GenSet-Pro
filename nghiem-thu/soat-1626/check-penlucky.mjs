// Kiểm ĐỘC LẬP penlucky catalog: đọc lại toàn bộ bảng từ chữ LAYOUT (vị trí cột thật của PDF, không dùng `-table`), rồi
// (1) đối chiếu 14 dòng PR nạp (model / standby / prime / động cơ / đầu phát / kích thước) với cột có nhãn của layout;
// (2) liệt kê mọi dòng đọc được an toàn mà PR không nạp và web (main) cũng chưa có = bỏ sót.
import fs from "node:fs";
const SC = "/tmp/claude-0/s/571872746876/scratchpad";
const lay = fs.readFileSync(`${SC}/wt-txt/pdf-dot-1b/text/penlucky/PENLUCKY-POWER-CATALOG.layout.txt`, "utf8").split(/\r?\n/);
const base = JSON.parse(fs.readFileSync(`${SC}/wt-base/suppliers/cn/penlucky.json`, "utf8"));
const pr = JSON.parse(fs.readFileSync(`${SC}/wt-pr/suppliers/cn/penlucky.json`, "utf8"));
const NUM = /^\d+(\.\d+)?$/, DIM = /^\d{3,5}\s*[*xX]\s*\d{3,5}\s*[*xX]\s*\d{3,5}$/, MODEL = /^PL[A-Z]*-?\d[\w./]*$/;
const rows = [];
let sect = "", freq = null;
lay.forEach((raw, i) => {
  if (/50HZ\/400V/.test(raw)) freq = 50; if (/60HZ\/440V/.test(raw)) freq = 60;
  const m = raw.match(/\b(PL[WCYR]) SERIES/); if (m) sect = m[1];
  const cells = raw.trim().split(/\s{2,}/);
  const k = cells.findIndex((c) => MODEL.test(c));
  if (k < 0) return;
  const c = cells.slice(k);
  rows.push({ line: i + 1, sect, freq, raw: raw.trim(), cells: c, label: cells.slice(0, k) });
});
const full = rows.filter((r) => r.cells.length === 7 && NUM.test(r.cells[1]) && NUM.test(r.cells[2]));
console.log("dòng layout có model:", rows.length, "| đủ 7 ô, 2 ô số:", full.length);
const webRows = (j) => (j.specTables || []).filter((t) => t.n < 1000 || t.n >= 5001).flatMap((t) => t.rows.map((r) => ({ n: t.n, cells: r.replace(/^\|/, "").split("|").map((x) => x.trim()) })));
const webBase = webRows(base).filter((r) => r.n < 5000), prNew = webRows(pr).filter((r) => r.n >= 5001);
const onWeb = (model) => webBase.some((r) => r.cells[0] === model || r.cells.includes(model));
// (1) 14 dòng PR
console.log("\n(1) dòng PR (n5001):", prNew.length);
let ok = 0, bad = 0;
for (const r of prNew) {
  const L = full.filter((x) => x.cells[0] === r.cells[0]);
  if (!L.length) { console.log("  KHÔNG có trong layout:", r.cells.join(" | ")); bad++; continue; }
  const hit = L.find((x) => x.cells.slice(0, 7).join("|") === r.cells.slice(0, 7).join("|"));
  if (!hit) { console.log("  LỆCH layout:", r.cells.join(" | "), "<>", L.map((x) => x.cells.join(" | ")).join(" ;; ")); bad++; } else ok++;
}
console.log("  khớp từng ô (model, standby, prime, engine, alt, dim, dim) với cột layout:", ok, "lệch:", bad);
// công suất của bản ghi PR
const data = JSON.parse(fs.readFileSync(`${SC}/chk/new.json`, "utf8"));
let pw = 0;
for (const o of data.added.filter((a) => a.sup === "penlucky")) {
  const hit = full.find((x) => x.cells[0] === o.genset);
  const s = +hit.cells[1], p = +hit.cells[2], eng = hit.cells[3], alt = hit.cells[4];
  const good = o.power.standby.kVA === s && o.power.prime.kVA === p && o.power.standby.kW == null && o.power.prime.kW == null && o.freq === hit.freq && (o.kind === "engine" ? o.model === eng && o.other === alt : o.model === alt && o.other === eng);
  if (!good) console.log("  BẢN GHI LỆCH:", o.key, JSON.stringify(o.power), o.freq, o.model, o.other, "layout:", hit.cells.join("|"), hit.freq);
  else pw++;
}
console.log("  bản ghi (28) khớp công suất kVA prime↔standby, tần số, vai động cơ↔đầu phát:", pw);
// (2) bỏ sót
console.log("\n(2) dòng đọc an toàn (đủ ô, đúng dạng) mà PR không nạp:");
const prModels = new Set(prNew.map((r) => r.cells[0]));
let miss = [], onweb = 0;
for (const r of full) {
  const c = r.cells; const fit = (() => { const v = +(c[0].match(/\d+(\.\d+)?/) || [0])[0]; const lo = Math.min(+c[1], +c[2]), hi = Math.max(+c[1], +c[2]); return v >= lo * 0.85 - 1 && v <= hi * 1.15 + 1; })();
  if (!DIM.test(c[5])) continue;
  if (prModels.has(c[0])) continue;
  if (onWeb(c[0])) { onweb++; continue; }
  miss.push({ line: r.line, sect: r.sect, freq: r.freq, label: r.label.join(" / "), cells: c.join(" | "), fit });
}
console.log("  đã có trên web (cùng model):", onweb, "| chưa có trên web mà không nạp:", miss.length);
for (const m of miss) console.log("   ", m.line, m.sect, m.freq, "label[", m.label, "] fit", m.fit, "|", m.cells);

// (3) dòng layout KHÔNG đủ 7 ô: liệt kê (chưa có trên web)
console.log("\n(3) dòng có model nhưng không đủ 7 ô / ô số, model chưa có trên web:");
let cnt = 0, cw = 0;
for (const r of rows) {
  if (full.includes(r)) continue;
  if (onWeb(r.cells[0])) { cw++; continue; }
  cnt++; console.log("   ", r.line, r.sect, r.freq, r.cells.length, "ô |", r.raw.replace(/\s{2,}/g, " | ").slice(0, 200));
}
console.log("  không đủ ô nhưng model đã có trên web:", cw, "| chưa có trên web:", cnt);

// (4) chặt hơn: dòng đủ ô, model có trên web nhưng MÃ động cơ / đầu phát khác dòng web (cấu hình khác, không nạp)
const nk = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]/g, "");
console.log("\n(4) model có trên web nhưng mã khác:");
let diff = 0, same = 0;
for (const r of full) {
  if (prModels.has(r.cells[0])) continue;
  const w = webBase.filter((x) => x.cells[0] === r.cells[0]);
  if (!w.length) continue;
  const ok = w.some((x) => [r.cells[3], r.cells[4]].every((c) => x.cells.some((y) => nk(y) === nk(c))));
  if (ok) same++; else { diff++; console.log("   ", r.line, r.sect, r.freq, r.cells.join(" | "), "<> web:", w.map((x) => x.cells.join("|")).join(" ;; ").slice(0, 200)); }
}
console.log("  trùng mã:", same, "| khác mã:", diff);

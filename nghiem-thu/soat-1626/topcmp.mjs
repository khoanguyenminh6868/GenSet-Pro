// So top 30 (và toàn bộ `all` ứng viên) TRƯỚC ↔ SAU cho mọi lượt; mỗi thay đổi gán lý do bằng mã riêng.
//   node topcmp.mjs <before.json> <after.json> <new.json (bản ghi mới của dump-new)> <out.tsv> [tên]
import fs from "node:fs";
import { loadSide } from "/tmp/claude-0/s/571872746876/scratchpad/wt-pr/suppliers/spec-diff.mjs";
const [, , fa, fb, fnew, outTsv] = process.argv;
const A = JSON.parse(fs.readFileSync(fa, "utf8")), B = JSON.parse(fs.readFileSync(fb, "utf8")), N = JSON.parse(fs.readFileSync(fnew, "utf8"));
const { C } = loadSide("/tmp/claude-0/s/571872746876/scratchpad/wt-pr");
const K = (s) => C.keyOf(String(s));
const NEW4 = new Set(["penlucky", "long-gen", "uleengen", "mecca-power"]);
// mã của bản ghi mới (cả chiều động cơ lẫn đầu phát): bản ghi engine → model = động cơ, other = đầu phát; alternator ngược lại
const newEng = new Set(), newAlt = new Set(), newPair = new Set(), newGenset = new Set();
for (const o of N.added) {
  const eng = o.kind === "engine" ? o.model : o.other, alt = o.kind === "engine" ? o.other : o.model;
  if (eng) newEng.add(K(eng)); if (alt) newAlt.add(K(alt)); newPair.add(`${o.sup}|${K(eng || "")}|${K(alt || "")}`);
  if (o.genset) newGenset.add(`${o.sup}|${K(o.genset)}`);
}
const parse = (rk) => { const p = rk.split("|"); return { sup: p[0], eng: p[1], alt: p[2], key: rk }; };
const why = (r, kind) => {
  const x = parse(r);
  const own = NEW4.has(x.sup);
  if (own && newPair.has(`${x.sup}|${x.eng}|${x.alt}`)) return "dòng của NCC đợt 2 (bản ghi mới)";
  if (own) return "dòng của NCC đợt 2 (bản ghi cũ)";
  const e = newEng.has(x.eng), a = newAlt.has(x.alt);
  if (e && a) return "động cơ + đầu phát có bản ghi mới";
  if (e) return "động cơ có bản ghi mới";
  if (a) return "đầu phát có bản ghi mới";
  return "";
};
const rows = [], sumReason = {}, perLuot = [];
let nLuot = 0, nChanged = 0, nOnlyBorder = 0, unexpl = 0, scoreChg = 0, allIn = 0, allOut = 0, droppedChg = 0, rowflagChg = 0;
for (const id of Object.keys(A)) {
  const a = A[id], b = B[id];
  if (!b) { rows.push([id, "THIẾU lượt ở bản sau"]); continue; }
  if (a.error || b.error) { rows.push([id, "lỗi", a.error || "", b.error || ""]); continue; }
  nLuot++;
  const sa = a.top, sb = b.top, setA = new Set(sa), setB = new Set(sb);
  const ins = sb.filter((x) => !setA.has(x)), outs = sa.filter((x) => !setB.has(x));
  const moved = sa.length === sb.length && !ins.length && sa.some((x, i) => sb[i] !== x);
  const ma = new Map(a.all), mb = new Map(b.all);
  const newAll = [...mb.keys()].filter((k) => !ma.has(k)), goneAll = [...ma.keys()].filter((k) => !mb.has(k));
  const scoreD = [...mb].filter(([k, v]) => ma.has(k) && ma.get(k) !== v).map(([k]) => k);
  allIn += newAll.length; allOut += goneAll.length; scoreChg += scoreD.length;
  if (a.dropped !== b.dropped) droppedChg++;
  if (JSON.stringify(a.rowflag) !== JSON.stringify(b.rowflag)) rowflagChg++;
  if (ins.length || outs.length || moved) {
    nChanged++;
    const rIn = ins.map((r) => [r, why(r) || "(chưa giải thích)"]);
    // dòng ra: có lý do riêng (mã có bản ghi mới / điểm đổi / không còn trong `all`) hoặc bị đẩy khỏi ranh giới bởi dòng vào
    const rOut = outs.map((r) => {
      const w = why(r);
      let reason = w;
      if (!reason) { if (goneAll.includes(r)) reason = "mất khỏi danh sách ứng viên"; else if (scoreD.includes(r)) reason = "điểm đổi"; else reason = ins.length ? "bị đẩy ra ranh giới top 30" : "(chưa giải thích)"; }
      return [r, reason];
    });
    for (const [r, w] of rIn) { sumReason["vào: " + w] = (sumReason["vào: " + w] || 0) + 1; if (w === "(chưa giải thích)") unexpl++; rows.push([id, "vào", w, r.slice(0, 150)]); }
    for (const [r, w] of rOut) { sumReason["ra: " + w] = (sumReason["ra: " + w] || 0) + 1; if (w === "(chưa giải thích)") unexpl++; rows.push([id, "ra", w, r.slice(0, 150)]); }
    if (moved) { sumReason["đổi chỗ (cùng tập)"] = (sumReason["đổi chỗ (cùng tập)"] || 0) + 1; rows.push([id, "đổi chỗ", "cùng tập 30, thứ tự đổi", ""]); }
    if (!ins.length && !outs.length && moved) nOnlyBorder++;
  }
  // `all` đổi ngoài top 30
  for (const r of newAll) { const w = why(r) || "(chưa giải thích)"; sumReason["all vào: " + w] = (sumReason["all vào: " + w] || 0) + 1; if (w === "(chưa giải thích)") rows.push([id, "all vào", w, r.slice(0, 150)]); }
  for (const r of goneAll) { const w = why(r) || "(chưa giải thích)"; sumReason["all ra: " + w] = (sumReason["all ra: " + w] || 0) + 1; rows.push([id, "all ra", w, r.slice(0, 150)]); }
  for (const r of scoreD) { const w = why(r) || "(chưa giải thích)"; sumReason["điểm đổi: " + w] = (sumReason["điểm đổi: " + w] || 0) + 1; rows.push([id, "điểm đổi", w, `${ma.get(r)} → ${mb.get(r)} ${r.slice(0, 140)}`]); }
}
console.log({ luotSoSanh: nLuot, luotTop30Doi: nChanged, chiDoiChoCungTap: nOnlyBorder, allVao: allIn, allRa: allOut, diemDoi: scoreChg, droppedKhac: droppedChg, rowflagKhac: rowflagChg, chuaGiaiThich: unexpl });
console.log(Object.entries(sumReason).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${v}\t${k}`).join("\n"));
fs.writeFileSync(outTsv, ["lượt\tloại\tlý do\tdòng", ...rows.map((r) => r.join("\t"))].join("\n"));

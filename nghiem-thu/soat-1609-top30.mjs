import fs from "node:fs";
import { loadSide } from "/tmp/claude-0/s/717593864926/scratchpad/wt-pr/suppliers/spec-diff.mjs";
const side = loadSide("/tmp/claude-0/s/717593864926/scratchpad/wt-pr"); const C = side.C; const ws = side.S.find((x) => x.id === "winco");
const engOf = new Map(), altOf = new Map();
for (const o of C.fromSupplier(ws)) { if (o.n < 1013) continue; const m = o.kind === "engine" ? engOf : o.kind === "alternator" ? altOf : null; if (!m) continue; const k = C.keyOf(o.model); (m.get(k) || m.set(k, new Set()).get(k)).add(o.genset); }
const a = JSON.parse(fs.readFileSync("gop-base.json", "utf8")), b = JSON.parse(fs.readFileSync("gop-pr.json", "utf8"));
const docs = JSON.parse(fs.readFileSync("bidhist.json", "utf8")).docs; const name = new Map(); for (const x of Object.values(docs)) if (x.d?.notifyNo) name.set(x.d.notifyNo, (x.d.bidName || "").slice(0, 60));
const short = (r) => r.split("|").slice(0, 3).join("|");
const why = (r, ax, ay, sx, sy, run) => {
  const p = r.split("|"), sup = p[0], ek = p[1], ak = p[2];
  const gs = (m, k) => [...(m.get(k) || [])].slice(0, 3).join(",");
  return { sup, ek, ak, ge: gs(engOf, ek), ga: gs(altOf, ak) };
};
const out = ["run\tloại\tNCC|động cơ|đầu phát\tđiểm_gốc\tđiểm_nhánh\tnguyên nhân"]; const sum = {};
const bump = (k) => (sum[k] = (sum[k] || 0) + 1);
for (const run of Object.keys(a)) {
  const x = a[run], y = b[run]; const ax = new Map(x.all), ay = new Map(y.all), sx = new Set(x.top), sy = new Set(y.top);
  const same = JSON.stringify(x.top) === JSON.stringify(y.top) && JSON.stringify(x.topScore) === JSON.stringify(y.topScore); if (same) continue;
  const id = run.replace(/#\d+$/, ""); const nm = "";
  const prim = { diem: 0, moi: 0, bi: 0 };
  for (const [r, s] of ay) { if (!ax.has(r)) prim.moi++; else if (ax.get(r) !== s) prim.diem++; } for (const r of ax.keys()) if (!ay.has(r)) prim.bi++;
  const ctx = `cùng lượt: ${prim.diem} dòng đổi điểm, ${prim.moi} dòng mới, ${prim.bi} dòng bị loại`;
  const row = (kind, r, sb, sn, cause) => { out.push([run, kind, short(r), sb ?? "", sn ?? "", cause].join("\t")); bump(kind + " | " + cause.split(":")[0]); };
  for (const r of x.top) if (!sy.has(r)) {
    const w = why(r); if (!ay.has(r)) row("RỜI top 30", r, ax.get(r), "", "BỊ LOẠI khỏi ứng viên: " + (w.ek.includes("NEF67") ? "NEF67TE2PV: tờ DR175F4 ghi dung tích 6.7 L / tỉ số nén 16.5:1 (xem mục 4)" : w.ek === "4LE2T" ? "4LE2T: tờ RP25I4 ghi dung tích 2.2 L < HSMT yêu cầu" : "?"));
    else if (ay.get(r) === ax.get(r)) row("RỜI top 30", r, ax.get(r), ay.get(r), "ĐẨY RA do chọn lại top 30: dòng vẫn là ứng viên cùng điểm; " + ctx);
    else row("RỜI top 30", r, ax.get(r), ay.get(r), "điểm đổi rồi rớt khỏi top 30; " + ctx); }
  for (const r of y.top) if (!sx.has(r)) {
    const w = why(r); const wk = w.ge || w.ga ? `khoá winco: ${w.ge ? "động cơ " + w.ek + " ← " + w.ge : ""}${w.ga ? " đầu phát " + w.ak + " ← " + w.ga : ""}` : "";
    if (w.sup === "winco") row("VÀO top 30", r, ax.get(r), ay.get(r), "DÒNG WINCO " + (ax.has(r) ? "(đã có ở gốc)" : "MỚI") + ": " + (w.ge || w.ga || w.ek));
    else if (!ax.has(r)) row("VÀO top 30", r, "", ay.get(r), "DÒNG MỚI ĐƯỢC GIỮ (gốc loại): " + (/TAD164[12]GE/.test(w.ek) ? "TAD1641GE/1642GE hết bị loại tỉ số nén (tờ Winco ghi 17.0:1, 3 NCC khác ghi 16.5:1)" : "?") );
    else if (ax.get(r) !== ay.get(r)) row("VÀO top 30", r, ax.get(r), ay.get(r), "ĐIỂM TĂNG +" + (ay.get(r) - ax.get(r)) + " rồi lên top 30: " + wk);
    else row("VÀO top 30", r, ax.get(r), ay.get(r), "LÊN top 30 do chọn lại: dòng cùng điểm đã là ứng viên; " + ctx); }
  for (const r of y.top) if (sx.has(r)) { const i = x.top.indexOf(r), j = y.top.indexOf(r); if (x.topScore[i] !== y.topScore[j]) { const w = why(r); row("ĐỔI ĐIỂM trong top 30", r, x.topScore[i], y.topScore[j], "ĐIỂM +" + (y.topScore[j] - x.topScore[i]) + ": " + (w.ge || w.ga ? `khoá winco: ${w.ge ? "động cơ " + w.ek + " ← " + w.ge : ""}${w.ga ? " đầu phát " + w.ak + " ← " + w.ga : ""}` : "KHÔNG LIÊN QUAN WINCO")); } }
}
fs.writeFileSync("soat-1609-top30.tsv", out.join("\n"));
console.log("dòng ghi:", out.length - 1); for (const [k, v] of Object.entries(sum).sort()) console.log(v, k);

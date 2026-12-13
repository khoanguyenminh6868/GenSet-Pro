import fs from "node:fs";
import { loadSide } from "./wt-base/suppliers/spec-diff.mjs";
const [tag, T, root, re] = process.argv.slice(2);
const side = loadSide(root); const C = side.C; const ws = side.S.find((x) => x.id === T);
const recs = C.fromSupplier(ws).filter((o) => new RegExp(re).test(o.title || ""));
const eK = new Set(), aK = new Set(), gK = new Set();
for (const o of recs) { (o.kind === "engine" ? eK : aK).add(C.keyOf(o.model)); if (o.other) (o.kind === "engine" ? aK : eK).add(C.keyOf(String(o.other).replace(/^(Stamford|Leroy[- ]?Somer|Marathon|Mecc[- ]?Alte)\s+/i, ""))); }
const a = JSON.parse(fs.readFileSync("out/gop-base.json", "utf8")), b = JSON.parse(fs.readFileSync(`out/gop-${tag}.json`, "utf8"));
const sup = (r) => r.split("|")[0], ek = (r) => r.split("|")[1], ak = (r) => r.split("|")[2];
const hasKey = (r) => eK.has(ek(r)) || aK.has(ak(r));
const sum = {}; const bump = (k) => (sum[k] = (sum[k] || 0) + 1); const rows = []; const unexpl = [];
const note = (run, kind, r, sb, sn, why) => { bump(kind + " | " + why.split(":")[0]); rows.push([run, kind, r.split("|").slice(0, 3).join("|"), sb ?? "", sn ?? "", why].join("\t")); if (/CHƯA GIẢI THÍCH/.test(why)) unexpl.push(rows[rows.length - 1]); };
let runsNoPrimary = 0;
for (const run of Object.keys(a)) {
  const x = a[run], y = b[run]; const ax = new Map(x.all), ay = new Map(y.all), sx = new Set(x.top), sy = new Set(y.top);
  if (JSON.stringify(x.top) === JSON.stringify(y.top) && JSON.stringify(x.topScore) === JSON.stringify(y.topScore)) continue;
  const prim = { diem: 0, moi: 0, bi: 0 }; for (const [r, s] of ay) { if (!ax.has(r)) prim.moi++; else if (ax.get(r) !== s) prim.diem++; } for (const r of ax.keys()) if (!ay.has(r)) prim.bi++;
  if (!prim.diem && !prim.moi && !prim.bi) runsNoPrimary++;
  const ctx = `cùng lượt: ${prim.diem} đổi điểm, ${prim.moi} mới, ${prim.bi} bị loại`;
  for (const r of x.top) if (!sy.has(r)) {
    if (!ay.has(r)) note(run, "RỜI", r, ax.get(r), "", sup(r) === T ? "dòng " + T + " không còn là ứng viên (đổi dòng nguồn)" : "BỊ LOẠI khỏi ứng viên (NCC khác): xem why");
    else if (ay.get(r) !== ax.get(r)) note(run, "RỜI", r, ax.get(r), ay.get(r), hasKey(r) || sup(r) === T ? "điểm đổi rồi rớt top: khoá có tờ " + T : "CHƯA GIẢI THÍCH: điểm đổi, khoá không có tờ");
    else note(run, "RỜI", r, ax.get(r), ay.get(r), "đẩy ra khi chọn lại top 30 (dòng cùng điểm): " + ctx);
  }
  for (const r of y.top) if (!sx.has(r)) {
    if (!ax.has(r)) note(run, "VÀO", r, "", ay.get(r), sup(r) === T ? "dòng " + T + " mới" + (hasKey(r) ? " (khoá có tờ)" : "") : "NCC KHÁC được giữ lại/mới (gốc loại): xem why");
    else if (ax.get(r) !== ay.get(r)) note(run, "VÀO", r, ax.get(r), ay.get(r), hasKey(r) || sup(r) === T ? "điểm tăng/giảm rồi vào top: khoá có tờ " + T : "CHƯA GIẢI THÍCH: điểm đổi, khoá không có tờ");
    else note(run, "VÀO", r, ax.get(r), ay.get(r), "lên top khi chọn lại (dòng cùng điểm): " + ctx);
  }
  for (const r of y.top) if (sx.has(r)) { const i = x.top.indexOf(r), j = y.top.indexOf(r); if (x.topScore[i] !== y.topScore[j]) note(run, "ĐỔI ĐIỂM trong top", r, x.topScore[i], y.topScore[j], hasKey(r) || sup(r) === T ? "khoá có tờ " + T : "CHƯA GIẢI THÍCH: không liên quan " + T); }
}
// đổi điểm trong all của dòng NCC khác mà khoá không có tờ
let so = 0, soU = 0; const soList = [];
for (const run of Object.keys(a)) { const ax = new Map(a[run].all), ay = new Map(b[run].all); for (const [r, s] of ay) if (ax.has(r) && ax.get(r) !== s && sup(r) !== T) { so++; if (!hasKey(r)) { soU++; soList.push([run, r.split("|").slice(0, 3).join("|"), ax.get(r), s].join("\t")); } } }
fs.writeFileSync(`out/top30b-${tag}.tsv`, "run\tloại\tNCC|động cơ|đầu phát\tđiểm_gốc\tđiểm_PR\tnguyên nhân\n" + rows.join("\n")); fs.writeFileSync(`out/top30b-${tag}-diem-la.tsv`, soList.join("\n"));
console.log(`khoá động cơ của tờ: ${eK.size}, đầu phát: ${aK.size}; lượt top đổi mà all không đổi: ${runsNoPrimary}`);
for (const [k, v] of Object.entries(sum).sort()) console.log(String(v).padStart(6), k);
console.log("CHƯA GIẢI THÍCH:", unexpl.length); console.log("dòng NCC khác đổi điểm trong all:", so, "trong đó khoá KHÔNG có tờ:", soU);

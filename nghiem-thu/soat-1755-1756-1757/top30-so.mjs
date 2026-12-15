// node top30-so.mjs <gop-cũ.json> <gop-mới.json> <out.tsv>
// So top 30 và danh sách ứng viên (`all`) của MỌI lượt giữa hai bản đo do-gop; liệt kê MỌI dòng đổi (không lấy mẫu).
import fs from "node:fs";
const [FA, FB, OUT] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(FA, "utf8")), B = JSON.parse(fs.readFileSync(FB, "utf8"));
const ids = [...new Set([...Object.keys(A), ...Object.keys(B)])];
const S = { luot: ids.length, loi: 0, topGiong: 0, topDoi: 0, allDoi: 0, topDoiAllGiong: 0, topChiDoiThuTu: 0, topDoiTap: 0 };
const rows = [["lượt", "loại", "khoá dòng (NCC|động cơ|đầu phát|…)", "A: hạng/điểm trong top | điểm ứng viên", "B: hạng/điểm trong top | điểm ứng viên", "khoá động cơ", "khoá đầu phát"]];
const changedIds = [];
const info = (v) => { const t = new Map(v.top.map((k, i) => [k, [i + 1, v.topScore[i]]])), a = new Map(v.all); return { t, a }; };
const fmt = (t, a, k) => (t.has(k) ? `top ${t.get(k)[0]}/${t.get(k)[1]}` : "ngoài top") + " | " + (a.has(k) ? a.get(k) : "không ứng viên");
for (const id of ids.sort()) {
  const a = A[id], b = B[id];
  if (!a || !b || a.error || b.error) { S.loi++; rows.push([id, "LỖI/THIẾU", "", a?.error || (a ? "" : "thiếu A"), b?.error || (b ? "" : "thiếu B"), "", ""]); continue; }
  const x = info(a), y = info(b);
  const sameTop = a.top.length === b.top.length && a.top.every((k, i) => k === b.top[i] && a.topScore[i] === b.topScore[i]);
  const allSame = a.all.length === b.all.length && a.all.every(([k, s], i) => b.all[i][0] === k && b.all[i][1] === s);
  if (!allSame) S.allDoi++;
  if (sameTop) { S.topGiong++; if (!allSame) rows.push([id, "CHỈ all ĐỔI (ngoài top 30)", "", "", "", "", ""]); continue; }
  S.topDoi++; changedIds.push(id); if (allSame) S.topDoiAllGiong++;
  const sa = new Set(a.top), sb = new Set(b.top);
  if (a.top.length === b.top.length && [...sa].every((k) => sb.has(k)) && a.top.every((k, i) => a.topScore[i] === b.topScore[b.top.indexOf(k)])) S.topChiDoiThuTu++; else S.topDoiTap++;
  const keys = new Set([...a.top, ...b.top]);
  for (const k of keys) {
    const ta = x.t.get(k), tb = y.t.get(k);
    const [, e, al] = k.split("|");
    let kind;
    if (ta && tb) { if (ta[1] !== tb[1]) kind = "ĐỔI ĐIỂM trong top"; else if (ta[0] !== tb[0]) kind = "ĐỔI HẠNG (điểm giữ)"; else continue; }
    else if (tb) kind = x.a.has(k) ? (x.a.get(k) !== y.a.get(k) ? "VÀO top: điểm đổi" : "VÀO top: điểm giữ (chọn lại)") : "VÀO top: dòng ứng viên MỚI";
    else kind = y.a.has(k) ? (x.a.get(k) !== y.a.get(k) ? "RA top: điểm đổi" : "RA top: điểm giữ (bị đẩy)") : "RA top: bị LOẠI khỏi ứng viên";
    rows.push([id, kind, k, fmt(x.t, x.a, k), fmt(y.t, y.a, k), e, al]);
  }
}
// dòng ứng viên (all) đổi: tập / điểm — kể cả ngoài top
const cnt = { thêm: 0, bớt: 0, đổiĐiểm: 0 };
for (const id of ids) {
  const a = A[id], b = B[id]; if (!a || !b || a.error || b.error) continue;
  const x = new Map(a.all), y = new Map(b.all);
  for (const [k, s] of y) { if (!x.has(k)) { cnt.thêm++; rows.push([id, "ALL: dòng THÊM vào ứng viên", k, "", String(s), k.split("|")[1], k.split("|")[2]]); } else if (x.get(k) !== s) { cnt.đổiĐiểm++; rows.push([id, "ALL: ĐIỂM đổi", k, String(x.get(k)), String(s), k.split("|")[1], k.split("|")[2]]); } }
  for (const [k, s] of x) if (!y.has(k)) { cnt.bớt++; rows.push([id, "ALL: dòng BỚT khỏi ứng viên", k, String(s), "", k.split("|")[1], k.split("|")[2]]); }
}
fs.writeFileSync(OUT, rows.map((r) => r.join("\t")).join("\n"));
fs.writeFileSync(OUT.replace(/\.tsv$/, ".ids.json"), JSON.stringify(changedIds));
console.log(JSON.stringify({ ...S, ...cnt }));

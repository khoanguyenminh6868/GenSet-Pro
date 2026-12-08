// node so.mjs X.json Y.json out.tsv : lượt có top / điểm đổi; mọi dòng (cũ ∪ mới top) đổi điểm hay hạng.
import fs from "node:fs";
const [a, b, out] = process.argv.slice(2).map((f, i) => (i < 2 ? JSON.parse(fs.readFileSync(f, "utf8")) : f));
const rows = [["luot", "ncc|dong_co|dau_phat", "diem_cu", "diem_moi", "hang_cu", "hang_moi", "loai"].join("\t")];
let changed = 0, up = 0, down = 0, outLoai = 0, rankOnly = 0, push = 0, drop = 0;
const sup = {};
for (const k of Object.keys(b)) {
  const x = a[k], y = b[k];
  if (!x) { console.log("thiếu", k); continue; }
  if (JSON.stringify(x.top) === JSON.stringify(y.top) && JSON.stringify(x.topScore) === JSON.stringify(y.topScore)) continue;
  changed++;
  const sx = new Map(x.all.map((r) => [r[0], r[1]])), sy = new Map(y.all.map((r) => [r[0], r[1]]));
  for (const r of new Set([...x.top, ...y.top])) {
    const p = sx.get(r), q = sy.get(r), hx = x.top.indexOf(r), hy = y.top.indexOf(r);
    let t;
    if (q === undefined) { t = "bi-loai"; drop++; }
    else if (p === undefined) t = "moi";
    else if (q > p) { t = "tang"; up++; }
    else if (q < p) { t = "giam"; down++; }
    else if (hx >= 0 && hy >= 0) { if (hx === hy) continue; t = "doi-hang"; rankOnly++; }
    else { t = hy < 0 ? "ra-do-bi-vuot" : "vao-do-dong-khac-ra"; push++; }
    if (t === "tang" || t === "giam" || t === "bi-loai") { const s = r.split("|")[0]; sup[s] = (sup[s] || 0) + 1; }
    rows.push([k, r.split("|").slice(0, 3).join("|"), p ?? "", q ?? "", hx + 1 || "", hy + 1 || "", t].join("\t"));
  }
}
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(JSON.stringify({ luot: Object.keys(b).length, luotDoi: changed, tang: up, giam: down, biLoai: drop, doiHang: rankOnly, dayRaVao: push, nccDoiDiem: sup }));

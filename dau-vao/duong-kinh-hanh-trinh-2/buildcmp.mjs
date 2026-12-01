// build() hai bên: theo khoá động cơ, xi lanh / dung tích / đường kính × hành trình đọc bằng SỐ (spec-norm), mỗi NCC một phiếu
// (NCC nhiều số: lá phiếu là tập số). Thắng = ≥ 3 NCC và gấp ≥ 3 lần mỗi số khác (luật số đông, chưa gộp làm tròn: chỉ để thấy khoá đổi).
// Cũng in `win` chữ của catalog. node buildcmp.mjs <dirA> <dirB> <out.tsv>
import fs from "node:fs";
import { loadSide } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
const [da, db, out] = process.argv.slice(2);
const KEYS = ["cyl", "disp", "bore"];
function side(d) {
  const { C, SN, S } = loadSide(d);
  const act = S.filter((s) => s.status !== "incomplete"), rows = new Map();
  for (const s of act) for (const [ti, t] of (s.specTables || []).entries()) rows.set(`${s.id}|${ti}`, t.rows || []);
  const cat = C.build(act), m = new Map();
  for (const e of cat.engines) {
    const v = { cyl: new Map(), disp: new Map(), bore: new Map(), win: {} };
    for (const k of KEYS) v.win[k] = (e.specs || []).find((x) => x.key === k)?.win ?? "";
    for (const u of e.uses) {
      const n = SN.normalizeRecord(u, rows.get(`${u.supplierId}|${u.table}`));
      for (const r of n) {
        let x = null;
        if (r.key === "cyl" && r.count != null) x = String(r.count);
        if (r.key === "disp" && r.num != null && (r.unit === "L" || !r.unit)) x = String(r.num);
        if (r.key === "bore" && r.bore?.stroke != null && r.unit === "mm") x = `${Math.round(r.bore.bore * 10) / 10}×${Math.round(r.bore.stroke * 10) / 10}`;
        if (x == null || !v[r.key]) continue;
        (v[r.key].get(u.supplierId) || v[r.key].set(u.supplierId, new Set()).get(u.supplierId)).add(x);
      }
    }
    m.set(e.key || e.model, { model: e.model, v });
  }
  return m;
}
const tallyOf = (mp) => { const c = new Map(); for (const set of mp.values()) for (const x of set) c.set(x, (c.get(x) || 0) + 1); return c; };
const winOf = (c) => { const s = [...c].sort((a, b) => b[1] - a[1]); if (!s.length) return ""; const [w, n] = s[0]; return n >= 3 && s.slice(1).every(([, k]) => n >= 3 * k) ? w : s.length > 1 ? "MÂU THUẪN" : `${w} (1 số)`; };
const A = side(da), B = side(db), lines = [], cnt = {};
for (const [k, b] of B) {
  const a = A.get(k);
  for (const key of KEYS) {
    const ta = a ? tallyOf(a.v[key]) : new Map(), tb = tallyOf(b.v[key]);
    const sa = JSON.stringify([...ta].sort()), sb = JSON.stringify([...tb].sort());
    const wa = a ? a.v.win[key] : "", wb = b.v.win[key];
    if (sa === sb && String(wa) === String(wb)) continue;
    const xa = winOf(ta), xb = winOf(tb);
    const kind = !ta.size ? "lần đầu có số" : xa === xb ? "thêm phiếu, kết luận giữ" : xb === "MÂU THUẪN" ? "thành mâu thuẫn" : xa === "MÂU THUẪN" ? "hết mâu thuẫn" : "kết luận đổi";
    cnt[`${key} ${kind}`] = (cnt[`${key} ${kind}`] || 0) + 1;
    if (String(wa) !== String(wb)) cnt[`${key} win chữ đổi`] = (cnt[`${key} win chữ đổi`] || 0) + 1;
    lines.push([k, b.model, key, kind, xa, xb, sa, sb, wa, wb].join("\t"));
  }
}
fs.writeFileSync(out, ["khoá\tmodel\ttrường\tloại\tkết luận số cũ\tkết luận số mới\tphiếu cũ (số: NCC)\tphiếu mới\twin chữ cũ\twin chữ mới", ...lines].join("\n") + "\n");
console.log(A.size, "→", B.size, cnt);

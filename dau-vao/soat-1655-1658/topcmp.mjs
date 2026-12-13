// node topcmp.mjs <baseTreeName> <branchTreeName> <base.json> <branch.json> <out.tsv>
// So top 30 gốc ↔ nhánh (do-gop); xếp nguyên nhân MỌI dòng ra / vào theo bản ghi đổi (fromSupplier) giữa hai cây.
import { load } from "./lib.mjs";
import fs from "node:fs";
const [, , bt, nt, A, B, OUT] = process.argv;
const Bs = await load(bt), Ns = await load(nt);
const C = globalThis.GenbidCatalog; // catalog của cây nạp sau cùng (chỉ dùng keyOf: giống nhau mọi cây)
const rb = Bs.records(), rn = Ns.records();
const K = (m) => String(m || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const sig = (o) => JSON.stringify([o.model, o.genset, o.power, o.freq, o.other, (o.makes || []).map((m) => m.name), (o.specs || []).map((s) => [s.key, s.value, s.build]), (o.encSpecs || []).map((s) => [s.key, s.value, s.build]), o.fuel]);
const chSup = new Set(), chEng = new Set(), chAlt = new Set(), chLine = new Set();
const mark = (o) => { chSup.add(o.supplierId); if (o.kind === "engine") chEng.add(K(o.model)); if (o.kind === "alternator") chAlt.add(K(o.model)); if (o.other) chAlt.add(K(o.other)); };
for (const [k, o] of rn) { const b = rb.get(k); if (!b || sig(b) !== sig(o)) mark(o); }
for (const [k, o] of rb) { if (!rn.has(k)) mark(o); }
console.log("NCC có bản ghi đổi:", [...chSup].join(","), "| động cơ đổi:", chEng.size, "| đầu phát đổi:", chAlt.size);
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const cnt = { luot: 0, doi: 0, chiDoiCho: 0, chiDoiThuTuCungDiem: 0 }, rows = [], unexpl = [];
const idsOf = (m) => Object.keys(m);
for (const k of new Set([...idsOf(a), ...idsOf(b)])) {
  cnt.luot++;
  const x = (a[k] && a[k].top) || [], y = (b[k] && b[k].top) || [];
  const xs = (a[k] && a[k].topScore) || [], ys = (b[k] && b[k].topScore) || [];
  if (JSON.stringify(x) === JSON.stringify(y)) continue;
  cnt.doi++;
  const setX = new Set(x), setY = new Set(y);
  const added = y.filter((v) => !setX.has(v)), removed = x.filter((v) => !setY.has(v));
  if (!added.length && !removed.length) { cnt.chiDoiCho++; const sameScore = JSON.stringify(xs) === JSON.stringify(ys); rows.push([k, "đổi chỗ", "", "", sameScore ? "cùng điểm" : "KHÁC điểm", ""].join("\t")); continue; }
  const why = (e) => { const [sup, ek, ak] = e.split("|"); if (chSup.has(sup) && (chEng.has(ek) || chAlt.has(ak))) return "dòng NCC đổi (bản ghi đổi)"; if (chSup.has(sup)) return "dòng của NCC có bản ghi đổi"; if (chEng.has(ek) && chAlt.has(ak)) return "động cơ + đầu phát có bản ghi đổi"; if (chEng.has(ek)) return "động cơ có bản ghi đổi"; if (chAlt.has(ak)) return "đầu phát có bản ghi đổi"; return null; };
  const turn = [];
  for (const e of added) turn.push(["vào", e, why(e), ys[y.indexOf(e)]]);
  for (const e of removed) turn.push(["ra", e, why(e), xs[x.indexOf(e)]]);
  const anyCause = turn.some((t) => t[2]);
  const endScoreX = xs[xs.length - 1], endScoreY = ys[ys.length - 1];
  for (const t of turn) {
    let w = t[2];
    if (!w) { if (anyCause) w = t[0] === "ra" ? "bị đẩy ra khỏi top 30 (chỗ cho dòng mới / dòng đổi vào)" : "lấp chỗ (dòng khác ra)"; else w = "KHÔNG GIẢI THÍCH ĐƯỢC"; }
    cnt[w + " / " + t[0]] = (cnt[w + " / " + t[0]] || 0) + 1;
    rows.push([k, t[0], w, t[3], t[1].slice(0, 170), `điểm cuối gốc ${endScoreX} → nhánh ${endScoreY}`].join("\t"));
    if (w === "KHÔNG GIẢI THÍCH ĐƯỢC") unexpl.push(rows[rows.length - 1]);
  }
}
fs.writeFileSync(OUT, "luot\tloai\tly_do\tdiem\tdong\tghi_chu\n" + rows.join("\n") + "\n");
console.log(JSON.stringify(cnt, null, 1));
console.log("dòng KHÔNG giải thích được:", unexpl.length); for (const r of unexpl.slice(0, 20)) console.log("  ", r);

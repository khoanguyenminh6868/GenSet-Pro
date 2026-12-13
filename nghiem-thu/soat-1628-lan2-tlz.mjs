// T → L → Z: nhóm theo CHỮ TỜ (gốc+S, động cơ, Hz, điện áp dòng DIESEL GENERATING SET); kiểm bản PR giữ = bản ưu tiên nhất.
import fs from "node:fs";
import { loadSide } from "./spec-diff.mjs";
const [PRE, PR, OUT] = process.argv.slice(2);
const N = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const sPre = loadSide(PRE), sPr = loadSide(PR);
const wsPre = sPre.S.find((x) => x.id === "westinpower"), wsPr = sPr.S.find((x) => x.id === "westinpower");
const keptN = new Set(wsPr.specTables.map((t) => t.n));
const filesPr = new Set(fs.readdirSync(`${PR}/suppliers/sources/westinpower`).map((f) => +f.replace(".md", "")));
const rank = { T: 0, L: 1, Z: 2 };
const rows = []; const info = [];
for (const t of wsPre.specTables) {
  const m = t.title.match(/^Datasheet: ([A-Z]+\d+)([TLZ])(S?)(?:-.*)?$/); if (!m) continue;
  const f = `${PRE}/suppliers/sources/westinpower/${t.n}.md`; if (!fs.existsSync(f)) { console.log("thiếu nguồn", t.n); continue; }
  const L = fs.readFileSync(f, "utf8").split("\n").map((l) => l.trim());
  const dg = (L.find((l) => /^DIESEL GENERATING SET/i.test(l)) || ""); const dm = dg.match(/SET\s+([\d\/\.]+)V-(\d+)Hz/i);
  const em = L.find((l) => /^\| ?Model \| ?[^|]+$/.test(l) && L.indexOf(l) > L.findIndex((x) => /^ENGINE Specification/i.test(x)));
  const eng = em ? em.replace(/^\| ?Model \| ?/, "") : "";
  const esp = (L.find((l) => /^\| ?Power\(ESP\)/.test(l)) || "").split("|").pop().trim(), prp = (L.find((l) => /^\| ?Power\(PRP\)/.test(l)) || "").split("|").pop().trim();
  const nw = String((t.rows || [])[0] || "").trim() === "Excellent Power Solution";
  const url = (L[0] || "").replace(/^URL: /, "");
  info.push({ n: t.n, title: t.title, nw, stem: m[1] + m[3], sfx: m[2], eng: N(eng), hz: dm ? dm[2] : "?", volt: dm ? dm[1].split("/").sort().join("/") : "?", esp, prp, kept: keptN.has(t.n), url });
}
const key = (r, withVolt) => [r.stem, r.eng, r.hz, withVolt ? r.volt : ""].join("|");
let bad = [], stat = { boDung: 0, boSaiKhongBan: 0, giuNhungCoUuTienHon: 0, nhomBoHet: 0 };
const out = [["n", "tờ", "bảng", "Hz", "điện áp", "động cơ", "ESP", "PRP", "kết quả PR", "bản giữ cùng (gốc+S, động cơ, Hz, điện áp)", "ghi chú"].join("\t")];
for (const r of info) {
  const g = info.filter((x) => key(x, true) === key(r, true));
  const minR = Math.min(...g.map((x) => rank[x.sfx]));
  const want = rank[r.sfx] === minR;
  const keptSame = g.filter((x) => x.kept && x.n !== r.n);
  let res, note = "";
  if (r.kept) { res = want ? "giữ (đúng)" : "giữ (SAI)"; if (!want) { bad.push(`${r.n} ${r.title} giữ nhưng nhóm có ${g.filter((x) => rank[x.sfx] === minR).map((x) => x.title + " n" + x.n).join(",")}`); stat.giuNhungCoUuTienHon++; } }
  else { res = want ? "BỎ (SAI: là bản ưu tiên)" : "bỏ (đúng)"; if (want) bad.push(`${r.n} ${r.title} bỏ nhưng là bản ưu tiên`); else { stat.boDung++; if (!keptSame.length) { bad.push(`${r.n} ${r.title} bỏ mà nhóm không còn bản`); stat.boSaiKhongBan++; } } }
  // khác nhóm lỏng (bỏ điện áp) để lộ trường hợp điện áp ghi khác
  const loose = info.filter((x) => key(x, false) === key(r, false) && x.volt !== r.volt && x.kept);
  if (!r.kept && loose.length && !keptSame.length) note = "chỉ khác điện áp: " + loose.map((x) => x.title + " n" + x.n + " " + x.volt + "V").join("; ");
  out.push([r.n, r.title, r.nw ? "mới" : "cũ", r.hz, r.volt, r.eng, r.esp, r.prp, res, keptSame.concat(r.kept ? [r] : []).map((x) => x.title + " n" + x.n).join("; "), note].join("\t"));
}
fs.writeFileSync(OUT, out.join("\n") + "\n");
console.log("tờ T/L/Z:", info.length, "| bỏ:", info.filter((x) => !x.kept).length, "| lệch:", bad.length); console.log(stat); console.log(bad.slice(0, 30).join("\n"));
const grp = new Map(); for (const r of info) { const k = key(r, true); if (!grp.has(k)) grp.set(k, []); grp.get(k).push(r); }
const sfxs = [...grp.values()].map((g) => [...new Set(g.map((x) => x.sfx))].sort().join("")); const cnt = {}; for (const s of sfxs) cnt[s] = (cnt[s] || 0) + 1; console.log("nhóm theo bộ đuôi:", cnt, "tổng nhóm", grp.size);

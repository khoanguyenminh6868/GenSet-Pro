// Vòng 2: (a) dòng "vào chưa giải thích" có điểm KHÔNG đổi và có trong `all` cũ = bị đẩy vào từ hạng > 30; (b) mỗi lượt đổi có ≥ 1 nguyên nhân gốc?
import fs from "node:fs";
import { loadSide } from "/tmp/claude-0/s/571872746876/scratchpad/wt-pr/suppliers/spec-diff.mjs";
const SC = "/tmp/claude-0/s/571872746876/scratchpad";
const A = JSON.parse(fs.readFileSync(`${SC}/top/base.json`, "utf8")), B = JSON.parse(fs.readFileSync(`${SC}/top/pr.json`, "utf8")), N = JSON.parse(fs.readFileSync(`${SC}/chk/new.json`, "utf8"));
const { C } = loadSide(`${SC}/wt-pr`); const K = (s) => C.keyOf(String(s));
const NEW4 = new Set(["penlucky", "long-gen", "uleengen", "mecca-power"]);
const newEng = new Set(), newAlt = new Set(), newPair = new Set();
for (const o of N.added) { const eng = o.kind === "engine" ? o.model : o.other, alt = o.kind === "engine" ? o.other : o.model; if (eng) newEng.add(K(eng)); if (alt) newAlt.add(K(alt)); newPair.add(`${o.sup}|${K(eng || "")}|${K(alt || "")}`); }
const rel = (r) => { const [sup, e, a] = r.split("|"); return NEW4.has(sup) || newEng.has(e) || newAlt.has(a); };
let lu = 0, noRoot = [], pushedIn = 0, other = [], balance = 0;
for (const id of Object.keys(A)) {
  const a = A[id], b = B[id]; if (a.error || b.error) continue;
  const setA = new Set(a.top), setB = new Set(b.top);
  const ins = b.top.filter((x) => !setA.has(x)), outs = a.top.filter((x) => !setB.has(x));
  if (!ins.length && !outs.length) continue;
  lu++;
  if (ins.length !== outs.length) balance++;
  const ma = new Map(a.all), mb = new Map(b.all);
  let root = false;
  for (const r of ins) { if (rel(r)) root = true; else if (ma.has(r) && ma.get(r) === mb.get(r)) pushedIn++; else other.push([id, r, ma.get(r), mb.get(r)]); }
  for (const r of outs) if (rel(r)) root = true;
  // gốc cũng có thể là điểm đổi của một dòng trong top (cũ hoặc mới) vì động cơ / đầu phát có bản ghi mới
  for (const r of [...a.top, ...b.top]) if (ma.has(r) && mb.has(r) && ma.get(r) !== mb.get(r) && rel(r)) root = true;
  if (!root) noRoot.push(id);
}
console.log({ luotTop30Doi: lu, khongCanBang: balance, vaoDoDayTuNgoaiTop30DiemKhongDoi: pushedIn, vaoKhacChuaGiaiThich: other.length, luotKhongCoNguyenNhanGoc: noRoot.length });
for (const o of other.slice(0, 20)) console.log("  ?", o.join(" ").slice(0, 200));
for (const id of noRoot.slice(0, 20)) console.log("  lượt không gốc:", id);

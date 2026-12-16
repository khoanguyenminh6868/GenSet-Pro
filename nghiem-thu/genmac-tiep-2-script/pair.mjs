// node pair.mjs <cdiff.txt>: ghép MẤT (bảng cũ) ↔ THÊM (catalogue) theo NCC|vai|tổ máy|model|tần số; in cái mới có thêm / khác
import fs from "node:fs";
const L = fs.readFileSync(process.argv[2], "utf8").trim().split("\n").filter((l) => /^(MẤT|THÊM|ĐỔI)\t/.test(l));
const k5 = (k) => k.split("|").slice(0, 5).join("|");
const lost = new Map(), add = new Map(), other = [];
for (const l of L) {
  const [t, k, v, , v2] = l.split("\t");
  if (t === "MẤT") lost.set(k5(k), { k, v: JSON.parse(v) });
  else if (t === "THÊM") add.set(k5(k), { k, v: JSON.parse(v) });
  else other.push(l);
}
const flat = (v) => [...Object.entries(v.p || {}).flatMap(([lv, x]) => Object.entries(x).map(([u, n]) => `${lv}.${u}=${n}`)), ...v.s, ...v.e.map((x) => `enc.${x}`), `makes=${v.m.join("/")}`, `fuel=${v.f}`];
const out = [];
for (const [k, a] of add) {
  const b = lost.get(k);
  if (!b) { out.push(["CHỈ THÊM", k, flat(a.v).join(" ")].join("\t")); continue; }
  const fa = new Set(flat(a.v)), fb = new Set(flat(b.v));
  out.push(["THAY", k, `cũ ${b.k.split("|").pop()}`, `mất: ${[...fb].filter((x) => !fa.has(x)).join(" ") || "—"}`, `thêm: ${[...fa].filter((x) => !fb.has(x)).join(" ") || "—"}`].join("\t"));
  lost.delete(k);
}
for (const [k, b] of lost) out.push(["CHỈ MẤT", b.k, flat(b.v).join(" ")].join("\t"));
for (const l of other) out.push(l);
console.log(out.join("\n"));

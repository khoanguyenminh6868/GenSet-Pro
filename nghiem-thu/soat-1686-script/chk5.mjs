// Kiểm chéo ô thêm (35 dòng mới + 91 dòng cũ) với NCC khác: xi lanh / dung tích / điều tốc + dung tích mỗi xi lanh hợp lý
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const WT = process.argv[2];
await import(pathToFileURL(path.join(WT, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const dir = path.join(WT, "suppliers", "cn");
const spec = (o, k) => (o.specs || []).find((s) => s.key === k)?.value;
const nk = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const numOf = (v) => { const m = String(v ?? "").replace(/,/g, ".").match(/\d+(\.\d+)?/); return m ? +m[0] : NaN; };
const cylOf = (v) => { const m = String(v ?? "").match(/\d+/); return m ? +m[0] : NaN; };
const govCls = (v) => { const s = String(v ?? "").toLowerCase(); if (/ecu|electron|electric|电子|efc/.test(s)) return "E"; if (/mech|机械/.test(s)) return "M"; return s ? "?" : ""; };
const oth = [], kot = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  let S; try { S = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch { continue; }
  let recs; try { recs = C.fromSupplier(S); } catch { continue; }
  for (const o of recs) if (o.kind === "engine") (S.id === "koten-power" ? kot : oth).push({ ncc: S.id, o });
}
const OLD = new Set([4003, 4004, 4005, 4006, 4007, 4008, 4013]);
const rows = kot.filter((x) => (x.o.n >= 4016 && x.o.n <= 4024) || OLD.has(x.o.n));
const out = [];
let flagged = 0;
for (const { o } of rows) {
  const k = nk(o.model);
  const same = oth.filter((x) => nk(x.o.model) === k);
  const cyl = spec(o, "cyl"), disp = spec(o, "disp"), gov = spec(o, "gov");
  if (!cyl && !disp && !gov) continue;
  const flags = [];
  const cyls = new Map(), disps = new Map(), govs = new Map();
  for (const x of same) {
    const c = cylOf(spec(x.o, "cyl")), d = numOf(spec(x.o, "disp")), g = govCls(spec(x.o, "gov"));
    if (c) cyls.set(c, (cyls.get(c) || new Set()).add(x.ncc));
    if (d) disps.set(d, (disps.get(d) || new Set()).add(x.ncc));
    if (g) govs.set(g, (govs.get(g) || new Set()).add(x.ncc));
  }
  const top = (m) => [...m].sort((a, b) => b[1].size - a[1].size)[0];
  const tc = top(cyls), td = top(disps), tg = top(govs);
  if (cyl && tc && cylOf(cyl) !== tc[0]) flags.push(`cyl ${cyl} ≠ NCC khác ${tc[0]}×${tc[1].size}`);
  if (disp && td && Math.abs(numOf(disp) - td[0]) / td[0] > 0.02) flags.push(`disp ${disp} ≠ NCC khác ${td[0]}×${td[1].size}`);
  if (gov && tg && govCls(gov) !== tg[0] && tg[1].size >= 2) flags.push(`gov ${gov} ≠ NCC khác ${tg[0]}×${tg[1].size}`);
  if (cyl && disp) { const per = numOf(disp) / cylOf(cyl); if (per < 0.3 || per > 4) flags.push(`dung tích/xi lanh ${per.toFixed(2)} L ngoài 0,3–4`); }
  // kW ≈ 0,8 kVA và standby ≥ prime
  const p = o.power || {};
  if (p.prime && Math.abs(p.prime.kW / p.prime.kVA - 0.8) > 0.012) flags.push(`prime kW/kVA=${(p.prime.kW / p.prime.kVA).toFixed(3)}`);
  if (p.standby && Math.abs(p.standby.kW / p.standby.kVA - 0.8) > 0.012) flags.push(`standby kW/kVA=${(p.standby.kW / p.standby.kVA).toFixed(3)}`);
  if (p.prime && p.standby && p.standby.kW < p.prime.kW) flags.push("standby < prime");
  if (p.prime && p.standby && p.standby.kW / p.prime.kW > 1.25) flags.push(`standby/prime=${(p.standby.kW / p.prime.kW).toFixed(2)}`);
  // số trong mã = kVA (prime kVA) cho mã dạng K??nnnD5/6
  const mm = String(o.genset).match(/^K[A-Z]{1,2}(\d+)D[56]$/i);
  if (mm && p.prime && +mm[1] !== p.prime.kVA) flags.push(`số trong mã ${mm[1]} ≠ prime kVA ${p.prime.kVA}`);
  const mk = String(o.genset).match(/^KDP-(\d+)$/i);
  if (mk && p.prime && +mk[1] !== p.prime.kVA) flags.push(`số trong mã ${mk[1]} ≠ prime kVA ${p.prime.kVA}`);
  if (o.freq && mm) { const want = /D5$/i.test(o.genset) ? 50 : 60; if (o.freq !== want) flags.push(`tần số ${o.freq} ≠ đuôi mã`); }
  if (flags.length) flagged++;
  out.push([o.n, o.genset, o.model, o.freq, JSON.stringify(p.prime), JSON.stringify(p.standby), cyl ?? "", disp ?? "", gov ?? "", same.length ? [...new Set(same.map((x) => x.ncc))].length : 0, flags.join("; ")].join("\t"));
}
console.log("dòng có ô thêm:", out.length, "dòng có cờ:", flagged);
console.log(out.filter((l) => l.split("\t")[10]).join("\n"));
fs.writeFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), "chk5.tsv"), out.join("\n"));

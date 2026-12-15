// tide: bản ghi trước ↔ sau (theo nội dung) + soát mọi bản ghi mới với dòng chữ PDF (8 ô đầu)
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const WT = "/home/user/wt-tide", S = "/tmp/claude-0/s/785748801937/scratchpad";
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(WT, "web", f)).href);
const C = globalThis.GenbidCatalog;
const sig = (o) => JSON.stringify([o.kind, o.model, o.genset, o.freq, o.power, o.other, (o.specs || []).map((s) => [s.key, s.value])]);
const before = C.fromSupplier(JSON.parse(fs.readFileSync(`${S}/tide.before.json`, "utf8"))), after = C.fromSupplier(JSON.parse(fs.readFileSync(`${WT}/suppliers/cn/tide-power.json`, "utf8")));
const A = new Map(), B = new Map(); for (const o of after) A.set(sig(o), (A.get(sig(o)) || 0) + 1); for (const o of before) B.set(sig(o), (B.get(sig(o)) || 0) + 1);
const lost = [...B].filter(([k, v]) => (A.get(k) || 0) < v), added = [...A].filter(([k, v]) => (B.get(k) || 0) < v);
console.log("trước", before.length, "sau", after.length, "mất / đổi", lost.length, "thêm", added.reduce((a, [, v]) => a + v, 0));
const text = { 5001: fs.readFileSync(`${S}/td50.txt`, "utf8"), 5002: fs.readFileSync(`${S}/td60.txt`, "utf8") };
let bad = 0, n = 0;
for (const [k] of added) {
  const o = JSON.parse(k); if (o[0] !== "engine") continue; n++;
  const [, model, genset, freq, power, other] = o;
  const line = `| ${power.prime.kW} | ${power.prime.kVA} | ${power.standby.kW} | ${power.standby.kVA} | ${model} | `;
  const src = text[freq === 50 ? 5001 : 5002].split("\n").filter((l) => l.startsWith(line) && l.includes(` | ${genset}`));
  const ctl = after.find((x) => x.genset === genset && x.model === model && x.freq === freq);
  if (src.length !== 1) { bad++; console.log("KHÔNG THẤY / NHIỀU", genset, model, freq, src.length); }
  else if (src[0].split("|").map((c) => c.trim())[8] !== genset) { bad++; console.log("model lệch", genset, src[0]); }
}
console.log("soát bản ghi động cơ mới", n, "lỗi", bad, "kinds", [...new Set(added.map(([k]) => JSON.parse(k)[0]))]);

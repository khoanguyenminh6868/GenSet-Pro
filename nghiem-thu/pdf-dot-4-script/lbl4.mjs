// node lbl4.mjs <wt> <id> — mã kiểm riêng (không dùng SHEET_PICK): mọi thông số của bản ghi tờ là ô NGAY SAU đúng ô nhãn của nó
// trên một dòng chữ tờ (bản vỏ: ô thứ hai sau nhãn); công suất / tần số / động cơ / đầu phát / tổ máy đọc lại bằng regex riêng
// theo mẫu tờ của từng NCC. In số so + mọi chỗ sai.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
const [, , wt, id] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const cells = (l) => (l.startsWith("|") ? l.replace(/^\|\s*/, "").split(/\s*\|\s*/) : [l]);
const kc = (x) => C.keyOf(String(x || ""));
let n = 0; const bad = [];
// only the sheet tables this branch adds or changes (old crawl tables are not this reader's)
let head = []; try { head = JSON.parse(execFileSync("git", ["-C", wt, "show", `HEAD:suppliers/cn/${id}.json`]).toString()).specTables; } catch {}
const same = new Set(head.filter((t) => S.specTables.some((x) => x.n === t.n && JSON.stringify(x) === JSON.stringify(t))).map((t) => t.n));
const BY = {
  "gfe-power": (L) => {
    const r = L.map((l) => l.match(/^\| \d{3}(?:\/\d{3})? \| ([\d.]+) \| ([\d.]+) \| ([\d.]+) \| ([\d.]+) \| [\d.]+ \| [\d.]+$/)).filter(Boolean);
    const p = r.length ? [+r[0][2], +r[0][1], +r[0][4], +r[0][3]] : null;
    const h = L.map((l) => l.match(/^\| (50|60)Hz \| (1500|1800)rpm/)).find(Boolean);
    const ei = L.indexOf("Engine"), ai = L.indexOf("Alternator");
    return { p, freq: h ? +h[1] : null, genset: L[0], engines: ei >= 0 ? [L[ei + 1].split(" ").slice(1).join(" ")] : [], alts: ai >= 0 ? [L[ai + 1].split(" ").pop()] : [] };
  },
  // power [prime kVA, kW, standby kVA, kW], frequency, engine codes written on the sheet, genset
  "mpmc-powertech": (L) => {
    const r = L.map((l) => l.match(/\| Rated \| \d{3}V\/\d{3}V \| ([\d.]+) \| ([\d.]+) \| ([\d.]+) \| ([\d.]+)$/)).filter(Boolean);
    const kva = L.map((l) => l.match(/^\| Rated Power \(kVA\) \| ([\d.]+) \| ([\d.]+)$/)).find(Boolean), kw = L.map((l) => l.match(/^\| Power Rating \(kW\) \| ([\d.]+) \| ([\d.]+)$/)).find(Boolean);
    const p = r.length ? r[0].slice(1).map(Number) : kva && kw ? [+kva[1], +kw[1], +kva[2], +kw[2]] : null;
    const sp = L.map((l) => l.match(/^\| (?:Rated Speed|Engine Speed \(RPM\)) \| (1500|1800)\b/)).find(Boolean), fq = L.map((l) => l.match(/^\| Frequency \(Hz\) \| (50|60)\b/)).find(Boolean);
    return { p, freq: fq ? +fq[1] : sp ? (sp[1] === "1500" ? 50 : 60) : null, genset: (L.find((l) => /^Model:/.test(l)) || "").replace(/^Model:\s*/, ""),
      engines: L.flatMap((l) => (l.match(/^\| (?:Engine|Engine Model|Engine model|Engine model & manufacturer) \| (.+)$/) || []).slice(1)).filter((x) => x !== "Alternator").map((x) => x.replace(/ ?\(\S+\)$/, "").replace(/ Commodity$/, "")),
      alts: L.flatMap((l) => (l.match(/^\| Alternator model \| (\S+)$/) || []).slice(1)) };
  },
};
for (const o of C.fromSupplier(S).filter((o) => C.isSheetNo(+o.n) && !same.has(+o.n))) {
  const L0 = fs.readFileSync(path.join(wt, "suppliers", "sources", id, `${o.n}.md`), "utf8").split("\n").map((l) => l.trim());
  const L = L0.slice(L0.indexOf("") + 1);
  for (const sp of [...(o.specs || []), ...(o.encSpecs || [])]) {
    if (sp.key === "controller") continue;
    n++;
    const ok = (id === "gfe-power" && sp.label === "@100% load") ? L.some((l) => /^\| \d{3}(\/\d{3})? \|/.test(l) && cells(l).length === 7 && cells(l)[6] === sp.value) : L.some((l, i) => {
      const c = cells(l), j = c.indexOf(sp.label);
      if (j < 0) return false;
      if (sp.build === "enclosed") return c[j + 2] === sp.value;
      if (sp.unitCell && c[j + 1] === sp.unitCell) return c[j + 2] === sp.value;
      if (sp.unitCell && j === c.length - 1) { const nx = cells(L[i + 1] || ""); return nx.length === 2 && nx[0] === sp.unitCell && nx[1] === sp.value; }
      return c[j + 1] === sp.value;
    });
    if (!ok) bad.push(`${o.n} ${o.genset} ${o.kind} ${sp.key} "${sp.label}" = ${sp.value}`);
  }
  const x = BY[id] && BY[id](L);
  if (!x) continue;
  n += 4;
  if (o.genset !== x.genset) bad.push(`${o.n} tổ máy ${o.genset} ≠ ${x.genset}`);
  if (o.power && x.p) { const [a, b, c, d] = x.p; const P = o.power; if (!(P.prime && P.prime.kVA === a && P.prime.kW === b && P.standby && P.standby.kVA === c && P.standby.kW === d)) bad.push(`${o.n} công suất ${JSON.stringify(P)} ≠ ${x.p}`); }
  else if (o.power || x.p) bad.push(`${o.n} công suất ${JSON.stringify(o.power)} / tờ ${x.p}`);
  if (o.freq != null && o.freq !== x.freq) bad.push(`${o.n} tần số ${o.freq} ≠ ${x.freq}`);
  const codes = o.kind === "engine" ? x.engines : x.alts;
  if (!codes.length || !codes.every((c) => kc(c) === kc(o.model))) bad.push(`${o.n} ${o.kind} ${o.model} ≠ ${codes.join(" / ")}`);
}
console.log(`${id}: ${n} mục so; sai ${bad.length}`);
for (const b of bad.slice(0, 40)) console.log("  ", b);

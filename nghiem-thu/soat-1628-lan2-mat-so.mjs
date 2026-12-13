// Số chỉ bản bị bỏ mới có (T → L → Z). node tlz-mat.mjs <cây trước> <cây sau> <out.tsv>
import fs from "node:fs"; import { loadSide } from "./spec-diff.mjs";
const [PRE, PR, OUT] = process.argv.slice(2);
const N = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const A = loadSide(PRE), B = loadSide(PR); const wa = A.S.find((x) => x.id === "westinpower"), wb = B.S.find((x) => x.id === "westinpower");
const recsA = A.C.fromSupplier(wa), recsB = B.C.fromSupplier(wb); const keptN = new Set(wb.specTables.map((t) => t.n));
const nz = (v) => String(v).replace(/[^\d.*×x/:]/g, "").replace(/[×x]/g, "*");
const allSp = (r) => [...(r.specs || []), ...(r.encSpecs || [])];
const info = [];
for (const t of wa.specTables) { const m = t.title.match(/^Datasheet: ([A-Z]+\d+)([TLZ])(S?)(?:-.*)?$/); if (!m) continue;
  const f = `${PRE}/suppliers/sources/westinpower/${t.n}.md`; const L = fs.readFileSync(f, "utf8").split("\n").map((l) => l.trim());
  const dm = (L.find((l) => /^DIESEL GENERATING SET/i.test(l)) || "").match(/SET\s+([\d\/\.]+)V-(\d+)Hz/i);
  const em = L.findIndex((l) => /^ENGINE Specification/i.test(l)); const eng = (L.slice(em).find((l) => /^\| ?Model \| ?[^|]+$/.test(l)) || "").replace(/^\| ?Model \| ?/, "");
  info.push({ n: t.n, title: t.title, stem: m[1] + m[3], sfx: m[2], eng: N(eng), hz: dm ? dm[2] : "?", volt: dm ? dm[1].split("/").sort().join("/") : "?", kept: keptN.has(t.n) }); }
const key = (r) => [r.stem, r.eng, r.hz, r.volt].join("|"); const rank = { T: 0, L: 1, Z: 2 };
const out = [["n bỏ", "tờ bỏ", "bản giữ cùng (gốc+S, động cơ, Hz, điện áp)", "loại bản ghi", "khoá", "nhãn", "giá trị chỉ tờ bỏ có", "bản giữ ghi"].join("\t")]; const cnt = {}, perSheet = {};
for (const d of info.filter((x) => !x.kept)) {
  const keep = info.filter((x) => x.kept && key(x) === key(d)); const bestR = keep.length ? Math.min(...keep.map((x) => rank[x.sfx])) : 9; const kp = keep.filter((x) => rank[x.sfx] === bestR);
  const kRecs = recsB.filter((r) => kp.some((x) => x.n === r.n)); const dRecs = recsA.filter((r) => r.n === d.n);
  if (!kp.length) { out.push([d.n, d.title, "(KHÔNG có bản giữ cùng Hz + điện áp)", "", "", "", "", ""].join("\t")); cnt["tờ bỏ không có bản giữ"] = (cnt["tờ bỏ không có bản giữ"] || 0) + 1; continue; }
  for (const r of dRecs) { for (const sp of allSp(r)) { const same = kRecs.flatMap(allSp).filter((y) => y.key === sp.key && nz(y.value) === nz(sp.value)); if (same.length) { cnt["giữ (cùng khoá + số)"] = (cnt["giữ (cùng khoá + số)"] || 0) + 1; continue; }
    const diff = kRecs.flatMap(allSp).filter((y) => y.key === sp.key); const k2 = diff.length ? "chỉ tờ bỏ có SỐ KHÁC" : "chỉ tờ bỏ có (bản giữ không ghi)"; cnt[k2] = (cnt[k2] || 0) + 1; perSheet[d.n] = (perSheet[d.n] || 0) + 1;
    out.push([d.n, d.title, kp.map((x) => x.title + " n" + x.n).join("; "), r.kind, sp.key, sp.label, sp.value + (sp.unitCell ? " [" + sp.unitCell + "]" : ""), diff.map((y) => y.value).join(" / ")].join("\t")); }
    // công suất
    for (const lv of ["standby", "prime"]) { const pv = r.power && r.power[lv]; const kv = kRecs.map((x) => x.power && x.power[lv]).filter(Boolean); if (pv && !kv.some((x) => x.kVA === pv.kVA && x.kW === pv.kW) && r.kind === "engine") { cnt["công suất " + lv + " khác bản giữ"] = (cnt["công suất " + lv + " khác bản giữ"] || 0) + 1; out.push([d.n, d.title, kp.map((x) => x.title + " n" + x.n).join("; "), r.kind, "power." + lv, "", `${pv.kVA}/${pv.kW}`, kv.map((x) => `${x.kVA}/${x.kW}`).join(" / ")].join("\t")); } } } }
fs.writeFileSync(OUT, out.join("\n") + "\n"); console.log(cnt); console.log("tờ bỏ có ≥ 1 mục riêng:", Object.keys(perSheet).length, "/", info.filter((x) => !x.kept).length);
const byKey = {}; for (const l of out.slice(1)) { const c = l.split("\t"); if (c[4]) byKey[c[4]] = (byKey[c[4]] || 0) + 1; } console.log(byKey);

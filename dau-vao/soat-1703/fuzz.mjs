// node fuzz.mjs <WT> <nCases> [seed]  -> JSON lines on stdout (mỗi ca: cấu hình + kết quả); tự viết cho phiên soát #1703
import path from "node:path";
import { pathToFileURL } from "node:url";
const WT = process.argv[2], N = +process.argv[3], SEED = +(process.argv[4] || 1), DENSE = process.argv[5] === "dense";
process.env.GENBID_SPEC_NORM = "1";
const B = await import(pathToFileURL(path.join(WT, "suppliers", "config-bot.mjs")).href);
const { candidates, hintsOf, modelFacts } = B;
const C = globalThis.GenbidCatalog;
let s = SEED >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const HC = "| Model | Prime kVA | Prime kW | Engine | Alternator | Compression Ratio |";
const ENG = { bau: ["6M16G350/5", "4M12G1D3/5", "6M16G8D3/5", "6M21G500/5"], mit: ["S6R2-PTA", "S6R-PTA", "S12R-PTA"], yu: ["YC6K520-D30", "YC6MJ500L-D21", "YC6T550L-D21", "YC6MK420-D30"] };
const MK = { bau: "Baudouin", mit: "Mitsubishi", yu: "Yuchai" };
const ALT = ["Stamford HCI544C", "Stamford HCI544D", "Stamford HCI544E", "Stamford HCI544F"];
const CR = ["17:1", "17:1", "", "14:1", "15.5:1", "18:1"];
function gen() {
  const nS = DENSE ? 4 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 6), mks = DENSE ? shuffle(["bau", "bau", "mit"]).slice(0, 1 + Math.floor(rnd() * 2)) : shuffle(["bau", "mit", "yu"]).slice(0, 1 + Math.floor(rnd() * 3)), list = [];
  for (let i = 0; i < nS; i++) {
    const nr = 1 + Math.floor(rnd() * 4), rows = [], mk = pick(mks);
    for (let j = 0; j < nr; j++) rows.push(`| S${i}R${j} | ${pick([420, 440, 460, 480])} | ${pick([336, 352, 368, 384])} | ${pick(ENG[mk])} | ${pick(ALT)} | ${pick(CR)} |`);
    list.push({ id: "s" + i, country: "CN", confidence: pick(["low", "medium", "high"]), specTables: [{ n: 101, title: `${MK[mk]} gensets 50Hz`, header: [HC], rows }] });
  }
  return list;
}
const REQ = ["", "", "Tỷ số nén: ≥ 16:1", "Tỷ số nén: ≤ 16:1", "Tỷ số nén: ≥ 14:1"];
const gs = (r) => r.u.line.split("|")[1].trim();
const idsOf = (top) => top.map((r) => `${r.u.supplierId}|${gs(r)}`);
const sigOf = (top) => top.map((r) => `${r.u.supplierId}|${r.u.line.split("|").slice(2).join("|")}|${r.score}`);
const out = [];
for (let c = 0; c < N; c++) {
  const list = gen(), req = DENSE ? pick(["Tỷ số nén: ≥ 16:1", "Tỷ số nén: ≤ 16:1"]) : pick(REQ), origin = DENSE ? pick(["g7", "g20"]) : pick(["all", "all", "g7", "g20"]), max = DENSE ? pick([3, 4, 5, 6, 7]) : pick([3, 4, 5, 6, 8, 10, 30]), cap = { value: pick([400, 450]), unit: "kVA" };
  const run = (l) => { const cat = C.build(l);
    const h = { ...hintsOf(`Chương V. Yêu cầu kỹ thuật\n50 Hz\n${req}`), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] };
    const r = candidates(cat, cap, h, { suppliers: l, origin, patches: true, pinTop: pick([0]) , makeCap: 10, max, facts: modelFacts(cat, l) });
    return { coarse: r.top.map((x) => `${x.u.supplierId}|${x.e.key}|${x.score}`), top: idsOf(r.top), sig: sigOf(r.top), met: r.top.filter((x) => x.comprMet).length, nAll: r.all.length, hasReq: !!h.comprReq }; };
  const sv = s; const a = run(list); s = sv;
  // thứ tự đầu vào đảo: ngẫu nhiên khác
  const rev = list.slice().reverse().map((x) => ({ ...x, specTables: x.specTables.map((t) => ({ ...t, rows: t.rows.slice().reverse() })) }));
  const b = run(rev);
  out.push({ c, req, origin, max, cap: cap.value, list, a, orderSame: JSON.stringify(a.sig) === JSON.stringify(b.sig), orderCoarse: JSON.stringify(a.coarse.slice().sort()) === JSON.stringify(b.coarse.slice().sort()), orderSameSet: JSON.stringify(a.sig.slice().sort()) === JSON.stringify(b.sig.slice().sort()) });
}
for (const o of out) console.log(JSON.stringify(o));

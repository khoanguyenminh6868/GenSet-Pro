import fs from "node:fs";
const W = "/home/user/wt-1522/suppliers/";
const { TEMPLATES } = await import(W + "ocr-sheets.mjs");
const G = await import(W + "ocr-sheets-gate.mjs");
const T = TEMPLATES.keypower, base = T.gate;
const dir = process.argv[2];
const recs = base.sheets.map((id) => JSON.parse(fs.readFileSync(`${dir}/${id}.json`, "utf8")));
console.log("baseline sheets", recs.length, "groups", recs.reduce((m, r) => (m[G.groupOf(r)] = (m[G.groupOf(r)] || 0) + 1, m), {}));
let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = (n) => Array.from({ length: n }, () => structuredClone(recs[Math.floor(rnd() * recs.length)]));
const keys = T.blocks.flatMap((b) => b.rows.map((r) => r.key));
const gl = (share) => ({ expect, sd }) => Math.max(share * expect, 3 * sd);
// stop-set under (share): list of keys stopping (whole-run or group)
const stops = (run, share) => { const f = G.fillCheck(run, T, base, G.LIMIT, gl(share)); const s = []; for (const k of keys) { if (f[k].verdict === "dừng") s.push(k); else for (const [g, x] of Object.entries(f[k].groups)) if (x.sheets >= G.GROUP_MIN_SHEETS && x.short > x.limit) { s.push(k + "@" + g); } } return s; };
for (const n of [48, 94]) {
  const N = 2000, c = { 0.5: 0, 0.8: 0, 0.3: 0 }, kc = { 0.5: {}, 0.8: {} };
  for (let i = 0; i < N; i++) { const run = pick(n); for (const sh of [0.3, 0.5, 0.8]) { const s = stops(run, sh); if (s.length) { c[sh]++; if (kc[sh]) for (const k of s) kc[sh][k] = (kc[sh][k] || 0) + 1; } } }
  console.log(`bootstrap ${n} sheets x${N}: stop rate`, JSON.stringify(c)); console.log(" top keys 0.5", JSON.stringify(Object.entries(kc[0.5]).sort((a,b)=>b[1]-a[1]).slice(0,6)), " 0.8", JSON.stringify(Object.entries(kc[0.8]).sort((a,b)=>b[1]-a[1]).slice(0,6)));
}
// wipe: one group loses all cells of one field in a 94-sheet mixed run (47 x 2 = each baseline sheet appears twice)
const wipe = (run, k, g) => run.map((r) => { if (G.groupOf(r) === g && r.judge?.keep?.[k]) delete r.judge.keep[k]; return r; });
const full94 = [...recs, ...recs].map((r) => structuredClone(r));
const gs = ["le50", "50-300", "gt300"]; const tot = {}, hit = { 0.5: 0, 0.8: 0 }, miss = { 0.5: [], 0.8: [] };
let pairs = 0;
for (const k of keys) for (const g of gs) {
  const p = base.groups[k]?.[g]; if (!p) continue;
  const run = wipe(full94.map((r) => structuredClone(r)), k, g);
  const f0 = G.fillCheck(full94, T, base);
  pairs++;
  for (const sh of [0.5, 0.8]) { const s = stops(run, sh); if (s.some((x) => x === k || x === k + "@" + g)) hit[sh]++; else miss[sh].push(`${k}@${g}`); }
}
console.log("wipe 94: pairs", pairs, "stop 0.5:", hit[0.5], "0.8:", hit[0.8]); console.log(" miss0.5", miss[0.5].join(" ")); console.log(" miss0.8", miss[0.8].join(" "));
// partial loss: lose d% of group cells, 47 sheets baseline-run
for (const d of [0.3, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
  let h5 = 0, h8 = 0, tot2 = 0;
  for (const k of keys) for (const g of gs) { if (!base.groups[k]?.[g]) continue; for (let rep = 0; rep < 5; rep++) {
    const run = full94.map((r) => structuredClone(r)).map((r) => { if (G.groupOf(r) === g && r.judge?.keep?.[k] && rnd() < d) delete r.judge.keep[k]; return r; });
    tot2++; if (stops(run, .5).some((x) => x.startsWith(k))) h5++; if (stops(run, .8).some((x) => x.startsWith(k))) h8++; } }
  console.log(`partial loss d=${d}: detect 0.5 ${h5}/${tot2}  0.8 ${h8}/${tot2}`);
}

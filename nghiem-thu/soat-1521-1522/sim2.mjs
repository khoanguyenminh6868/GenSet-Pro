import fs from "node:fs";
const W = "/home/user/wt-1522/suppliers/";
const { TEMPLATES } = await import(W + "ocr-sheets.mjs"); const G = await import(W + "ocr-sheets-gate.mjs");
const T = TEMPLATES.keypower, dir = process.argv[2];
const recs = T.gate.sheets.map((id) => JSON.parse(fs.readFileSync(`${dir}/${id}.json`, "utf8")));
let seed = 777; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const shuf = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const keys = T.blocks.flatMap((b) => b.rows.map((r) => r.key));
const gl = (s) => ({ expect, sd }) => Math.max(s * expect, 3 * sd);
for (const [nb, nr] of [[36, 12], [30, 18], [24, 24]]) {
  const N = 400, c = { 0.5: 0, 0.8: 0 }, who = { 0.5: {}, 0.8: {} };
  for (let i = 0; i < N; i++) {
    const p = shuf(recs), b = p.slice(0, nb), run = p.slice(nb, nb + nr);
    const base = { ...T.gate, ...G.baselineOf(b, T), sheets: b.map((x) => x.id) };
    for (const s of [0.5, 0.8]) { const f = G.fillCheck(run.filter((r) => !r.judge.reject), T, base, G.LIMIT, gl(s)); let hit = false; for (const k of keys) { const x = f[k]; if (!x) continue; if (x.verdict === "dừng") { hit = true; who[s][k] = (who[s][k] || 0) + 1; } else for (const [g, y] of Object.entries(x.groups)) if (y.sheets >= G.GROUP_MIN_SHEETS && y.short > y.limit) { hit = true; who[s][k + "@" + g] = (who[s][k + "@" + g] || 0) + 1; } } if (hit) c[s]++; }
  }
  console.log(`cross base ${nb} / run ${nr} x${N}: stop`, JSON.stringify(c), " top0.5", JSON.stringify(Object.entries(who[0.5]).sort((a, b) => b[1] - a[1]).slice(0, 4)), " top0.8", JSON.stringify(Object.entries(who[0.8]).sort((a, b) => b[1] - a[1]).slice(0, 4)));
}

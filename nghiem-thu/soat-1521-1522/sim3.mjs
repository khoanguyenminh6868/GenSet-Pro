import fs from "node:fs";
const W = "/home/user/wt-1522/suppliers/";
const { TEMPLATES } = await import(W + "ocr-sheets.mjs"); const G = await import(W + "ocr-sheets-gate.mjs");
const T = TEMPLATES.keypower, dir = process.argv[2], base = T.gate;
const recs = base.sheets.map((id) => JSON.parse(fs.readFileSync(`${dir}/${id}.json`, "utf8")));
const keys = T.blocks.flatMap((b) => b.rows.map((r) => r.key));
const miss = "chargeA@gt300 tank@gt300 engine@50-300 combustion@le50 ratedOut@le50 contRating@le50 fuelSys@gt300 coolantPlain@le50 coolAir@le50 coolAir@gt300 waterFlow@le50 ambLimit@gt300 coolantRatio@gt300 fanKw@gt300 coolDesign@gt300 ip@le50 ip@50-300 ip@gt300".split(" ");
for (const m of miss) { const [k, g] = m.split("@"); const run = [...recs, ...recs].map((r) => structuredClone(r)).map((r) => { if (G.groupOf(r) === g && r.judge?.keep?.[k]) delete r.judge.keep[k]; return r; });
  const x = G.fillCheck(run, T, base)[k]; const y = x.groups[g]; console.log(m.padEnd(22), "baseline", JSON.stringify(base.groups[k][g]), "| group:", y ? `sheets ${y.sheets} n ${y.n} expect ${y.expect} sd ${y.sd} limit ${y.limit}` : "none", "| run n", x.n, "expect", x.expect, "limit", x.limit, x.verdict ?? ""); }

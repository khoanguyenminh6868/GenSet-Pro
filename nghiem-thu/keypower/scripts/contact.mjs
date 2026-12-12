import fs from "node:fs"; import { execFileSync as x } from "node:child_process"; import { readPgm, savePng, grid } from "./png.mjs";
const T = JSON.parse(fs.readFileSync("trial.json")); const P = { 1: [], 2: [] };
for (const m of T) { const f = `trial/${m.p}.pdf`, i = x("pdfinfo", [f]).toString(), t = x("pdftotext", [f, "-"]).toString().trim().length; console.log(m.p, m.make, i.match(/Pages:\s*(\d+)/)[1], i.match(/Page size:\s*(.*)/)[1], "chữ", t, fs.statSync(f).size >> 20, "MB"); for (const p of [1, 2]) { x("pdftoppm", ["-r", "28", "-gray", "-singlefile", "-f", p, "-l", p, f, `trial/${m.p}-${p}`]); P[p].push(readPgm(`trial/${m.p}-${p}.pgm`)); } }
savePng("c1.png", grid(P[1], 9)); savePng("c2.png", grid(P[2], 9));

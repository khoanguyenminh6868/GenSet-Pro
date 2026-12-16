// sinh mục ngoại lệ chấm hàng nghìn: mọi dòng model (hoặc dòng gộp) có ô "d.ddd" của 2 catalogue, kèm dòng diesel + dòng "n.a." sau
import fs from "node:fs";
const D = "/tmp/claude-0/s/573107770276/scratchpad/gm/text/";
const cells = (l) => l.trim().replace(/^\|/, "").split("|").map((c) => c.trim());
const TH = /^\d{1,3}\.\d{3}$/;
const out = [];
for (const [file, n] of [["GENMAC_CG50Hz-Industrial", 50], ["GENMAC_CG60Hz-Industrial", 60]]) {
  const L = fs.readFileSync(D + file + ".txt", "utf8").split("\n").map((l) => l.trim());
  for (let i = 0; i < L.length; i++) {
    const c = cells(L[i]);
    if (!L[i].startsWith("|") || !c.some((x) => TH.test(x) || /^\d{1,3}\.\d{3} \d{1,3}\.\d{3}$/.test(x))) continue;
    if (/^\| [Dd]iesel/.test(L[i])) continue;
    const lines = [L[i]];
    let first = c, second;
    const k = c.findIndex((x) => /^\d{4} [Dd]iesel$/.test(x));
    if (k >= 0) { first = c.slice(0, k + 1); second = c.slice(k + 1); lines.length = 1; first[k] = first[k].split(" ")[0]; second = [c[k].split(" ")[1], ...second]; }
    else if (/^\| [Dd]iesel \|/.test(L[i + 1] || "")) { lines.push(L[i + 1]); second = cells(L[i + 1]); if (/^(\| )?n\.a\./.test(L[i + 2] || "")) { lines.push(L[i + 2]); second = [...second, ...cells(L[i + 2])]; } }
    else { console.error("không có dòng sau:", L[i]); continue; }
    // model gãy hai ô: "ZEUS | GU1001CO"
    if (!/\d/.test(first[0]) && /\d/.test(first[1])) first = [`${first[0]} ${first[1]}`, ...first.slice(2)];
    // ô gộp "1.002 1.253"
    first = first.flatMap((x) => (/^\d{1,3}(\.\d{3})? \d{1,3}(\.\d{3})?$/.test(x) ? x.split(" ") : [x]));
    const w = [...first.map((x) => (TH.test(x) ? x.replace(".", "") : x)), ...second];
    out.push({ file, lines, cells: w, row: i + 1 });
  }
}
for (const o of out) console.log(`${o.file.includes("50") ? 50 : 60}\t${o.row}\t${o.cells.length}\t| ${o.cells.join(" | ")}\t${o.lines.join(" ⏎ ")}`);
fs.writeFileSync("/tmp/claude-0/s/573107770276/scratchpad/gm/thousands.json", JSON.stringify(out, null, 1));

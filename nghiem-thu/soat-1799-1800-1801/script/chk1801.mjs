// Soát #1801: parse chữ -layout trang 05 / 07 / 10 theo vị trí cột (trái / phải), so với bảng + bản ghi của PR.
import fs from "node:fs";
const S = "/tmp/claude-0/s/941513275904/scratchpad/";
const A = S + "anh/senci-202504287584/";
const pages = [["05", "DCEC"], ["07", "YUCHAI"], ["10", "SDEC"]];
const MODEL = /^SC\d+[A-Z]{3}$/;
const out = {};
for (const [p, mk] of pages) {
  const lines = fs.readFileSync(A + `t-${p}.txt`, "utf8").split("\n");
  const W = lines.map((l) => [...l.matchAll(/\S+/g)].map((m) => ({ s: m[0], at: m.index })));
  const rightModelAt = W.flatMap((ws) => ws.filter((w) => MODEL.test(w.s) && w.at > 100).map((w) => w.at));
  const leftModelMax = Math.max(...W.flatMap((ws) => ws.filter((w) => MODEL.test(w.s) && w.at < 60).map((w) => w.at)));
  const split = Math.min(...rightModelAt) - 2;
  const rows = { L: [], R: [], odd: [] };
  lines.forEach((l, i) => {
    for (const side of ["L", "R"]) {
      const ws = W[i].filter((w) => (side === "L" ? w.at < split : w.at >= split));
      if (!ws.length || !MODEL.test(ws[0].s)) continue;
      // 11 ô: model, vỏ, ESP, PRP, engine (có thể có khoảng trắng), cyl, disp, dimO, wtO, dimS (có thể "20ft container"), wtS
      const w = ws.map((x) => x.s);
      if (!MODEL.test(w[1])) { rows.odd.push([i + 1, side, "ô 2 không phải model", w.join(" ").slice(0, 140)]); continue; }
      rows.L.length; rows[side].push({ ln: i + 1, w, at: ws[0].at });
    }
  });
  out[p] = rows;
  console.log(`p${p} ${mk}: split ${split} (model trái max col ${leftModelMax}); trái ${rows.L.length}, phải ${rows.R.length}, lạ ${rows.odd.length}`);
  rows.odd.forEach((o) => console.log("   lạ", o.join(" ")));
}
fs.writeFileSync(S + "out/senci-pdf-words.json", JSON.stringify(out));

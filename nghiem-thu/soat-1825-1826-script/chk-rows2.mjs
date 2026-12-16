// Soát độc lập v2: mỗi dòng bảng MỚI của sources/{saonon,senci}/<n>.md = các ô lấy từ 1..K dòng LIÊN TIẾP của chữ PDF (gốc), theo
// đúng hoán vị cột mà các dòng CŨ của cùng tệp dùng (học từ dòng cũ ghép với đúng một dòng PDF). Báo mọi dòng không khớp.
import fs from "node:fs"; import path from "node:path";
const [base, head] = process.argv.slice(2);
const SEP = "\n--- Toàn bộ chữ của PDF ---\n";
const cells = l => l.split("|").map(s => s.trim()).filter(s => s !== "");
let totalNew = 0, bad = 0, okN = 0;
const out = [];
for (const sup of ["saonon", "senci"]) {
  const dir = path.join(head, "suppliers/sources", sup);
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".md")).sort()) {
    const bp = path.join(base, "suppliers/sources", sup, f);
    if (!fs.existsSync(bp)) continue;
    const H = fs.readFileSync(path.join(dir, f), "utf8"), B = fs.readFileSync(bp, "utf8");
    if (H === B) continue;
    const [hTab, hTxt] = H.split(SEP), [bTab, bTxt] = B.split(SEP);
    if (hTxt !== bTxt) console.log("!! chữ PDF khác", sup, f);
    const hs = new Set(hTab.split("\n")), bs = new Set(bTab.split("\n"));
    const added = hTab.split("\n").filter(l => l.startsWith("|") && !bs.has(l));
    const oldRows = bTab.split("\n").filter(l => l.startsWith("|"));
    const P = bTxt.split("\n").filter(l => l.startsWith("|")).map(cells);
    // học hoán vị: nhóm theo (độ dài dòng bảng, số ô dòng PDF)
    const groups = new Map();
    for (const r of oldRows) {
      const rc = cells(r); if (rc.length < 8) continue;
      const cand = P.filter(L => L.length >= rc.length && (() => { const m = new Map(); L.forEach(x => m.set(x, (m.get(x) || 0) + 1)); return rc.every(x => { const n = m.get(x) || 0; if (!n) return false; m.set(x, n - 1); return true; }); })());
      if (cand.length < 1) continue;
      for (const L of cand) {
        const key = rc.length + "/" + L.length;
        const poss = rc.map(x => L.map((y, i) => y === x ? i : -1).filter(i => i >= 0));
        if (!groups.has(key)) groups.set(key, { n: 0, poss: rc.map(() => null) });
        const g = groups.get(key); g.n++;
        g.poss = g.poss.map((cur, j) => cur === null ? new Set(poss[j]) : new Set(poss[j].filter(i => cur.has(i))));
      }
    }
    const maps = new Map();
    for (const [k, g] of groups) if (g.n >= 3 && g.poss.every(s => s.size === 1)) { const [a, b] = k.split("/").map(Number); if (!maps.has(a)) maps.set(a, []); maps.get(a).push({ N: b, mp: g.poss.map(s => [...s][0]) }); }
    for (const l of added) {
      totalNew++;
      const rc = cells(l);
      let found = null;
      outer: for (let i = 0; i < P.length; i++) {
        let W = [];
        for (let k = 1; k <= 6 && i + k <= P.length; k++) {
          W = W.concat(P[i + k - 1]);
          const first = P[i].length, last = P[i + k - 1].length;
          for (const {N, mp} of maps.get(rc.length) || []) for (let o = 0; o < first && o + N <= W.length; o++) {
            if (o + N <= W.length - last && k > 1) continue; // dòng cuối phải có ô của dòng này
            const w = W.slice(o, o + N);
            if (mp.every((p, j) => w[p] === rc[j])) { found = { i, k, o, nW: N }; break outer; }
          }
        }
      }
      if (found) { okN++; out.push(["OK", sup, f, found.k + "dòng", "bỏ " + found.o + " ô đầu", l.slice(0, 90)].join("\t")); }
      else { bad++; out.push(["KHÔNG", sup, f, "", "", l.slice(0, 140)].join("\t")); }
    }
    console.log(sup, f, "mapping", [...maps.keys()].join(","), "added", added.length);
  }
}
console.log(out.join("\n"));
console.log("tổng dòng mới", totalNew, "khớp", okN, "không khớp", bad);

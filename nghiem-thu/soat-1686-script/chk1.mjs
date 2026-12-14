// Soát độc lập #1686: so từng ô 35 dòng mới (n4016–4024) với chữ OCR trong sources/koten-power/<n>.md
import fs from "node:fs";
const S = process.argv[2];
const after = JSON.parse(fs.readFileSync(`${S}/after.json`, "utf8"));
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const nodot = (s) => String(s).toLowerCase().replace(/[.\s]/g, "");
const out = [];
for (const t of after.specTables.filter((x) => x.n >= 4016 && x.n <= 4024)) {
  const md = fs.readFileSync(`${S}/src/${t.n}.md`, "utf8");
  const secs = [...md.split(/^--- Chữ OCR lượt /m).slice(1)].map((b) => {
    const m = b.match(/^(\w) trang (\d+)/);
    return { pass: m[1], page: +m[2], lines: b.split("\n").slice(1) };
  });
  t.rows.forEach((row, ri) => {
    const c = row.split("|").slice(1, -1).map((x) => x.trim());
    // c: model,pkW,pkVA,skW,skVA,engine,cyl,disp,gov
    const [g, pk, pv, sk, sv, eng, cyl, disp, gov] = c;
    const hits = [];
    for (const s of secs) {
      for (const ln of s.lines) {
        const toks = ln.split(/[\s|]+/).filter(Boolean);
        // tìm dãy 4 số liên tiếp = pk pv sk sv (cho phép dấu chấm bị mất / thập phân)
        for (let i = 0; i + 3 < toks.length; i++) {
          if (nodot(toks[i]) === nodot(pk) && nodot(toks[i + 1]) === nodot(pv) && nodot(toks[i + 2]) === nodot(sk) && nodot(toks[i + 3]) === nodot(sv)) {
            hits.push({ pass: s.pass, page: s.page, toks, i, ln });
            break;
          }
        }
      }
    }
    const rec = { n: t.n, ri, g, pk, pv, sk, sv, eng, cyl, disp, gov, passesPower: [...new Set(hits.map((h) => h.pass))].join(""), nHits: hits.length };
    // mã tổ máy khớp (norm; O→0, S→5 ở phần số) trong cùng dòng
    const gn = norm(g).replace(/o/g, "0").replace(/s/g, "5").replace(/i/g, "1").replace(/l/g, "1");
    let gm = 0, em = 0, cm = 0, dm = 0, vm = 0;
    for (const h of hits) {
      const lineN = norm(h.ln).replace(/o/g, "0").replace(/s/g, "5").replace(/i/g, "1").replace(/l/g, "1");
      if (lineN.includes(gn)) gm++;
      const after4 = h.toks.slice(h.i + 4).join(" ");
      if (nodot(after4).includes(nodot(eng))) em++;
      if (cyl && new RegExp(`(^|\\s)${cyl}(\\s|\\|)`, "i").test(" " + after4 + " ")) cm++;
      if (disp && nodot(after4).includes(nodot(disp))) dm++;
      if (gov && after4.toLowerCase().includes(gov.toLowerCase().slice(0, 3))) vm++;
    }
    Object.assign(rec, { gHit: gm, eHit: em, cylHit: cm, dispHit: dm, govHit: vm });
    out.push(rec);
  });
}
console.log(["n", "ri", "model", "pk", "pv", "sk", "sv", "engine", "cyl", "disp", "gov", "passes(power)", "nHits", "model", "engine", "cyl", "disp", "gov"].join("\t"));
for (const r of out) console.log([r.n, r.ri, r.g, r.pk, r.pv, r.sk, r.sv, r.eng, r.cyl, r.disp, r.gov, r.passesPower, r.nHits, r.gHit, r.eHit, r.cylHit, r.dispHit, r.govHit].join("\t"));

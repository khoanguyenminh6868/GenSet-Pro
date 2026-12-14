// 243 ô thêm vào 91 dòng OCR cũ: đúng dòng, đúng cột, mã động cơ khớp, không đè ô cũ
import fs from "node:fs";
const S = process.argv[2];
const before = JSON.parse(fs.readFileSync(`${S}/before.json`, "utf8"));
const after = JSON.parse(fs.readFileSync(`${S}/after.json`, "utf8"));
const nodot = (s) => String(s).toLowerCase().replace(/[.\s]/g, "");
const cells = (r) => r.split("|").slice(1, -1).map((x) => x.trim());
const tot = { rows: 0, cyl: 0, disp: 0, gov: 0, oldChanged: 0, notFound: 0, cylBad: 0, dispBad: 0, govBad: 0, engMiss: 0, ambiguous: 0 };
const detail = [];
const added = [];
for (const n of [4003, 4004, 4005, 4006, 4007, 4008, 4013]) {
  const tb = before.specTables.find((x) => x.n === n), ta = after.specTables.find((x) => x.n === n);
  if (tb.rows.length !== ta.rows.length) { console.log("SỐ DÒNG ĐỔI", n, tb.rows.length, ta.rows.length); }
  if (tb.title !== ta.title) console.log("TIÊU ĐỀ ĐỔI", n, tb.title, "→", ta.title);
  const md = fs.readFileSync(`${S}/src/${n}.md`, "utf8");
  const secs = md.split(/^--- Chữ OCR lượt /m).slice(1).map((b) => ({ id: b.match(/^(\w) trang (\d+)/).slice(1, 3).join(""), lines: b.split("\n").slice(1) }));
  tb.rows.forEach((rb, i) => {
    const cb = cells(rb), ca = cells(ta.rows[i]);
    tot.rows++;
    // ô cũ không đổi (6 ô đầu + ô 7 nếu có)
    for (let k = 0; k < cb.length; k++) if (cb[k] !== ca[k]) { tot.oldChanged++; detail.push(`ĐỔI Ô CŨ n${n} r${i} c${k}: "${cb[k]}" → "${ca[k]}"`); }
    if (ca.length !== 10) detail.push(`n${n} r${i} số ô ${ca.length}`);
    const [g, pk, pv, sk, sv, eng] = ca;
    const [cyl, disp, gov] = ca.slice(7, 10);
    // ô cũ ở vị trí 7..9 (nếu cũ đã có)
    for (let k = 7; k < cb.length; k++) if (cb[k]) detail.push(`ô cũ cột ${k} có chữ n${n} r${i}`);
    // tìm dòng OCR theo 4 số công suất + mã động cơ
    const hits = [];
    for (const s of secs) for (const ln of s.lines) {
      const toks = ln.split(/[\s|]+/).filter(Boolean);
      for (let j = 0; j + 3 < toks.length; j++) {
        if (nodot(toks[j]) === nodot(pk) && nodot(toks[j + 1]) === nodot(pv) && nodot(toks[j + 2].replace(/[\]}]/g, "")) === nodot(sk) && nodot(toks[j + 3].replace(/[\]}]/g, "")) === nodot(sv)) {
          const rest = toks.slice(j + 4);
          const restS = rest.join(" ");
          // mã động cơ: token đầu sau 4 số (có thể bị tách)
          if (nodot(restS).includes(nodot(eng).slice(0, Math.max(5, nodot(eng).length - 1)))) hits.push({ pass: s.id, rest, restS, ln });
          break;
        }
      }
    }
    const passes = [...new Set(hits.map((h) => h.pass))].join("");
    // cột sau mã động cơ: [engine kW] cyl gov disp (cột Cyl, Gov, Disp theo thứ tự in)
    const tokOK = (v, getter) => hits.filter((h) => getter(h)).length;
    const cylOK = cyl ? tokOK(cyl, (h) => new RegExp(`(^|\\s)${cyl}(\\s|\\|)`, "i").test(` ${h.restS} `)) : -1;
    const dispOK = disp ? tokOK(disp, (h) => nodot(h.restS).includes(nodot(disp))) : -1;
    const govOK = gov ? tokOK(gov, (h) => h.restS.toLowerCase().includes(gov.toLowerCase().slice(0, 4))) : -1;
    if (cyl) tot.cyl++; if (disp) tot.disp++; if (gov) tot.gov++;
    if (!hits.length) { tot.notFound++; detail.push(`KHÔNG THẤY DÒNG OCR n${n} r${i} ${rb}`); }
    if (cyl && cylOK < 1) { tot.cylBad++; detail.push(`cyl lệch OCR n${n} r${i} ${g} cyl=${cyl} hits=${hits.length}`); }
    if (disp && dispOK < 1) { tot.dispBad++; detail.push(`disp lệch OCR n${n} r${i} ${g} disp=${disp} hits=${hits.length}`); }
    if (gov && govOK < 1) { tot.govBad++; detail.push(`gov lệch OCR n${n} r${i} ${g} gov=${gov} hits=${hits.length}`); }
    // cột không bị đổi chỗ: cyl phải là số nguyên ≤ 24 hoặc Vn; disp số thập phân; gov chữ
    if (cyl && !/^(V?\d{1,2})$/.test(cyl)) detail.push(`cyl lạ n${n} r${i} "${cyl}"`);
    if (disp && !/^\d+(\.\d+)?$/.test(disp)) detail.push(`disp lạ n${n} r${i} "${disp}"`);
    if (gov && !/^[A-Za-z]+$/.test(gov)) detail.push(`gov lạ n${n} r${i} "${gov}"`);
    added.push([n, i, g, eng, cyl, disp, gov, passes, hits.length, cylOK, dispOK, govOK].join("\t"));
  });
}
console.log(JSON.stringify(tot));
console.log(detail.join("\n"));
fs.writeFileSync(`${S}/chk4.tsv`, ["n\tr\tmodel\tengine\tcyl\tdisp\tgov\tpasses\thits\tcylOK\tdispOK\tgovOK", ...added].join("\n"));

import fs from "node:fs";
const out = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
let tot = [0, 0], twin = 0, byCode = 0, newEng = 0, wholeA = 0, wholeB = 0, noWholeA = 0, noWholeB = 0, same = 0;
const NO = /^Không có model NCC nào đạt/;
for (const r of out) {
  tot[0] += r.onA.length; tot[1] += r.onB.length;
  twin += r.onB.filter((c) => c.twin).length; byCode += r.onB.filter((c) => c.altByCode).length; newEng += r.onB.filter((c) => c.newEngine).length;
  wholeA += r.onA.filter((c) => c.whole).length; wholeB += r.onB.filter((c) => c.whole).length;
  noWholeA += r.notesA.some((n) => NO.test(n)); noWholeB += r.notesB.some((n) => NO.test(n));
  const eq = JSON.stringify([r.onA, r.notesA, r.probA]) === JSON.stringify([r.onB, r.notesB, r.probB]);
  if (eq) { same++; continue; }
  console.log(`\n=== ${r.id}  đầu vào ${r.inN}  main ${r.onA.length} → nhánh ${r.onB.length}  offSame=${r.offSame}`);
  const nA = r.onA.map((c) => c.n), nB = r.onB.map((c) => c.n);
  console.log(" main:", nA.map((n, i) => `#${i + 1} ${n} [${r.onA[i].s.join(",")}]`).join("\n       "));
  console.log(" nhánh:", r.onB.map((c, i) => `#${i + 1} ${c.n} [${c.s.join(",")}] in-alt=${c.inAlt}${c.whole ? " W" : ""}${c.lowCtl ? ` lowCtl=${c.lowCtl.model}${c.lowCtl.fromMaker ? "(hãng)" : ""}` : ""}${c.sheetBelow ? ` sheetBelow: ${c.sheetBelow}` : ""}${c.altSheet.length ? ` ALTSHEET×${c.altSheet.length}` : ""}`).join("\n        "));
  const nd = (a, b) => a.filter((x) => !b.includes(x));
  const pa = nd(r.probB, r.probA), pm = nd(r.probA, r.probB);
  if (pa.length) console.log(" + problems:", pa.join(" || "));
  if (pm.length) console.log(" - problems:", pm.join(" || "));
  const na = nd(r.notesB, r.notesA), nm = nd(r.notesA, r.notesB);
  if (na.length) console.log(" + notes:", na.join(" || "));
  if (nm.length) console.log(" - notes:", nm.join(" || "));
}
console.log(`\nTỔNG: giống ${same}/${out.length}; cấu hình ${tot[0]} → ${tot[1]}; nhánh: bản sao ${twin}, đầu phát code thêm ${byCode}, động cơ không có trong đầu vào ${newEng}; NCC trọn bộ ${wholeA} → ${wholeB}; "Không có model NCC nào đạt" ${noWholeA} → ${noWholeB} lượt; off khác ${out.filter((r) => !r.offSame).length}`);

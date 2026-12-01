// Soát từng giá trị "đọc tiếp sau cặp" (PR): ô của giá trị phải ở đúng độ lệch so với ô hành trình như tiêu đề của nó so với
// tiêu đề hành trình (dòng tiêu đề đầu), và chữ ô = giá trị. node past.mjs <pr> <doi.tsv>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [B, DOI] = process.argv.slice(2);
const { loadSide, records } = await import(pathToFileURL(path.join(B, "suppliers/spec-diff.mjs")).href);
const sb = loadSide(B), rb = records(sb), sup = new Map(sb.S.map((s) => [s.id, s]));
const cellsOf = (line) => String(line || "").split("|").slice(1, -1).map((x) => x.trim());
const rows = fs.readFileSync(DOI, "utf8").split("\n").slice(1).map((l) => l.split("\t")).filter((r) => r[0] === "R" && r[4] === "thêm" && !["bore", "cyl"].includes(r[5]));
const out = [], cnt = {};
for (const r of rows) {
  const o = rb.get(r[1]), t = sup.get(o.supplierId).specTables[o.table];
  const sp = o.specs.find((x) => x.key === r[5]);
  const bs = o.specs.find((x) => x.key === "bore" && x.joinedCells?.length === 2);
  const cells = cellsOf(o.line), h0 = cellsOf(t.header?.[0] || "");
  let verdict = "", detail = "";
  if (!bs) verdict = "KHÔNG CÓ CẶP";
  else {
    const pos = cells.findIndex((c, i) => c === bs.joinedCells[0] && cells[i + 1] === bs.joinedCells[1]);
    const ts = h0.findIndex((x) => /stroke|storke|行程/i.test(x) && !/bore/i.test(x)), tl = h0.indexOf(sp.label);
    if (pos < 0 || ts < 0 || tl < 0) verdict = `XEM (pos ${pos} ts ${ts} tl ${tl})`;
    else {
      const at = pos + 1 + (tl - ts);
      // Cột sau "Prime/Standby (KW|KVA)" đã nằm TRƯỚC ô hành trình nên độ lệch sau hành trình là 1 ô / 1 tiêu đề.
      verdict = cells[at] === String(sp.value) ? "đúng ô" : `SAI Ô (ô ${at} = ${cells[at]})`;
      detail = `ô ${at}; tiêu đề ${tl} "${h0[tl]}"`;
    }
  }
  cnt[`${o.supplierId}|${r[5]}|${verdict}`] = (cnt[`${o.supplierId}|${r[5]}|${verdict}`] || 0) + 1;
  out.push([o.supplierId, o.n, o.genset ?? "", o.model, r[5], sp.value, sp.label, verdict, detail, o.line].join("\t"));
}
fs.writeFileSync(path.join(path.dirname(DOI), "past-o.tsv"), out.join("\n"));
console.log(JSON.stringify(cnt, null, 1), rows.length);

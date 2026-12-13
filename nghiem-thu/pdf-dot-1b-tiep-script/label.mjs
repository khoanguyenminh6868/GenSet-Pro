// node label.mjs <wt> <id> — mọi thông số bản ghi tờ: nhãn và giá trị cùng một dòng của tờ (nhãn là một ô, giá trị là ô ngay sau
// nhãn, hoặc ô sau + dòng kế khi đơn vị xuống dòng); bản vỏ / trần: ô theo thứ tự cột OPEN | SILENT. Công suất: dòng "| Power | kW/kVA |".
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const cells = (l) => l.replace(/^\|\s*/, "").split(/\s*\|\s*/);
let n = 0, bad = [];
for (const o of C.fromSupplier(S).filter((o) => C.isSheetNo(+o.n))) {
  const L = fs.readFileSync(path.join(wt, "suppliers", "sources", id, `${o.n}.md`), "utf8").split("\n").map((l) => l.trim());
  for (const sp of [...(o.specs || []), ...(o.encSpecs || [])]) {
    n++;
    const ok = L.some((l, i) => {
      const c = cells(l), j = c.indexOf(sp.label);
      if (j < 0) return false;
      if (sp.build === "open" || sp.build === "enclosed") return c[sp.build === "open" ? j + 2 : j + 3] === sp.value && c[j + 1] === sp.unitCell;
      if (sp.unitCell && c[j + 1] === { rpm: "r.p.m.", V: "V" }[sp.unitCell]) return c[j + 2] === sp.value;
      return c[j + 1] === sp.value || `${c[j + 1]} ${L[i + 1]}` === sp.value;
    });
    if (!ok) bad.push(`${o.n} ${o.genset} ${sp.key} ${sp.label} = ${sp.value}`);
  }
  // power: PRP cell first, ESP second
  if (o.power) {
    n++;
    const l = L.find((x) => /^\| Power \| kW\/kVA \| /.test(x)), c = cells(l || "").slice(2).join(" ").split(" ");
    const f = (p, x) => !p || x.replace(/\.$/, "") === `${p.kW}/${p.kVA}`;
    if (!(f(o.power.prime, c[0]) && f(o.power.standby, c[1]))) bad.push(`${o.n} ${o.genset} power ${JSON.stringify(o.power)} / ${l}`);
  }
}
console.log(`${id}: ${n} giá trị so nhãn / cột; sai ${bad.length}`);
for (const b of bad.slice(0, 20)) console.log("  ", b);

// node sheetlabel.mjs <wt> <id> : kiểm nhãn tờ (mã riêng): mọi giá trị của bản ghi tờ nằm trên MỘT dòng của chữ tờ đã lưu cùng
// với nhãn của nó (ô nhãn kề trước ô giá trị, hoặc dòng nhãn ngay trên dòng giá trị); công suất: dòng có "Prime"/"Standby" + số kW + kVA;
// tổ máy / động cơ / đầu phát: dòng có nhãn Model / Engine / Alternator / Manufactur(e|er) + mã.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, id] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const isSheet = (n) => n >= 1001 && n <= 1999;
const cells = (l) => (l.startsWith("|") ? l.replace(/^\|/, "").split("|").map((c) => c.trim()) : [l.trim()]);
const T = new Map(S.specTables.filter((t) => isSheet(t.n)).map((t) => [t.n, fs.readFileSync(path.join(wt, "suppliers", "sources", id, `${t.n}.md`), "utf8").split("\n").map((l) => l.trim())]));
let vals = 0; const bad = [];
const near = (L, test) => L.some((l, i) => test(l, cells(l), L[i - 1] || ""));
for (const o of C.fromSupplier(S).filter((o) => isSheet(o.n))) {
  const L = T.get(o.n);
  const chk = (what, test) => { vals++; if (!near(L, test)) bad.push(`${o.n} ${o.genset} ${o.kind} ${what}`); };
  chk(`genset ${o.genset}`, (l, c) => c.some((x) => x === o.genset || x.endsWith(" " + o.genset) || x === `${o.genset} Technical Data`) || l === `${o.genset} Technical Data`);
  chk(`model ${o.model}`, (l, c) => { const j = c.findIndex((x) => x === o.model || x.endsWith(" " + o.model) || x.endsWith("/" + o.model) || x === "Full name: " + o.model); return j > 0 && /engine|alternator|model|manufactur|technology alternator/i.test(c.slice(0, j).join(" ")); });
  for (const [lv, p] of Object.entries(o.power || {})) chk(`${lv} ${p.kW}/${p.kVA}`, (l, c) => { const j = c.findIndex((x) => new RegExp(`^${lv}`, "i").test(x)); return j >= 0 && new RegExp(`^${p.kW}\\s*kW\\s*/\\s*${p.kVA}\\s*kVA$`, "i").test(c[j + 1] || ""); });
  for (const sp of [...(o.specs || []), ...(o.encSpecs || [])]) chk(`${sp.key}=${sp.value} (${sp.label})`, (l, c, prev) => {
    const j = c.findIndex((x) => x === sp.value || x.endsWith(sp.value) || x.includes(sp.value));
    if (j < 0) return false;
    const lab = sp.label.replace(/ (Open frame|Silent with Canopy|Silent)$/, "");
    return c.slice(0, j + 1).join(" | ").includes(lab.split(" ")[0]) || prev.includes(lab.split(" ")[0]) || (sp.key === "controller" && /Controller/.test(l));
  });
}
console.log(`${id}: ${vals} giá trị so nhãn; sai ${bad.length}`); for (const b of bad.slice(0, 30)) console.log("  ", b);

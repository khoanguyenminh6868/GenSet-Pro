// mỗi cặp (catalogue, động cơ, xi lanh, cm3) của genmac ↔ doc động cơ bản chuẩn (std-main): dung tích / xi lanh của tờ hãng (maker)
// và của NCC khác (bỏ genmac). Quyết: cm3 đọc được khi số / 1000 khớp tờ hãng đến độ làm tròn (roundCompat), không có tờ hãng
// thì khớp giá trị nhiều NCC nhất (≥ 2 NCC khác genmac, không giá trị nào khác ngang số NCC).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = "/home/user/wt-genmac", G = "/tmp/claude-0/s/573107770276/scratchpad/gm";
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "spec-std.js"]) await import(pathToFileURL(path.join(R, "web", f)).href);
const C = globalThis.GenbidCatalog, STD = globalThis.GenbidSpecStd;
const dir = path.join(G, process.argv[2] || "std-main");
const docs = new Map();
for (const f of fs.readdirSync(dir).filter((x) => x.startsWith("engine-"))) { const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); docs.set(d.key, d); }
const rows = fs.readFileSync(path.join(G, "tab-b.tsv"), "utf8").trim().split("\n").map((l) => l.split("\t"));
const out = [], seen = new Set();
const rc = (a, b) => STD.roundCompat(a, b);
// tờ hãng trong repo mà bản chuẩn không đọc (đọc tay, đúng mã): john-deere-power n2001 (bảng "Dual frequency": "M 2.9L 3 cyl.
// 3029HFG20 3029HFU20", "M 4.5L 4cyl. 4045HFG20 4045HFU20", "M 6.8L 6cyl. 6068HFG20 6068HFU20"); fpt-industrial n1001 ("| NEF45TM3 | 4L/TAA
// | M | 4,5 |": xi lanh trước "L/", dung tích lít phẩy thập phân)
const MANUAL = {};
for (const [k, L, z] of [["3029DFU20", 2.9, 3], ["3029TFU20", 2.9, 3], ["3029HFU20", 2.9, 3], ["4045TFU20", 4.5, 4], ["4045HFU20", 4.5, 4], ["6068HFU20", 6.8, 6]]) MANUAL[C.keyOf(k)] = { L, z, src: "john-deere-power n2001" };
{
  const t = fs.readFileSync(path.join(R, "suppliers/sources/fpt-industrial/1001.md"), "utf8");
  for (const m of t.matchAll(/^\| (S8000AM1|NEF\w+|CURSOR\w+)\s*\|? ?(\d)L\/[A-Z/-]+ \| \w+ \| (\d+),(\d) \|/gm)) MANUAL[C.keyOf(m[1])] ||= { L: +`${m[3]}.${m[4]}`, z: +m[2], src: "fpt-industrial n1001" };
}
for (const [n, title, row] of rows) {
  const c = row.replace(/^\|\s*/, "").split(" | ");
  const [eng, cyl, cm] = n === "5001" ? [c[3], c[5], c[6]] : [c[5], c[6], c[7]];
  const id = `${n}|${eng}|${cyl}|${cm}`;
  if (seen.has(id)) continue;
  seen.add(id);
  const d = docs.get(C.keyOf(eng));
  const items = (k) => (d?.fields?.[k] || []).map((x) => ({ v: x.value, ids: (x.ids || []).filter((i) => i !== "genmac"), maker: !!x.maker, ext: x.ext || [] }));
  const disp = items("displacement").filter((x) => typeof x.v === "number"), cyls = items("cylinders");
  const L = +cm / 1000;
  const mk = disp.filter((x) => x.maker && x.ext.length), mkc = cyls.filter((x) => x.maker && x.ext.length);
  const others = disp.filter((x) => x.ids.length).sort((a, b) => b.ids.length - a.ids.length);
  let verdict, why;
  const man = MANUAL[C.keyOf(eng)];
  if (!/^\d{3,6}$/.test(cm)) { verdict = "bo"; why = "ô không là số"; }
  else if (man) { verdict = rc(L, man.L) ? "doc" : "bo"; why = `tờ hãng ${man.L} L, ${man.z} xl [${man.src}]`; }
  else if (mk.length) {
    const ok = mk.some((x) => rc(L, x.v)), bad = mk.some((x) => !rc(L, x.v));
    verdict = ok && !bad ? "doc" : "bo"; why = `tờ hãng ${mk.map((x) => `${x.v} [${x.ext.join(",")}]`).join(" / ")}`;
  } else if (others.length) {
    const sup = new Set(others.filter((x) => rc(L, x.v)).flatMap((x) => x.ids)), opp = new Set(others.filter((x) => !rc(L, x.v)).flatMap((x) => x.ids).filter((i) => !sup.has(i)));
    verdict = sup.size >= 2 && sup.size >= 3 * opp.size ? "doc" : "bo"; why = `NCC ${others.map((x) => `${x.v}×${x.ids.length}`).join(" ")} (khớp ${sup.size}, khác ${opp.size})`;
  } else { verdict = "bo"; why = "không nguồn khác"; }
  const cyw = `${mkc.length ? `tờ hãng xl ${mkc.map((x) => `${x.v} [${x.ext.join(",")}]`).join(" / ")}; ` : ""}NCC xl ${cyls.filter((x) => x.ids.length).map((x) => `${x.v}×${x.ids.length}`).join(" ")}`;
  out.push([n, title.replace(/^khối \d+: /, "").replace(/ \((50|60)Hz\)$/, "").replace(/ Motore? /, " "), eng, cyl, cm, verdict, why, cyw].join("\t"));
}
fs.writeFileSync(path.join(G, "cm3-judge.tsv"), out.join("\n") + "\n");
console.log(out.join("\n"));

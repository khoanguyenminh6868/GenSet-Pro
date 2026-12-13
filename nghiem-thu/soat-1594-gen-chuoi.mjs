import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const P = require(process.argv[2] + "/wt94d/bot/genbid-hsmt/sync-pure.js");
const O = require(process.argv[2] + "/wtbase/bot/genbid-hsmt/sync-pure.js");
const kv = (t) => P.histWideConfigOf(t.join("\n"), "x").kvas.map((p) => p.v + p.u).join(",");
console.log("số lẻ TRƯỚC công suất chính:", kv(["Máy phát điện diesel", "Tủ rack 4 kW", "Công suất liên tục 500 kVA"]));
console.log("quạt trước:", kv(["Máy phát điện diesel", "Quạt làm mát 1,5 kW", "Công suất liên tục 500 kVA"]));
// 1) strict: histCfgPick + histArchivePick (wide=false) so với main
import fs from "node:fs";
const names = [...fs.readFileSync(import.meta.dirname + "/names.mjs", "utf8").matchAll(/\["([^"]+)", "/g)].map((m) => m[1]);
let rnd = 777; const r = () => (rnd = (rnd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const forms = [(s) => s, (s) => s.normalize("NFD")];
const oldPick = (files) => files.filter((x) => O.CFG_FILE_RE.test(x.name.normalize("NFC")) && !O.CFG_SKIP_RE.test(x.name.normalize("NFC"))).slice(0, 2);
let withStrict = 0, d1 = 0, aw = 0, ad = 0, aw2 = 0, ad2 = 0;
for (let i = 0; i < 30000; i++) {
  const k = 1 + Math.floor(r() * 10), files = [];
  for (let j = 0; j < k; j++) files.push({ id: j, name: forms[r() < 0.3 ? 1 : 0](names[Math.floor(r() * names.length)]) });
  const o = oldPick(files);
  if (o.length) { withStrict++; if (JSON.stringify(o) !== JSON.stringify(P.histCfgPick(files, { hasReq: r() < 0.5 }))) d1++; }
  const arc = files.map((f) => "C:\\t\\" + f.name);
  const hasCh5 = arc.some((x) => O.CFG_FILE_RE.test(x.split("\\").pop())), hasCh5N = arc.some((x) => O.CFG_FILE_RE.test(x.split("\\").pop().normalize("NFC")));
  for (const focus of [false, true]) {
    const oa = O.histArchivePick(arc, { focus }), na = P.histArchivePick(arc, { focus });
    if (JSON.stringify(oa) !== JSON.stringify(na)) ad++; aw++;
    if (hasCh5N) { const nw = P.histArchivePick(arc, { focus, wide: true }); aw2++; if (JSON.stringify(oa) !== JSON.stringify(nw)) ad2++; }
  }
}
console.log({ withStrictLists: withStrict, histCfgPickDiff: d1, archivePicks: aw, archiveDiff_wideOff: ad, archivePicksWithCh5_NFCmatch: aw2, archiveDiff_wideOn_with_Ch5: ad2 });

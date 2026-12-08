// Quét bằng chứng hãng cho model "(chưa rõ hãng)". node scan.mjs <repo> <ds-e.tsv> <ds-a.tsv> <out.json>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [REPO, DSE, DSA, OUT] = process.argv.slice(2);
await import(pathToFileURL(path.join(REPO, "web", "catalog.js")).href);
const CAT = globalThis.GenbidCatalog;
const dir = path.join(REPO, "suppliers", "cn");
const sups = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const byId = new Map(sups.map((s) => [s.id, s]));
const built = CAT.build(sups);
const keyOf = CAT.keyOf;

// Danh sách
const readList = (f, part) => fs.readFileSync(f, "utf8").trim().split("\n").slice(1).map((l) => l.split("\t"))
  .filter((c) => c[3] === "(chưa rõ hãng)").map((c) => ({ part, model: c[1], key: c[2], so_ncc: +c[5], ids: c[7].split(",") }));
const list = [...readList(DSE, "engine"), ...readList(DSA, "alternator")];
const want = new Map(list.map((x) => [`${x.part}|${x.key}`, x]));

// Hãng: danh sách của catalog + hãng ngoài danh sách (chỉ để GHI bằng chứng; chữ phải đứng riêng).
const ENG_EXTRA = [
  [/\bhuafeng\b|华丰/i, "Huafeng"], [/\blaidong\b|莱动/i, "Laidong"], [/\bjiangdong\b|江动/i, "Jiangdong"],
  [/\byunnei\b|云内/i, "Yunnei"], [/\bkipor\b|开普/i, "Kipor"], [/\bbeinei\b|北内/i, "Beinei"], [/\byangchai\b|扬柴/i, "Yangchai"],
  [/\bhatz\b/i, "Hatz"], [/\blombardini\b/i, "Lombardini"], [/\bbriggs\b/i, "Briggs & Stratton"], [/\bloncin\b|隆鑫/i, "Loncin"],
  [/\bzongshen\b|宗申/i, "Zongshen"], [/\blifan\b|力帆/i, "Lifan"], [/\bjcb\b/i, "JCB"], [/\bmahindra\b/i, "Mahindra"],
  [/\bkirloskar\b/i, "Kirloskar"], [/\bashok leyland\b/i, "Ashok Leyland"], [/\bmwm\b/i, "MWM"], [/\bjenbacher\b/i, "Jenbacher"],
  [/\bwartsila\b|wärtsilä/i, "Wartsila"], [/\bvm motori\b/i, "VM Motori"], [/\bfaw\b|一汽/i, "FAW"], [/\bdongfeng\b|东风/i, "Dongfeng"],
  [/\bjiangling\b|\bjmc\b|江铃/i, "JMC"], [/\bquanchai\b/i, "Quanchai"], [/\bweifang\s+diesel\b|潍坊柴油机/i, "Weifang Diesel"],
  [/\bchina\s+yuchai\b/i, "Yuchai"], [/\bsinotruk\b|\bhowo\b|重汽/i, "Sinotruk"], [/\bshenniu\b|神牛/i, "Shenniu"],
  [/\bfuan\b/i, "__FUAN"], [/\bgreaves\b/i, "Greaves"], [/\bsme\b/i, "__SME"], [/\bbaifa\b/i, "__BAIFA"],
  [/\bliyu\b/i, "__LIYU"], [/\bpsi\b/i, "PSI"], [/\bguascor\b/i, "Guascor"], [/\bmtu\b/i, "MTU"], [/\bsaic\b/i, "SAIC"],
  [/\bhyundai doosan\b/i, "Doosan"], [/\bkoop\b/i, "Koop"], [/\bfarymann\b/i, "Farymann"], [/\bruggerini\b/i, "Ruggerini"],
];
const ALT_EXTRA = [
  [/\bkaihua\b|凯华/i, "Kaihua"], [/\bshangyan\b|上鼎|上延/i, "Shangyan"], [/\bkwise\b/i, "Kwise"], [/\bfirstall\b/i, "Firstall"],
  [/\bngc\b/i, "NGC"], [/\bnidec\b/i, "Nidec"], [/\bnewage\b/i, "Newage"], [/\bstamford\b/i, "Stamford"], [/\blanding\b|兰电/i, "Landian"],
  [/\bsynchro\b/i, "Synchro"], [/\bsiemens\b/i, "Siemens"], [/\babb\b/i, "ABB"], [/\bwarner\b/i, "Warner"], [/\bmarelli\b/i, "Marelli"],
  [/\bmeccalte|mecc alte\b/i, "Mecc Alte"], [/\bfg\s*wilson\b/i, "FG Wilson"], [/\bcramaco\b/i, "Cramaco"], [/\bweg\b/i, "WEG"],
  [/\bsogga\b/i, "Sogga"], [/\bdaewoo\b/i, "Daewoo"], [/\bhyundai\b/i, "Hyundai"], [/\bfaraday\b/i, "Faraday"], [/\bkingway\b/i, "Kingway"],
  [/\bvoltgent\b/i, "Voltgent"], [/\bsmartgen\b/i, "__SMARTGEN"], [/\bperkins\b/i, "__PERKINS"],
];
const ENG = [...CAT.ENGINE_BRANDS ? CAT.ENGINE_BRANDS : [], ...ENG_EXTRA];
const ALT = [...CAT.ALT_BRANDS ? CAT.ALT_BRANDS : [], ...ALT_EXTRA];
console.error("ENGINE_BRANDS exported:", !!CAT.ENGINE_BRANDS, "ALT_BRANDS exported:", !!CAT.ALT_BRANDS);
const brandsIn = (text, lst) => [...new Set(lst.filter(([re]) => re.test(String(text || ""))).map(([, n]) => n))];

// Chỉ số token → key cho mọi tệp nguồn: n-gram 1..4 từ (tách theo | và khoảng trắng), keyOf → khoá danh sách
const keysE = new Set(list.filter((x) => x.part === "engine").map((x) => x.key));
const keysA = new Set(list.filter((x) => x.part === "alternator").map((x) => x.key));
const srcHits = new Map(); // part|key -> [{sid, n, line, cell}]
const srcDir = path.join(REPO, "suppliers", "sources");
let files = 0;
for (const sid of fs.readdirSync(srcDir)) {
  const d = path.join(srcDir, sid);
  if (!fs.statSync(d).isDirectory()) continue;
  for (const f of fs.readdirSync(d)) {
    if (!f.endsWith(".md")) continue;
    files++;
    const n = f.replace(/\.md$/, "");
    const lines = fs.readFileSync(path.join(d, f), "utf8").split("\n");
    lines.forEach((line, li) => {
      if (line.length > 3000) return;
      const cells = line.split("|").map((c) => c.trim()).filter(Boolean);
      const seen = new Set();
      for (const cell of cells) {
        const words = cell.split(/\s+/).filter(Boolean);
        for (let i = 0; i < words.length; i++) for (let j = i + 1; j <= Math.min(words.length, i + 4); j++) {
          const k = keyOf(words.slice(i, j).join(" "));
          if (k.length < 3) continue;
          for (const [part, set] of [["engine", keysE], ["alternator", keysA]]) {
            if (!set.has(k) || seen.has(part + k)) continue;
            seen.add(part + k);
            const pk = `${part}|${k}`;
            if (!srcHits.has(pk)) srcHits.set(pk, []);
            srcHits.get(pk).push({ sid, n, li: li + 1, line: line.slice(0, 600), cell, prev: words[i - 1] || "", next: words[j] || "" });
          }
        }
      }
    });
  }
}
console.error("files", files);
const titleOf = (sid, n) => {
  try {
    const t = fs.readFileSync(path.join(srcDir, sid, n + ".md"), "utf8").split("\n").slice(0, 6);
    return { url: (t[0] || "").replace(/^URL:\s*/, ""), title: t.slice(2).find((x) => x.trim()) || "" };
  } catch { return { url: "", title: "" }; }
};
const ROLE = { engine: "engine_maker", alternator: "alternator_maker" };
const out = [];
for (const x of list) {
  const e = (x.part === "engine" ? built.engines : built.alternators).find((y) => y.key === x.key);
  const lst = x.part === "engine" ? ENG : ALT;
  const ev = [];
  if (e) for (const u of e.uses) {
    const line = u.line || (u.lines?.rows || []).join(" ¶ ");
    const s = byId.get(u.supplierId);
    const row = brandsIn(u.line || "", lst), hdr = brandsIn((u.header || []).join(" "), lst), ttl = brandsIn(u.title || "", lst);
    ev.push({ kind: "use", sid: u.supplierId, n: u.n, table: u.table, row: u.row, line: u.line || "", lines: u.line ? null : (u.lines?.rows || []).slice(0, 40), headerRows: u.header || [], header: (u.header || []).join(" ").slice(0, 300), title: u.title || "", genset: u.genset || null, other: u.other || null, makes: u.makes || [],
      rowB: row, hdrB: hdr, ttlB: ttl, role: s?.role, fromLine: !!u.fromLine, sheet: u.sheet || null });
  }
  const hits = srcHits.get(`${x.part}|${x.key}`) || [];
  for (const h of hits) {
    const s = byId.get(h.sid);
    ev.push({ kind: "src", sid: h.sid, n: h.n, li: h.li, line: h.line, prev: h.prev, next: h.next, cellB: brandsIn(h.cell, lst), lineB: brandsIn(h.line, lst), role: s?.role || null, page: titleOf(h.sid, h.n) });
  }
  // productLines
  const pl = [];
  for (const s of sups) for (const p of s.productLines || []) {
    const ms = [...(p.engineModels || []), ...(p.alternatorModels || [])];
    if (ms.some((m) => keyOf(m) === x.key)) pl.push({ sid: s.id, series: p.series, engineMakes: p.engineMakes, alternatorMakes: p.alternatorMakes, src: p.src });
  }
  out.push({ ...x, inCat: !!e, catModel: e?.model, makesAll: e?.makesAll || [], conflict: e?.makeConflict || null, catMake: e?.make || null, ev, pl });
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.error("done", out.length, "inCat", out.filter((o) => o.inCat).length, "catMake now", out.filter((o) => o.catMake).length);

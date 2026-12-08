// Phân loại hãng cho model "(chưa rõ hãng)" từ scan.json. node classify.mjs <repo> <scan.json> <out.json>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [REPO, SCAN, OUT] = process.argv.slice(2);
await import(pathToFileURL(path.join(REPO, "web", "catalog.js")).href);
const CAT = globalThis.GenbidCatalog;
const keyOf = CAT.keyOf;
const dir = path.join(REPO, "suppliers", "cn");
const sups = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const byId = new Map(sups.map((s) => [s.id, s]));
const data = JSON.parse(fs.readFileSync(SCAN, "utf8"));

// Hãng ngoài danh sách catalog: chỉ ghi khi chữ đứng riêng, tên hãng thật (không tên NCC / thành phố).
const ENG_EXTRA = [
  [/(?<!weichai\s?|潍柴)(?:\bhuafeng\b|华丰)/i, "Huafeng"], [/\blaidong\b|莱动/i, "Laidong"], [/\bjiangdong\b|江动/i, "Jiangdong"],
  [/\byunnei\b|云内/i, "Yunnei"], [/\bkipor\b/i, "Kipor"], [/\bbeinei\b|北内/i, "Beinei"], [/\byangchai\b|扬柴/i, "Yangchai"],
  [/\bhatz\b/i, "Hatz"], [/\blombardini\b/i, "Lombardini"], [/\bbriggs\b/i, "Briggs & Stratton"], [/\bloncin\b|隆鑫/i, "Loncin"],
  [/\bzongshen\b|宗申/i, "Zongshen"], [/\bjcb\b/i, "JCB"], [/\bmahindra\b/i, "Mahindra"],
  [/\bkirloskar\b/i, "Kirloskar"], [/\bashok leyland\b/i, "Ashok Leyland"], [/\bjenbacher\b/i, "Jenbacher"],
  [/\bwartsila\b|wärtsilä/i, "Wartsila"], [/\bvm motori\b/i, "VM Motori"], [/\bdongfeng\b(?!\s*cummins)|东风(?!康明斯)/i, "Dongfeng"],
  [/\bsinotruk\b|重汽/i, "Sinotruk"], [/\bgreaves\b/i, "Greaves"], [/\bPSI\b/, "PSI"], [/\bguascor\b/i, "Guascor"],
  [/\bfarymann\b/i, "Farymann"], [/\bruggerini\b/i, "Ruggerini"], [/\bkaipu\b|凯普/i, "Kaipu"], [/\bkaixun\b/i, "Kaixun"],
  [/\bweifang diesel\b/i, "Weifang Diesel"], [/\bxinchai\b|新柴/i, "Xinchai"], [/\bhanma\b|汉马/i, "Hanma"],
];
const ALT_EXTRA = [
  [/\bkwise\b/i, "Kwise"], [/\bshangyan\b/i, "Shangyan"], [/\bfirstall\b/i, "Firstall"], [/\bnidec\b/i, "Nidec"],
  [/\bnewage\b/i, "Newage"], [/\bkingway\b/i, "Kingway"],
  [/\bmarelli\b/i, "Marelli"], [/\bsogga\b/i, "Sogga"], [/\bcramaco\b/i, "Cramaco"], [/\bfg\s*wilson\b/i, "FG Wilson"],
  [/\beasternlion\b|\beastern lion\b/i, "Easternlion"], [/\bnianfeng\b/i, "Nianfeng"], [/\bagestar\b/i, "Agestar"],
  [/\bshengfeng\b/i, "Shengfeng"], [/\bkeliang\b/i, "Keliang"], [/\bnenjo\b/i, "Nenjo"], [/\bwerna\b/i, "Werna"], [/\blingyu\b/i, "Lingyu"],
  [/\bgooall\b/i, "Gooall"], [/\bevotec\b/i, "EvoTec"], [/\bgordon\b/i, "Gordon"], [/\bengga\b/i, "Engga"],
];
const LISTS = { engine: [...CAT.ENGINE_BRANDS, ...ENG_EXTRA], alternator: [...CAT.ALT_BRANDS, ...ALT_EXTRA] };
const brandsIn = (t, part) => [...new Set(LISTS[part].filter(([re]) => re.test(String(t || ""))).map(([, n]) => n))];
const SAME = [["Doosan", "Hyundai"], ["Doosan", "Daewoo"], ["Hyundai", "Daewoo"], ["Weichai", "Deutz"], ["Kofo", "Ricardo"], ["Baudouin", "Weichai"], ["FAWDE", "Xichai"]];
const same = (a, b) => a === b || SAME.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
const RANKN = { "dòng bảng": 3, "dòng nguồn": 3, "cột hãng": 3, "tiêu đề cột": 2, "hãng sản xuất": 2, "hãng tự SX": 2, "tên trang": 1, "tờ hãng": 1, "dòng sản phẩm": 1, "dòng hãng của tờ": 3, "trang nguồn": 1 };
const MAKER_ROLE = { engine: "engine_maker", alternator: "alternator_maker" };
const MAKER_EXCL = [["shengdong-dongying", "101"], ["cameo-power", "108"], ["cameo-power", "110"]];
const strip = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const makerName = (s, part) => { for (const t of [s.id.split("-")[0], s.id.replace(/-/g, " "), s.names?.en, s.names?.zh]) { const b = brandsIn(t || "", part); if (b.length === 1) return b[0]; } return `${s.names?.en || s.names?.zh || s.id}`; };
// Họ mã đầu phát (ALT_CODE_FAMILY của catalog): CHỈ để bỏ hãng tiêu đề cột / tên trang trái họ mã, không bao giờ gán hãng.
const ALT_FAMILY = [["Leroy-Somer", /^(LSA\s?\d|TAL[\s-]?A?\d)/i], ["Stamford", /^(UCI|UCD|UCM|UCDI|UCDM|HCI|HCM|HCK)\s?\d|^PI\s?\d{3}|^S\dL\d/i], ["Mecc Alte", /^EC[OP]\s?\d/i]];
const famOf = (m) => (ALT_FAMILY.find(([, re]) => re.test(String(m).trim())) || [null])[0];
// Ô cùng chỉ số ở dòng tiêu đề cùng số ô
const cellsOf = (l) => String(l || "").split("|").slice(1).map((c) => c.trim()).filter((c, i, a) => !(i === a.length - 1 && c === ""));
const BRAND_LABEL = /brand|品牌|\bmake\b|manufactur|厂家|厂商|marca|marque/i;
const ALT_LABEL = /alternator|发电机|电球|generator|alternador/i;
const ENG_LABEL = /engine|发动机|柴油机|motor|mesin/i;
const CN_ALT_CODE = /^(NIANFENG|NFS?\d|BW-?\d|JET\d|WT\d)/i;
const LABELW = /^(model|type|alternator|engine|generator|brand|and|with|by|or|motor|alternador|发电机|型号)[:：]?$/i;
const prefixWord = (w) => !!w && /^[A-Z]{1,5}\.?$/.test(w) && !LABELW.test(w) && !brandsIn(w, "engine").length && !brandsIn(w, "alternator").length;
const tailWord = (w) => !!w && /^[A-Z0-9]{1,3}$/.test(w) && /\d/.test(w);
// Tên hãng đứng sát mã: cùng ô (≤ 4 từ) hoặc ô liền kề (dòng có "|").
const near = (e, brand, part, key) => {
  const re = LISTS[part].find(([, n]) => n === brand)[0];
  const cells = e.line.includes("|") ? e.line.split("|").map((c) => c.trim()) : [e.line];
  const idx = cells.findIndex((c) => keyOf(c).includes(key));
  if (idx < 0) return false;
  const cell = cells[idx], words = cell.split(/\s+/);
  // vị trí từ bắt đầu mã
  let mi = -1;
  for (let i = 0; i < words.length && mi < 0; i++) for (let j = i + 1; j <= Math.min(words.length, i + 4); j++) if (keyOf(words.slice(i, j).join(" ")) === key) { mi = i; break; }
  for (let i = 0; i < words.length; i++) if (re.test(words[i]) || re.test(words.slice(i, i + 2).join(" "))) if (mi < 0 || Math.abs(i - mi) <= 4) return true;
  if (/[\u4e00-\u9fff]/.test(cell) && re.test(cell) && cell.length <= 60) return true;
  return e.line.includes("|") && ((idx > 0 && re.test(cells[idx - 1]) && cells[idx - 1].length <= 40) || (idx + 1 < cells.length && re.test(cells[idx + 1]) && cells[idx + 1].length <= 40));
};
const JUNK = (m) => /^[\d.\s/-]+$/.test(m) || /[℃,，()（）]|cSt|\bCSA\b|\bIEC|\bNEMA|\bSeries\b|series/i.test(m) || m.length > 28 || (m.match(/\s/g) || []).length >= 3;
const engKeys = new Set(), altKeys = new Set();
const out = [];
for (const x of data) {
  const ev = []; // {level, via, brand, sid, n, ref, quote}
  const seenLine = new Set();
  // saudi-diesel: "SDEC" là tên công ty (Saudi Diesel Equipment Co.), không phải Shanghai Diesel (suppliers/CLAUDE.md).
  const add = (via, brand, o) => { if (o.sid === "saudi-diesel" && brand === "SDEC") return; ev.push({ via, level: RANKN[via], brand, ...o }); };
  const lowZ = (sid, hdr) => sid === "zhengchi-power" && /整机编号/.test(hdr);
  const cnAlt0 = x.part === "alternator" && CN_ALT_CODE.test(x.model.trim());
  for (const e of x.ev.filter((e) => e.kind === "use")) {
    const cnAlt = cnAlt0;
    const hdr = (e.headerRows || []).join(" ");
    const ref = `${e.sid} n${e.n} bảng ${e.table} dòng ${e.row}`;
    seenLine.add(`${e.sid}|${e.n}|${e.line.trim()}`);
    // catalog's own row makes (đã có trong makesAll, giữ để đếm)
    for (const m of e.makes || []) add(m.via, m.name, { sid: e.sid, n: e.n, ref, quote: m.via === "tên trang" ? e.title : m.via === "tiêu đề cột" ? hdr : e.line || "(tờ)", cat: true });
    if ((e.makes || []).length) continue;
    // 1) dòng bảng
    const text = e.line || (e.lines || []).filter((l) => keyOf(l).includes(x.key) || BRAND_LABEL.test(l)).join(" ¶ ");
    const rb = brandsIn(text, x.part);
    if (rb.length === 1) add(lowZ(e.sid, hdr) ? "tên trang" : "dòng bảng", rb[0], { sid: e.sid, n: e.n, ref, quote: text.slice(0, 300) });
    else if (rb.length > 1) ev.push({ via: "nhiều hãng trong dòng", level: 0, brand: rb.join("+"), sid: e.sid, n: e.n, ref, quote: text.slice(0, 300) });
    // 2) cột hãng / tiêu đề cột theo chỉ số ô
    if (e.line) {
      const cells = cellsOf(e.line);
      const ci = cells.findIndex((c) => keyOf(c) === x.key || keyOf(c).includes(x.key));
      for (const h of e.headerRows || []) {
        const hc = cellsOf(h);
        if (hc.length !== cells.length) continue;
        if (ci >= 0 && rb.length === 0 && !cnAlt) {
          const hb = brandsIn(hc[ci], x.part);
          if (hb.length === 1 && !(x.part === "alternator" && famOf(x.model) && famOf(x.model) !== hb[0])) add("tiêu đề cột", hb[0], { sid: e.sid, n: e.n, ref, quote: `${h.slice(0, 200)} ⟶ ô "${hc[ci]}"` });
        }
        hc.forEach((lab, j) => {
          if (!BRAND_LABEL.test(lab) || j === ci || /机组|genset|整机|\bset\b/i.test(lab)) return;
          const isAlt = ALT_LABEL.test(lab), isEng = ENG_LABEL.test(lab) && !isAlt;
          if (x.part === "engine" ? isAlt : !isAlt) return;
          const v = cells[j];
          if (!v || /^[\d.\s/-]+$/.test(v)) return;
          const vb = brandsIn(v, x.part);
          if (vb.length > 1) return;
          add(lowZ(e.sid, hdr) ? "tên trang" : "cột hãng", vb[0] || `“${v}”`, { sid: e.sid, n: e.n, ref, quote: `${lab} | ${v} ← ${e.line.slice(0, 200)}`, raw: !vb.length });
        });
      }
    }
    // 3) hãng tự SX
    const s = byId.get(e.sid);
    if (s?.role === MAKER_ROLE[x.part] && !MAKER_EXCL.some(([a, b]) => a === e.sid && b === String(e.n)) && !rb.length)
      add("hãng tự SX", makerName(s, x.part), { sid: e.sid, n: e.n, ref, quote: (e.line || e.title).slice(0, 300), maker: e.sid });
    // 4) tên trang
    const tb = brandsIn(e.title, x.part);
    if (tb.length === 1 && !cnAlt && !(x.part === "alternator" && famOf(x.model) && famOf(x.model) !== tb[0]) && !(e.sid === "vantek-jiangsu" && String(e.n) === "105")) add("tên trang", tb[0], { sid: e.sid, n: e.n, ref, quote: e.title.slice(0, 200) });
  }
  for (const e of x.ev.filter((e) => e.kind === "src")) {
    if (prefixWord(e.prev) || tailWord(e.next)) continue;
    const k = `${e.sid}|${e.n}|${e.line.trim()}`;
    if (seenLine.has(k)) continue;
    seenLine.add(k);
    const ref = `${e.sid} n${e.n} dòng ${e.li} (sources/${e.sid}/${e.n}.md)`;
    const lbAll = brandsIn(e.line, x.part);
    const lb = lbAll.length === 1 && near(e, lbAll[0], x.part, x.key) ? lbAll : lbAll.length > 1 ? lbAll : [];
    const low = e.sid === "zhengchi-power" && /ZCDL-/.test(e.line);
    if (lb.length === 1 && e.line.length <= 400) add(low ? "tên trang" : "dòng nguồn", lb[0], { sid: e.sid, n: e.n, ref, quote: e.line.slice(0, 300) });
    else if (lb.length > 1 && e.line.length <= 400) ev.push({ via: "nhiều hãng trong dòng", level: 0, brand: lb.join("+"), sid: e.sid, n: e.n, ref, quote: e.line.slice(0, 300) });
    const s = byId.get(e.sid);
    if (s?.role === MAKER_ROLE[x.part] && !MAKER_EXCL.some(([a, b]) => a === e.sid && b === String(e.n)) && !lb.length)
      add("hãng tự SX", makerName(s, x.part), { sid: e.sid, n: e.n, ref, quote: e.line.slice(0, 300), maker: e.sid });
  }
  for (const p of x.pl) {
    const ms = (x.part === "engine" ? p.engineMakes : p.alternatorMakes) || [];
    const b = [...new Set(ms.flatMap((m) => brandsIn(m, x.part)))];
    if (b.length === 1) add("dòng sản phẩm", b[0], { sid: p.sid, n: (p.src || [])[0], ref: `${p.sid} productLines "${p.series}"`, quote: `engineMakes ${JSON.stringify(ms)}` });
  }
  // quyết định
  const good = ev.filter((v) => v.level > 0 && !/^__/.test(v.brand));
  const top = good.length ? Math.max(...good.map((v) => v.level)) : 0;
  const best = good.filter((v) => v.level === top);
  const groups = [];
  for (const v of best) { const g = groups.find((g) => same(g.name, v.brand)); if (g) { g.items.push(v); g.names.add(v.brand); } else groups.push({ name: v.brand, names: new Set([v.brand]), items: [v] }); }
  const nccOf = (g) => new Set(g.items.map((v) => v.sid)).size;
  let verdict, brand = null;
  if (!groups.length) verdict = "không rõ";
  else if (groups.length === 1) { verdict = "gán được"; const c = {}; for (const v of groups[0].items) c[v.brand] = (c[v.brand] || 0) + 1; brand = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; }
  else verdict = "mâu thuẫn";
  const lower = good.filter((v) => v.level < top && !groups.some((g) => same(g.name, v.brand)));
  out.push({ part: x.part, model: x.model, key: x.key, so_ncc: x.so_ncc, ids: x.ids, verdict, brand, top, groups: groups.map((g) => ({ names: [...g.names], ncc: nccOf(g), items: g.items })), lower, multi: ev.filter((v) => v.level === 0), catConflict: x.conflict });
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 0));
const c = {};
for (const o of out) { const k = `${o.part} ${o.verdict}`; c[k] = (c[k] || 0) + 1; }
console.log(c);
const vb = {};
for (const o of out.filter((o) => o.verdict === "gán được")) { const k = `${o.part} ${o.brand} @${o.top}`; vb[k] = (vb[k] || 0) + 1; }
console.log(Object.entries(vb).sort((a, b) => b[1] - a[1]));
const via = {};
for (const o of out.filter((o) => o.verdict === "gán được")) { const k = `${o.part} ${[...new Set(o.groups[0].items.map((v) => v.via))].join("+")}`; via[k] = (via[k] || 0) + 1; }
console.log(via);

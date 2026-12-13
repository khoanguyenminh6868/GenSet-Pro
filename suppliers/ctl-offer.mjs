// Bộ điều khiển NCC ghi có phải cho ĐÚNG máy của cấu hình không (ten-bdk-dung-may, Khoa 13/12/2026, áp mọi gói).
// Chỉ tính là "NCC chào bộ điều khiển này" khi dòng hoặc trang của đúng máy đó ghi bộ điều khiển: dòng tổ máy / động cơ
// của cấu hình (`row`), bảng / trang ghi rõ áp cho cả dãy chứa máy đó (`range`: tiêu đề bảng của dòng, câu "All models …
// each with …" trên trang của dòng), hoặc trang riêng của model đó (`page`: trang của dòng chỉ có một máy). Câu nói về máy
// khác (`other`: trang riêng của máy khác, câu nêu mã máy khác) không tính. Câu chung của NCC (danh sách bộ điều khiển, giới
// thiệu; `general`) không tính, ghi "NCC có dùng X, chưa rõ cho máy này, cần hỏi". Không đủ căn cứ biết câu thuộc máy nào
// → câu chung. Hàm thuần: không import config-bot (vòng import); CAT là globalThis.GenbidCatalog lúc gọi.
import fs from "node:fs";
import path from "node:path";

export const OFFER_KINDS = new Set(["row", "range", "page"]);
export const isOffer = (kind) => OFFER_KINDS.has(kind);
// Câu ghi áp cho mọi máy của trang / bảng ("All models are rated … each with … DSE7320 controller", "所有机组均配").
const RANGE_WORDS = /\b(?:all|every|each)\b[^.]*\b(?:models?|gensets?|generators?|units?|sets?)\b|\b(?:models?|gensets?|units?)\b[^.]*\b(?:all|each)\b|所有|全部|均配|均采用|t[ấa]t\s+c[ảa]|m[ọo]i\s+(?:model|t[ổo]\s+m[áa]y|m[áa]y)/i;
const CAT_ = () => globalThis.GenbidCatalog;
const keyOf = (s) => CAT_().keyOf(String(s || ""));
// The controller models a line names, as catalog.js reads them.
const LINE_KEYS = new Map();
const lineKeys = (line) => {
  const l = String(line || "");
  if (!LINE_KEYS.has(l)) { if (LINE_KEYS.size > 200000) LINE_KEYS.clear(); LINE_KEYS.set(l, new Set(CAT_().controllersIn(l).filter((x) => x.model).map((x) => keyOf(x.model)))); }
  return LINE_KEYS.get(l);
};
const squash = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g, "");
const words = (s) => String(s || "").split(/[\s|:;,()/·]+/).filter(Boolean);

// built: CAT.build(suppliers); sup: Map id → record; sourcesDir: suppliers/sources (or a test folder).
export function ctlOfferIndex({ built, sup, sourcesDir }) {
  const pages = new Map(), texts = new Map(), codes = new Map(), freqs = new Map(), pageUses = new Map();
  // The machines of each page of a supplier: engine key + genset key of every row catalog.js read on it (and each one's frequency).
  for (const e of built?.engines || []) for (const u of e.uses || []) {
    for (const n of [u.n, ...(u.also || []).map((x) => x.n)]) {
      if (n == null) continue;
      const k = `${u.supplierId}|${Number(n)}`, mk = `${e.key}|${keyOf(u.genset || "")}`;
      if (!pages.has(k)) { pages.set(k, new Set()); pageUses.set(k, []); }
      pages.get(k).add(mk);
      pageUses.get(k).push({ u, ek: e.key, mk });
      const fk = `${k}|${mk}`;
      if (!freqs.has(fk)) freqs.set(fk, new Set());
      freqs.get(fk).add(u.freq ?? null);
    }
    if (!codes.has(u.supplierId)) codes.set(u.supplierId, new Map());
    const m = codes.get(u.supplierId);
    m.set(e.key, e.key);
    if (u.genset) m.set(keyOf(u.genset), e.key);
  }
  const machinesOf = (id, n) => pages.get(`${id}|${Number(n)}`) || new Set();
  // One machine on the page: one engine, at most one genset name (catalog.js may read the same set twice, with and without its
  // genset name: ade-power [2004] "C550D5").
  // Soát #1584 (điều phối 13/12/2026): ONE genset model sold as a 50 Hz and a 60 Hz set of the same engine (koten-power [157]
  // "KDY-60/S | KDY-68/S", 50Hz | 60Hz, one YT4B2Z-D) is one machine too: two genset names, each read at one frequency, 50 and 60.
  // Two names of one frequency (or unread) stay two machines.
  const hzPair = (id, n, ek, gs) => {
    if (gs.length !== 2) return false;
    const f = gs.map((g) => freqs.get(`${id}|${Number(n)}|${ek}|${g}`) || new Set([null]));
    return f.every((x) => x.size === 1 && [...x][0] != null) && new Set(f.map((x) => [...x][0])).size === 2 && f.every((x) => [50, 60].includes([...x][0]));
  };
  const oneMachine0 = (ms, id, n) => {
    const e = new Set(), g = new Set();
    for (const m of ms) { const [ek, gk] = m.split("|"); e.add(ek); if (gk) g.add(gk); }
    if (!ms.size || e.size !== 1) return null;
    const ek = [...e][0], gs = [...g];
    if (gs.length <= 1) return { ek, gk: gs[0] || "", gks: new Set(gs) };
    return id != null && hzPair(id, n, ek, gs) ? { ek, gk: "", gks: new Set(gs) } : null;
  };
  // … and the page itself does not name many engines: a catalog of many sets of which catalog.js read one (cummins-china-investment
  // [2001]: 68 engine codes, one row read) is no one-machine page. A one-model page with a menu of related products names 1–5.
  const ENGINE_KEYS = new Set((built?.engines || []).map((e) => e.key).filter((k) => k.length >= 5 && /\d/.test(k) && /[A-Z]/.test(k)));
  const MANY_ENGINES = 8;
  const oneMachine = (ms, id, n) => { const one = oneMachine0(ms, id, n); return one && (id == null || pageEngines(id, n) < MANY_ENGINES) ? one : null; };
  // A product page over a table of the range (soát #1584, stone-power [107]: title "3 Phase 360KW / 450KVA CUMMINS … With DSE6020
  // Control System", "Model Number: SC450E5", "Engine Model | 6ZTAA13-G4", then a table SC25E5 … SC625E5): the page's own machine is
  // the ONE row whose power is a figure of the page's table title and whose engine is named on a line of the page other than its
  // rows. More than one such row (or none) → no product machine. → the machine key (engine|genset) or null.
  const POWER_RE = /(\d+(?:\.\d+)?)\s*(k\s*va|k\s*w)\b/gi;
  const products = new Map();
  const productOf = (id, n) => {
    const k = `${id}|${Number(n)}`;
    if (products.has(k)) return products.get(k);
    let out = null;
    const s = sup.get(id), fig = new Set();
    // One product: the title names at most one kW and one kVA figure, never a band ("20KW To 400KW", "10KVA To 90 Kva", "3-10kW":
    // bobig-power [113] / [424] / [328] are pages of a range).
    for (const t of (s?.specTables || []).filter((x) => Number(x.n) === Number(n))) {
      const tt = String(t.title || "");
      if (/\d\s*(?:k\s*w|kva)?\s*(?:-|–|~|\bto\b)\s*\d+(?:\.\d+)?\s*(?:k\s*w|kva)\b/i.test(tt)) { fig.add("band"); continue; }
      for (const m of tt.matchAll(POWER_RE)) fig.add(`${Number(m[1])}${/va/i.test(m[2]) ? "kVA" : "kW"}`);
    }
    if (fig.has("band") || [...fig].filter((f) => f.endsWith("kVA")).length > 1 || [...fig].filter((f) => f.endsWith("kW")).length > 1) fig.clear();
    // A catalog of many sets of which catalog.js read few (genmac [2007]: price list PDF, one ALPHA G30PO read, its title written from
    // that one row) is no product page: the page names no more engine codes than the rows read on it (+2).
    const readEngines = new Set((pageUses.get(k) || []).map((x) => x.ek)).size;
    if (fig.size && pageEngines(id, n) <= readEngines + 2) {
      const uses = pageUses.get(k) || [], rowLines = new Set(uses.flatMap(({ u }) => [u.line, ...(u.lines?.rows || [])]).filter(Boolean));
      const named = new Set(ctlLinesOf(id, n).filter((x) => !rowLines.has(x.line.trim()) && !rowLines.has(x.line)).flatMap((x) => words(x.line).map(keyOf)));
      const hit = new Set(uses.filter(({ u, ek }) => named.has(ek) && Object.values(u.power || {}).some((p) => (p?.kVA != null && fig.has(`${p.kVA}kVA`)) || (p?.kW != null && fig.has(`${p.kW}kW`)))).map((x) => x.mk));
      if (hit.size === 1) out = [...hit][0];
    }
    products.set(k, out);
    return out;
  };
  // The lines of a page that name a controller, each with the keys it names (read once per page: catalog.js controllersIn is
  // slow and candidates asks the same page for every row of it).
  const ctlLinesOf = (id, n) => {
    const k = `${id}|${Number(n)}`;
    if (!texts.has(k)) {
      const f = path.join(sourcesDir, String(id), `${Number(n)}.md`);
      const lines = fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n") : [];
      texts.set(k, lines.map((line) => ({ line, keys: new Set(CAT_().controllersIn(line).filter((x) => x.model).map((x) => keyOf(x.model))), sq: squash(line) })));
    }
    return texts.get(k);
  };
  const engCount = new Map();
  const pageEngines = (id, n) => {
    const k = `${id}|${Number(n)}`;
    if (!engCount.has(k)) engCount.set(k, new Set(ctlLinesOf(id, n).flatMap((x) => words(x.line).map(keyOf)).filter((w) => ENGINE_KEYS.has(w))).size);
    return engCount.get(k);
  };
  // Does a line name the entry? As catalog.js reads it, or the words the supplier wrote (controllers.mjs keeps them in `text`:
  // "PowerCommand 2.2" catalog.js does not read alone), at least 5 letters / digits.
  const says = (entry, key) => {
    const w = squash(entry.text || entry.model);
    return (line, keys = null, sq = null) => (keys || lineKeys(line)).has(key) || (w.length >= 5 && (sq ?? squash(line)).includes(w));
  };
  // Does the line name a machine (engine / genset code of this supplier) other than the row's?
  const namesOther = (id, line, mine) => {
    const m = codes.get(id);
    if (!m) return false;
    // A genset code other than the row's is another machine even on the same engine (50 Hz / 60 Hz sets of one engine).
    const ownSet = [...mine].some((k) => m.has(k) && m.get(k) !== k);
    return words(line).some((w) => { const k = keyOf(w); return k.length >= 4 && m.has(k) && !mine.has(k) && (!mine.has(m.get(k)) || (ownSet && m.get(k) !== k)); });
  };
  // An engine code of the catalog (any supplier's) on the line that is not the row's: the line is about another set.
  const foreignCode = (id, line, mine) => words(line).some((w) => { const k = keyOf(w); return ENGINE_KEYS.has(k) && !mine.has(k); });
  const namesOwn = (id, line, own) => words(line).some((w) => { const k = keyOf(w); return k.length >= 4 && own.has(k); });
  // row: { supplierId, n, line, lines?, title?, header?, genset?, engineKey? } (a catalog use, or a configuration's supplier
  // row with the table found). entry: one of the supplier's `controllers` ({ model, text, line, src }).
  const classify = (row, entry) => {
    const key = keyOf(entry?.model), id = row?.supplierId, s = sup.get(id);
    if (!key || !s) return { kind: "general" };
    const say = says(entry, key);
    // On the row itself a short name counts too ("PC 1.2" in "C150D5B … UCI274E PC 1.2 •"): letters and a digit, 3+ characters.
    const short = squash(entry.text || entry.model), sayRow = (l) => say(l) || (short.length >= 3 && /\d/.test(short) && /[a-z]/.test(short) && new RegExp(`(^|[^a-z0-9])${short.split("").map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s.-]*")}(?![a-z0-9])`, "i").test(String(l)));
    const rowText = [row.line, ...(row.lines?.rows || [])].filter(Boolean);
    if (rowText.some(sayRow)) return { kind: "row", n: Number(row.n), line: rowText.find(sayRow) };
    const n = Number(row.n), tables = (s.specTables || []).filter((t) => Number(t.n) === n && (!row.line || (t.rows || []).includes(row.line) || (t.header || []).includes(row.line)));
    // The table's column titles name it, or its title does without naming one set (a power or a machine code: stone-power [107]
    // "3 Phase 360KW / 450KVA … Generator Set With DSE6020 Control System" is the page's one product over a table of the range).
    const oneSet = (t) => /\d\s*(?:k\s*w|kva)\b/i.test(t) || foreignCode(id, t, new Set());
    const head = tables.flatMap((t) => [...(t.header || []), ...(oneSet(t.title || "") ? [] : [t.title])]).find((l) => say(l));
    if (head) return { kind: "range", n, line: head };
    const mach = machinesOf(id, n), mine = new Set([...mach].flatMap((x) => x.split("|")).filter(Boolean));
    const own = new Set([row.engineKey, keyOf(row.genset || "")].filter(Boolean));
    // The page's own lines: its saved source, and the rows of its saved tables (a one-model sheet).
    const pageRows = Number.isFinite(n) ? (s.specTables || []).filter((t) => Number(t.n) === n).flatMap((t) => t.rows || []) : [];
    const hits = Number.isFinite(n) ? [...ctlLinesOf(id, n).filter((x) => say(x.line, x.keys, x.sq)).map((x) => x.line), ...pageRows.filter((l) => say(l))] : [];
    // The entry was read from this very page (controllers.mjs), a page of this one machine: its line is the page's (cat-tianjin
    // [2001] DE65E0 "GCCP 控制面板", a name catalog.js does not read).
    const prod = Number.isFinite(n) && row.engineKey ? productOf(id, n) : null;
    const onePage = oneMachine(mach, id, n) || (prod && prod === `${row.engineKey}|${keyOf(row.genset || "")}` ? { ek: row.engineKey, gk: keyOf(row.genset || ""), gks: new Set([keyOf(row.genset || "")].filter(Boolean)) } : null);
    if (!hits.length && onePage && (entry.src || []).map(Number).includes(n)) return { kind: "page", n, line: entry.line };
    if (hits.length) {
      // A one-machine page: its line names no other machine code (a line of the page that reads as another set is that set's).
      // The 50 / 60 Hz name of the same set (hzPair) is this machine too.
      const ownP = own.size ? new Set([...own, ...(onePage?.gks || [])]) : mine;
      const clean = hits.find((l) => !namesOther(id, l, ownP) && !foreignCode(id, l, ownP, key));
      if (onePage && clean) return { kind: "page", n, line: clean };
      // A line of the page naming this row's genset / engine code and no other machine is the row of this machine in the source
      // text (cummins-china-investment [2001]: "C275D5B 275 220 … 6LTAA9.5-G3 … PC 1.2", the PDF row catalog.js stored otherwise).
      const mineLine = own.size && hits.find((l) => namesOwn(id, l, own) && !namesOther(id, l, own));
      if (mineLine) return { kind: "row", n, line: mineLine };
      const range = hits.find((l) => RANGE_WORDS.test(l) && !namesOther(id, l, own.size ? own : mine));
      if (range) return { kind: "range", n, line: range };
      const other = hits.find((l) => namesOther(id, l, own.size ? own : mine));
      return other ? { kind: "other", n, line: other } : { kind: "general", n, line: hits[0] };
    }
    // Elsewhere: the entry's own pages. A one-machine page of another machine (or a line naming another machine) is "máy khác".
    for (const m of (entry.src || []).map(Number)) {
      const one = m !== n ? oneMachine(machinesOf(id, m), id, m) : null;
      if (one) {
        // The same machine only when both name the same genset (an engine is in many gensets: ade-power [2004] C550D5 is not the
        // QSZ13-G10 set of [2152]); the row's genset from the row, else from its own one-machine page.
        const rowG = keyOf(row.genset || "") || onePage?.gk || "";
        const same = !!rowG && one.gks.has(rowG) && (!row.engineKey || row.engineKey === one.ek);
        if (same) return { kind: "page", n: m, line: entry.line };
        return { kind: "other", n: m, line: entry.line };
      }
    }
    if (namesOther(id, entry.line, own)) return { kind: "other", n: (entry.src || [])[0], line: entry.line };
    return { kind: "general", n: (entry.src || [])[0], line: entry.line };
  };
  // Every controller entry of the row's supplier, classified.
  const forRow = (row) => (sup.get(row?.supplierId)?.controllers || []).filter((y) => y.model).map((y) => ({ entry: y, ...classify(row, y) }));
  return { classify, forRow, machinesOf };
}
// The sub-line for a controller a supplier writes in a sentence not about this machine (Khoa 13/12/2026).
export const generalNote = (id, model) => `NCC ${id} có dùng ${model}, chưa rõ cho máy này, cần hỏi`;
export const genNote = (ids, written) => `NCC ${[].concat(ids).filter(Boolean).join(", ") || "của cấu hình"} ghi ${written}, cần hỏi đời`;

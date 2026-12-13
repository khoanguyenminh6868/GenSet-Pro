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
const namesCtl = (line, key) => {
  const l = String(line || "");
  if (!LINE_KEYS.has(l)) { if (LINE_KEYS.size > 200000) LINE_KEYS.clear(); LINE_KEYS.set(l, new Set(CAT_().controllersIn(l).filter((x) => x.model).map((x) => keyOf(x.model)))); }
  return LINE_KEYS.get(l).has(key);
};
const words = (s) => String(s || "").split(/[\s|:;,()/·]+/).filter(Boolean);

// built: CAT.build(suppliers); sup: Map id → record; sourcesDir: suppliers/sources (or a test folder).
export function ctlOfferIndex({ built, sup, sourcesDir }) {
  const pages = new Map(), texts = new Map(), codes = new Map();
  // The machines of each page of a supplier: engine key + genset key of every row catalog.js read on it.
  for (const e of built?.engines || []) for (const u of e.uses || []) {
    for (const n of [u.n, ...(u.also || []).map((x) => x.n)]) {
      if (n == null) continue;
      const k = `${u.supplierId}|${Number(n)}`;
      if (!pages.has(k)) pages.set(k, new Set());
      pages.get(k).add(`${e.key}|${keyOf(u.genset || "")}`);
    }
    if (!codes.has(u.supplierId)) codes.set(u.supplierId, new Map());
    const m = codes.get(u.supplierId);
    m.set(e.key, e.key);
    if (u.genset) m.set(keyOf(u.genset), e.key);
  }
  const machinesOf = (id, n) => pages.get(`${id}|${Number(n)}`) || new Set();
  // The lines of a page that name a controller, each with the keys it names (read once per page: catalog.js controllersIn is
  // slow and candidates asks the same page for every row of it).
  const ctlLinesOf = (id, n) => {
    const k = `${id}|${Number(n)}`;
    if (!texts.has(k)) {
      const f = path.join(sourcesDir, String(id), `${Number(n)}.md`);
      const lines = fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n") : [];
      texts.set(k, lines.flatMap((line) => { const keys = new Set(CAT_().controllersIn(line).filter((x) => x.model).map((x) => keyOf(x.model))); return keys.size ? [{ line, keys }] : []; }));
    }
    return texts.get(k);
  };
  // Does the line name a machine (engine / genset code of this supplier) other than the row's?
  const namesOther = (id, line, mine) => {
    const m = codes.get(id);
    if (!m) return false;
    return words(line).some((w) => { const k = keyOf(w); return k.length >= 4 && m.has(k) && !mine.has(k) && !mine.has(m.get(k)); });
  };
  // row: { supplierId, n, line, lines?, title?, header?, genset?, engineKey? } (a catalog use, or a configuration's supplier
  // row with the table found). entry: one of the supplier's `controllers` ({ model, text, line, src }).
  const classify = (row, entry) => {
    const key = keyOf(entry?.model), id = row?.supplierId, s = sup.get(id);
    if (!key || !s) return { kind: "general" };
    const rowText = [row.line, ...(row.lines?.rows || [])].filter(Boolean);
    if (rowText.some((l) => namesCtl(l, key))) return { kind: "row", n: Number(row.n), line: rowText.find((l) => namesCtl(l, key)) };
    const n = Number(row.n), tables = (s.specTables || []).filter((t) => Number(t.n) === n && (!row.line || (t.rows || []).includes(row.line) || (t.header || []).includes(row.line)));
    const head = tables.flatMap((t) => [t.title, ...(t.header || [])]).find((l) => namesCtl(l, key));
    if (head) return { kind: "range", n, line: head };
    const mach = machinesOf(id, n), mine = new Set([...mach].flatMap((x) => x.split("|")).filter(Boolean));
    const own = new Set([row.engineKey, keyOf(row.genset || "")].filter(Boolean));
    const hits = Number.isFinite(n) ? ctlLinesOf(id, n).filter((x) => x.keys.has(key)).map((x) => x.line) : [];
    if (hits.length) {
      if (mach.size === 1) return { kind: "page", n, line: hits[0] };
      const range = hits.find((l) => RANGE_WORDS.test(l) && !namesOther(id, l, own.size ? own : mine));
      if (range) return { kind: "range", n, line: range };
      const other = hits.find((l) => namesOther(id, l, own.size ? own : mine));
      return other ? { kind: "other", n, line: other } : { kind: "general", n, line: hits[0] };
    }
    // Elsewhere: the entry's own pages. A one-machine page of another machine (or a line naming another machine) is "máy khác".
    for (const m of (entry.src || []).map(Number)) {
      const ms = machinesOf(id, m);
      if (ms.size === 1 && m !== n) {
        const [only] = ms, [ek, gk] = only.split("|");
        const same = own.size ? (row.engineKey ? row.engineKey === ek : true) && (!gk || !row.genset || keyOf(row.genset) === gk) : false;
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

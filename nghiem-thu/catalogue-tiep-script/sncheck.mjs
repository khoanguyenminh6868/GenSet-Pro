// soát độc lập: mỗi dòng đọc được (16 ô nguồn) phải có ở bản tiếng Trung (và bản Nga nếu có) cùng mọi ô; so với bảng 2023 n2001–2078
import fs from "node:fs";
const D = "/tmp/claude-0/s/785748801937/scratchpad/tai/pdf-dot-3/text/saonon";
const { CATALOG_TEXT, readCatalog } = await import("/home/user/wt-saonon/suppliers/catalog-text.mjs");
const PAIR = { "20190627034437862": ["20190627111737440", "20190716044727617"], "20190627035137518": ["20190627111935268", "2019071604501805"], "20190627035242674": ["20190627112157565", "20190716044241180"], "20190627035317330": ["20190627113032237"], "20190627042228893": ["20190627113216127"], "20190627043433565": ["20190627113642752", "20190716050917024"], "20190627043534034": ["20190627113837018", "20190716051021274"], "20190627043645877": ["20190627113957127", "20190716051111102"] };
// mọi khối 16 ô bắt đầu bằng model trong một tệp (dòng hoặc nửa dòng)
const blocks = (f) => { const out = []; for (const l of fs.readFileSync(`${D}/${f}.txt`, "utf8").split("\n")) { const c = l.trim().replace(/^\|/, "").split("|").map((x) => x.trim()); for (let i = 0; i + 16 <= c.length; i++) if (/^S\d+[A-Z]/.test(c[i]) && /^S\d+[A-Z]/.test(c[i + 1])) out.push(c.slice(i, i + 16).join("|").replace(/\s/g, "")); } return out; };
const old = JSON.parse(fs.readFileSync("/tmp/claude-0/s/785748801937/scratchpad/saonon.before.json", "utf8")).specTables.filter((t) => t.n >= 2001 && t.n <= 2078);
const oldBy = new Map(old.map((t) => [t.rows[0].trim().split(/\s+/)[0], t]));
let tot = 0, cn = 0, ru = 0, ruN = 0; const miss = [], same2023 = [];
for (const spec of CATALOG_TEXT.saonon) {
  const text = fs.readFileSync(`${D}/${spec.file}.txt`, "utf8");
  const { tables } = readCatalog(spec, text, "x");
  const en = blocks(spec.file), [c, r] = PAIR[spec.file].map(blocks);
  for (const t of tables) for (const row of t.rows) {
    tot++;
    const cells = row.replace(/^\|\s*/, "").split("|").map((x) => x.trim());
    // nguồn đầy đủ: khối 16 ô của EN có cùng ô theo keep
    const src = en.filter((b) => { const x = b.split("|"); return spec.sections[0].keep.every((k, i) => x[k] === cells[i].replace(/\s/g, "")); });
    if (src.length < 1) { miss.push(["không thấy ở EN", spec.file, row]); continue; }
    if (c.some((b) => src.includes(b))) cn++; else miss.push(["khác / không có ở CN", spec.file, row]);
    if (r) { ruN++; if (r.some((b) => src.includes(b))) ru++; else miss.push(["khác / không có ở RU", spec.file, row]); }
    const o = oldBy.get(cells[0]); if (o) same2023.push([cells[0], t.freq, row, o.title, o.rows[0].replace(/\s+/g, " ")]);
  }
}
console.log({ tot, cn, ru, ruN });
for (const m of miss) console.log(m.join(" :: "));
console.log("model cũng có ở bảng 2023:", same2023.length);
for (const s of same2023) console.log(s.join("\n   "));

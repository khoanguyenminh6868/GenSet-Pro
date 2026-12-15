// mỗi dòng đọc được: tìm dòng cùng model + động cơ ở bản CN / RU, liệt kê ô khác (theo cột nguồn 1..16)
import fs from "node:fs";
const D = "/tmp/claude-0/s/785748801937/scratchpad/tai/pdf-dot-3/text/saonon";
const { CATALOG_TEXT, readCatalog } = await import("/home/user/wt-saonon/suppliers/catalog-text.mjs");
const PAIR = { "20190627034437862": ["20190627111737440", "20190716044727617"], "20190627035137518": ["20190627111935268", "2019071604501805"], "20190627035242674": ["20190627112157565", "20190716044241180"], "20190627035317330": ["20190627113032237"], "20190627042228893": ["20190627113216127"], "20190627043433565": ["20190627113642752", "20190716050917024"], "20190627043534034": ["20190627113837018", "20190716051021274"], "20190627043645877": ["20190627113957127", "20190716051111102"] };
const blocks = (f) => { const out = []; for (const l of fs.readFileSync(`${D}/${f}.txt`, "utf8").split("\n")) { const c = l.trim().replace(/^\|/, "").split("|").map((x) => x.trim().replace(/\s/g, "")); for (let i = 0; i + 16 <= c.length; i++) if (/^S\d+[A-Z]/.test(c[i]) && /^S\d+[A-Z]/.test(c[i + 1])) out.push(c.slice(i, i + 16)); } return out; };
const NAMES = ["model", "silent", "sb kVA", "sb kW", "pr kVA", "pr kW", "fuel", "dimO", "dimS", "wO", "wS", "tank", "engine", "lube", "coolant", "alt"];
const byCol = {}, rows = [];
for (const spec of CATALOG_TEXT.saonon) {
  const { tables } = readCatalog(spec, fs.readFileSync(`${D}/${spec.file}.txt`, "utf8"), "x");
  const en = blocks(spec.file), eds = PAIR[spec.file].map((f, i) => [i ? "RU" : "CN", blocks(f)]);
  const keep = spec.sections[0].keep;
  for (const t of tables) for (const row of t.rows) {
    const cells = row.replace(/^\|\s*/, "").split("|").map((x) => x.trim().replace(/\s/g, ""));
    const src = en.find((b) => keep.every((k, i) => b[k] === cells[i]));
    for (const [ed, bl] of eds) {
      const same = bl.filter((b) => b[0] === src[0] && b[12] === src[12]);
      if (!same.length) { rows.push([spec.file, ed, src[0], src[12], "không có dòng cùng model + động cơ (dòng tách)"]); continue; }
      if (same.some((b) => b.join("|") === src.join("|"))) continue;
      const d = same.map((b) => b.map((x, i) => (x === src[i] ? null : `${NAMES[i]} ${src[i]}→${x}`)).filter(Boolean));
      const best = d.sort((a, b) => a.length - b.length)[0];
      for (const x of best) { const k = `${ed} ${x.split(" ")[0]}${x.split(" ")[1].length < 6 ? " " + x.split(" ")[1] : ""}`; byCol[k.split(" ").slice(0, 2).join(" ")] = (byCol[k.split(" ").slice(0, 2).join(" ")] || 0) + 1; }
      rows.push([spec.file, ed, src[0], src[12], best.join("; ")]);
    }
  }
}
console.log(byCol);
fs.writeFileSync("/tmp/claude-0/s/785748801937/scratchpad/sndiff.tsv", rows.map((r) => r.join("\t")).join("\n") + "\n");
console.log(rows.length);

import fs from "node:fs";
const [A, B, lo, hi] = [process.argv[2], process.argv[3], +process.argv[4], +process.argv[5]];
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8")), eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const a = J(`${A}/suppliers/cn/keypower.json`), b = J(`${B}/suppliers/cn/keypower.json`), inr = (n) => n >= lo && n <= hi;
const o = {};
o.otherFieldsEqual = Object.keys(a).filter((k) => !["sources", "specTables"].includes(k)).every((k) => eq(a[k], b[k]));
o.sourcesOldEq = eq(a.sources, b.sources.filter((s) => !inr(s.n)));
o.tablesOldEq = eq(a.specTables, b.specTables.filter((t) => !inr(t.n)));
const nt = b.specTables.filter((t) => inr(t.n)); o.newTables = nt.length; o.contiguous = nt.map((t) => t.n).join() === Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).join();
let bad = 0, n = 0; for (const s of a.sources) if (s.file) { n++; const pb = `${B}/suppliers/${s.file}`; if (!fs.existsSync(pb) || fs.readFileSync(`${A}/suppliers/${s.file}`, "utf8") !== fs.readFileSync(pb, "utf8")) bad++; }
o.oldMdFiles = n; o.oldMdDiff = bad;
console.log(JSON.stringify(o));

// node prove.mjs <new.json> <ref840.json> <main.json>
// (1) mọi khoá ngoài specTables của new == ref840; (2) multiset bảng theo (n, thứ tự xuất hiện trong cùng n) new == ref840;
// (3) thứ tự n của new == thứ tự n của main + 9 bảng mới sau 4015.
import fs from 'node:fs';
const [nf, rf, mf] = process.argv.slice(2);
const N = JSON.parse(fs.readFileSync(nf, 'utf8')), R = JSON.parse(fs.readFileSync(rf, 'utf8')), M = JSON.parse(fs.readFileSync(mf, 'utf8'));
let bad = 0;
for (const k of new Set([...Object.keys(N), ...Object.keys(R)])) {
  if (k === 'specTables') continue;
  if (JSON.stringify(N[k]) !== JSON.stringify(R[k])) { bad++; console.log('khác khoá', k); }
}
if (JSON.stringify(Object.keys(N)) !== JSON.stringify(Object.keys(R))) { bad++; console.log('thứ tự khoá khác'); }
const group = a => { const g = new Map(); for (const t of a) { if (!g.has(t.n)) g.set(t.n, []); g.get(t.n).push(JSON.stringify(t)); } return g; };
const gn = group(N.specTables), gr = group(R.specTables);
let same = 0;
for (const n of new Set([...gn.keys(), ...gr.keys()])) {
  const a = gn.get(n) || [], b = gr.get(n) || [];
  if (a.length !== b.length) { bad++; console.log('n' + n, 'số bảng', a.length, b.length); continue; }
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { bad++; console.log('n' + n, '#' + i, 'nội dung khác'); } else same++;
}
const expect = [];
for (const t of M.specTables) { expect.push(t.n); if (t.n === 4015) for (let n = 4016; n <= 4024; n++) expect.push(n); }
const got = N.specTables.map(t => t.n);
if (JSON.stringify(expect) !== JSON.stringify(got)) { bad++; console.log('thứ tự n không như main + 9 bảng'); }
console.log('bảng giống 840 theo (n, thứ tự):', same, '/', N.specTables.length, '| lỗi:', bad);
process.exit(bad ? 1 : 0);

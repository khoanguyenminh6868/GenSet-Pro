// Trả thứ tự specTables của koten về như main; bảng mới (n không có ở main) chèn sau bảng n liền trước theo số.
// node reorder.mjs <main.json> <pr.json> <out.json>
import fs from 'node:fs';
const [mainF, prF, outF] = process.argv.slice(2);
const raw = fs.readFileSync(prF, 'utf8');
const main = JSON.parse(fs.readFileSync(mainF, 'utf8'));
const pr = JSON.parse(raw);
const ser = o => JSON.stringify(o, null, 2) + (raw.endsWith('\n') ? '\n' : '');
if (ser(pr) !== raw) throw new Error('định dạng tệp không phải JSON.stringify(,2)');
const byN = new Map();
for (const t of pr.specTables) { if (!byN.has(t.n)) byN.set(t.n, []); byN.get(t.n).push(t); }
const mainNs = new Set(main.specTables.map(t => t.n));
const out = [];
const used = new Map();
for (const t of main.specTables) {
  const i = used.get(t.n) || 0; used.set(t.n, i + 1);
  const list = byN.get(t.n);
  if (!list || !list[i]) throw new Error('PR thiếu bảng n' + t.n + ' #' + i);
  out.push(list[i]);
}
const added = pr.specTables.filter(t => !mainNs.has(t.n)).sort((a, b) => a.n - b.n);
for (const t of added) {
  // chèn sau bảng cuối cùng có n < t.n trong khối liền trước (theo số)
  let at = -1;
  for (let k = 0; k < out.length; k++) if (out[k].n < t.n && (at < 0 || out[k].n >= out[at].n)) at = k;
  out.splice(at + 1, 0, t);
}
for (const [n, list] of byN) if ((used.get(n) || 0) + (mainNs.has(n) ? 0 : list.length) !== list.length) throw new Error('số bảng n' + n + ' lệch');
if (out.length !== pr.specTables.length) throw new Error('số bảng lệch');
pr.specTables = out;
fs.writeFileSync(outF, ser(pr));
console.log('bảng', out.length, 'thêm', added.map(t => t.n).join(' '));
console.log(out.map(t => t.n).join(' '));

// Bản chuẩn BĐK mà lượt bot sẽ tải (std-ctl.mjs: CHỈ các trường ctl-req đọc, full) — dựng tại chỗ bằng SC.localSource từ suppliers/cn
// của repo (= dữ liệu main), so GIÁ TRỊ với bản API đang chạy (thu-cong.json, rút gọn: chưa có full) để chứng minh cùng nội dung.
//   node ctlstd.mjs <repo> <thu-cong.json> <out ctlstd.json> <out all.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, thu, out, outAll] = process.argv.slice(2);
const SC = await import(pathToFileURL(path.join(repo, "suppliers", "std-ctl.mjs")).href);
const SS = await import(pathToFileURL(path.join(repo, "suppliers", "spec-standard.mjs")).href);
const dir = path.join(repo, "suppliers", "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const m = await SC.localSource(list);
fs.writeFileSync(out, JSON.stringify([...m].map(([key, fields]) => ({ key, fields }))));
// Bản ĐỦ trường (như bước 1 dumpall.mjs) để so: chỉ khác số trường không đọc.
fs.writeFileSync(outAll, JSON.stringify(SS.standardOf(list).filter((d) => d.part === "controller").map((d) => ({ key: d.key, fields: d.fields }))));
const KEEP = ["value", "unit", "cond", "missing", "suppliers", "origin"];
const slim = (it) => Object.fromEntries(KEEP.filter((k) => it[k] !== undefined).map((k) => [k, it[k]]));
const remote = new Map(JSON.parse(fs.readFileSync(thu, "utf8")).remote.map((d) => [d.key, d.fields]));
let same = 0, diff = [], onlyL = [], onlyR = [], vals = 0;
for (const [k, f] of m) {
  if (!remote.has(k)) { if (Object.keys(f).length) onlyL.push(k); continue; }
  const a = JSON.stringify(Object.fromEntries(Object.entries(f).map(([x, l]) => [x, l.map(slim)]).sort()));
  const b = JSON.stringify(Object.fromEntries(Object.entries(remote.get(k)).sort()));
  vals += Object.values(f).flat().length;
  if (a === b) same++; else diff.push(k);
}
for (const [k, f] of remote) if (!m.has(k) && Object.keys(f).length) onlyR.push(k);
console.log(JSON.stringify({ local: m.size, withData: [...m.values()].filter((f) => Object.keys(f).length).length, remote: remote.size, same, diff, onlyLocal: onlyL, onlyRemote: onlyR, values: vals,
  rawMissing: [...m.values()].flatMap((f) => Object.values(f).flat()).filter((it) => typeof it.raw !== "string").length, bytes: fs.statSync(out).size }));

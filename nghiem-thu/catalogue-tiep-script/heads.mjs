// in dấu nhận (mọi dòng tiêu đề từ dòng "DIESEL GENSET" cuối trước dòng máy đầu tới trước dòng máy đầu) của từng tệp saonon
import fs from "node:fs";
const dir = process.argv[2];
for (const f of process.argv.slice(3)) {
  const lines = fs.readFileSync(`${dir}/${f}.txt`, "utf8").split(/\r?\n/).map((l) => l.trim());
  const first = lines.findIndex((l) => /^\| S\d/.test(l));
  let at = -1;
  for (let i = first - 1; i >= 0; i--) if (/^(\| )?DIESEL GENSET( \| DIESEL GENSET)?$/.test(lines[i])) { at = i; break; }
  const k = lines.slice(0, at + 1).filter((l) => l === lines[at]).length;
  console.log(f, "nth", k, JSON.stringify(lines.slice(at, first)));
}

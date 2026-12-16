// Soát #1800: n5009 (69 dòng, 138 bản ghi) so với chữ thô PDF 2023 (parse tự viết).
import fs from "node:fs";
const S = "/tmp/claude-0/s/941513275904/scratchpad/";
const raw = fs.readFileSync(S + "txt/pdf-dot-3/text/saonon/20231220145229031.txt", "utf8").split("\n");
const cells = (l) => l.replace(/^\|\s*/, "").split(/\s*\|\s*/).map((c) => c.trim());
const MODEL = /^S\d{2,4}[A-Z]{2,3}$/;
const int = (c) => /^\d+$/.test(c), num = (c) => /^\d+(\.\d+)?$/.test(c), dims = (c) => /^\d{3,5}[*×x]\d{3,5}[*×x]\d{3,5}$/.test(c), code = (c) => /^[A-Za-z0-9][A-Za-z0-9.\-]*\d[A-Za-z0-9.\-]*$/.test(c), cyl = (c) => /^\d{1,2}[LV]$/.test(c);
const is16 = (c) => c.length === 16 && MODEL.test(c[0]) && [1, 2, 3, 4].every((i) => int(c[i])) && num(c[5]) && dims(c[6]) && int(c[7]) && dims(c[8]) && int(c[9]) && code(c[10]) && num(c[11]) && cyl(c[12]) && num(c[13]) && num(c[14]) && code(c[15]);
const is12 = (c) => c.length === 12 && MODEL.test(c[0]) && [1, 2, 3, 4].every((i) => int(c[i])) && num(c[5]) && code(c[6]) && num(c[7]) && int(c[8]) && int(c[9]) && /^\d+\*?$/.test(c[10]) && code(c[11]);
const found = [], rejected = [];
raw.forEach((l, ln) => {
  if (!l.startsWith("|") && !MODEL.test(l.split(/\s/)[0])) return;
  const c = cells(l);
  const idx = c.map((x, i) => (MODEL.test(x.split(" ")[0]) ? i : -1)).filter((i) => i >= 0);
  for (const i of idx) {
    const s16 = c.slice(i, i + 16), s12 = c.slice(i, i + 12);
    if (is16(s16)) found.push({ ln: ln + 1, kind: "16", c: s16 });
    else if (is12(s12) && (c.length === i + 12 || c.length === 28 || c.length >= i + 12)) found.push({ ln: ln + 1, kind: "12", c: s12 });
    else rejected.push([ln + 1, c.length, c.slice(i, i + 3).join("|"), l.slice(0, 60)]);
  }
});
console.log("dòng đủ dạng (tự parse):", found.length, "=", found.filter((f) => f.kind === "16").length, "(16 ô) +", found.filter((f) => f.kind === "12").length, "(12 ô SYM)");
console.log("ứng viên model bị loại (không đủ dạng):"); rejected.forEach((r) => console.log("  ", r.join(" | ")));
// bảng lưu
const j = JSON.parse(fs.readFileSync(S + "w/p1800/suppliers/cn/saonon.json", "utf8"));
const rows = j.specTables.filter((t) => t.n === 5009).flatMap((t) => t.rows.map((r) => ({ t: t.title, c: cells(r), r })));
console.log("dòng bảng n5009:", rows.length);
const key16 = (c) => [c[0], c[1], c[2], c[3], c[4], c[10], c[15], c[5], c[6], c[7], c[8], c[9], c[11], c[12], c[13]].join("|");
const key12 = (c) => [c[0], c[1], c[2], c[3], c[4], c[6], c[11], c[5], c[7], c[8], c[9]].join("|");
const exp = new Map(found.map((f) => [f.kind === "16" ? key16(f.c) : key12(f.c), f]));
const have = new Map(rows.map((r) => [r.c.join("|"), r]));
let miss = 0, extra = 0;
for (const [k, f] of exp) if (!have.has(k)) { console.log("  thô đủ dạng mà bảng KHÔNG có:", f.ln, f.c[0], f.kind); miss++; }
for (const [k, r] of have) if (!exp.has(k)) { console.log("  bảng có mà thô KHÔNG khớp:", r.r); extra++; }
console.log("bảng thiếu so với thô:", miss, "; bảng thừa:", extra);
// ghi nhớ ngoại lệ tác giả bỏ: dòng đủ dạng của tôi mà không vào bảng
fs.writeFileSync(S + "out/found5009.json", JSON.stringify(found));

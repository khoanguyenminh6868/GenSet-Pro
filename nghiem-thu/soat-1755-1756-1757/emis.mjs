// Soát độc lập #1756: mọi mục khí thải của mọi doc động cơ (bản chuẩn thật): hiển thị cũ (to-may.js của #1752) ↔ mới (#1756) so với chữ nguồn (raw).
import fs from "node:fs";
import path from "node:path";
const [,, docsDir, oldDir, newDir, outFile] = process.argv;
function loadTM(dir) { const win = {}; new Function("window", "module", fs.readFileSync(path.join(dir, "web", "to-may.js"), "utf8"))(win, undefined); return win.GenbidToMay; }
const A = loadTM(oldDir), B = loadTM(newDir);
const roman = { "Ⅰ": "1", "Ⅱ": "2", "Ⅲ": "3", "Ⅳ": "4", "Ⅴ": "5", "I": "1", "II": "2", "III": "3", "IV": "4", "V": "5", "VI": "6" };
let items = 0, nullScale = 0, sameNonNull = 0, diffNonNull = [], rows = new Map(), bad = [];
for (const f of fs.readdirSync(docsDir)) {
  if (!f.startsWith("engine-")) continue;
  const d = JSON.parse(fs.readFileSync(path.join(docsDir, f), "utf8"));
  for (const it of d.fields?.emission || []) {
    items++;
    const vals = Array.isArray(it.value) ? it.value : [it.value];
    const a = A.partItem("engine", "emission", it), b = B.partItem("engine", "emission", it);
    const hasNull = vals.some((x) => x && typeof x === "object" && x.scale == null);
    if (!hasNull) { if (JSON.stringify(a) === JSON.stringify(b)) sameNonNull++; else diffNonNull.push({ f, raw: it.raw, a, b }); continue; }
    nullScale++;
    const k = [it.raw, JSON.stringify(vals), a.text, b.text, JSON.stringify(b.notes)].join(" ¦ ");
    if (!rows.has(k)) rows.set(k, { n: 0, raw: it.raw, vals, a: a.text, b: b.text, notes: b.notes, ex: f });
    rows.get(k).n++;
    // đối chiếu độc lập: mỗi phần tử scale null → hiển thị "<word> <level>" mà word phải có trong raw
    const parts = b.text.split(", ");
    vals.forEach((x, i) => {
      if (!x || typeof x !== "object") return;
      if (x.scale != null) return;
      const shown = parts[i] ?? "";
      const raw = String(it.raw ?? "");
      const w = /^(Tier|Stage)\b/.exec(shown)?.[1];
      if (w === "Tier" && !/tier|\bT\s*\d/i.test(raw)) bad.push({ f, raw, shown, why: "Tier không có trong chữ nguồn" });
      if (w === "Stage" && !/stage/i.test(raw)) bad.push({ f, raw, shown, why: "Stage không có trong chữ nguồn" });
      if (!w && /tier|stage/i.test(raw) && x.word) bad.push({ f, raw, shown, why: "có word mà không hiện" });
      const lv = String(x.level ?? ""); const mm = /(\d+[A-Za-z]?)$/.exec(shown); if (lv && (!mm || mm[1] !== lv)) bad.push({ f, raw, shown, why: `mức hiện ${mm?.[1]} ≠ level ${lv}` });
      // mức trong chữ nguồn
      const rl = [...raw.matchAll(/(?:tier|stage|\bT)\s*([0-9]+[A-Za-z]?|[IVⅠⅡⅢⅣⅤ]+[ABab]?)\b/gi)].map((m) => m[1]);
      const norm = (s) => String(s).replace(/[ⅠⅡⅢⅣⅤ]/g, (c) => roman[c]).toUpperCase().replace(/^(IV|V|I{1,3})(?=[AB]?$)/, (r) => roman[r] || r);
      if (rl.length && !rl.map(norm).includes(norm(lv))) bad.push({ f, raw, shown, why: `mức ${lv} không có trong chữ nguồn (${rl.join("/")})` });
    });
  }
}
const out = [`mục khí thải=${items}; có thang null=${nullScale}; mục không thang null giống cũ=${sameNonNull}; khác cũ=${diffNonNull.length}; bất thường=${bad.length}`];
out.push("\n== mục không-null đổi hiển thị:", ...diffNonNull.slice(0, 20).map((x) => JSON.stringify(x)));
out.push("\n== bất thường:", ...bad.slice(0, 50).map((x) => JSON.stringify(x)));
out.push("\n== mục có thang null (n | chữ nguồn | value | cũ → mới | ghi chú):");
for (const r of [...rows.values()].sort((x, y) => y.n - x.n)) out.push(`${r.n}\t${r.raw}\t${JSON.stringify(r.vals)}\t${r.a || "∅"} → ${r.b}\t${JSON.stringify(r.notes)}\t${r.ex}`);
fs.writeFileSync(outFile, out.join("\n"));
console.log(out[0], "dạng khác nhau:", rows.size);

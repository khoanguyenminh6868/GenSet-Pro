// Quét mọi ô bảng trong cn/ kết thúc bằng <số>CC: in NCC, n, vị trí ô, ô tiêu đề cùng cột, ô.
import fs from "node:fs";
import path from "node:path";
const dir = process.argv[2];
const cnt = new Map();
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  for (const t of s.specTables || []) {
    const h0 = (t.header && t.header[0]) || ""; const hdr = Array.isArray(h0) ? h0 : String(h0).split("|").map((c) => c.trim()).filter(Boolean);
    for (const r of t.rows || []) {
      const cells = Array.isArray(r) ? r : String(r).split("|").map((c) => c.trim()).filter(Boolean);
      cells.forEach((c, i) => {
        const v = String(c).trim();
        if (/\d\s?cc$/i.test(v) && /[a-z]/i.test(v.replace(/cc$/i, ""))) {
          const k = `${s.id}\t${t.n}\t${i}\t${hdr[i] || ""}\t${v}`;
          cnt.set(k, (cnt.get(k) || 0) + 1);
        }
      });
    }
  }
}
for (const [k, n] of [...cnt].sort()) console.log(`${k}\t${n}`);

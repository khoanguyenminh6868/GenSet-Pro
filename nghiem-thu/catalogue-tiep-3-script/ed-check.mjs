// Soát chéo bản in: mỗi dòng ghép (16 ô EN) phải có ở bản Trung / Nga cùng tờ. Cách 1: dãy 16 ô liền nhau trong dòng chảy ô của cả tệp
// (bỏ khoảng trắng). Cách 2 (không liền): cụm dòng ở bản kia bắt đầu bằng cùng model, ghép 1–3 dòng ngay dưới, so 16 ô đầu.
// node ed-check.mjs <joins.json> <thư mục chữ>
import fs from "node:fs";
const [JF, D] = process.argv.slice(2);
const PAIR = { "20190627034437862": ["20190627111737440", "20190716044727617"], "20190627035137518": ["20190627111935268", "2019071604501805"], "20190627035242674": ["20190627112157565", "20190716044241180"], "20190627035317330": ["20190627113032237"], "20190627042228893": ["20190627113216127"], "20190627043433565": ["20190627113642752", "20190716050917024"], "20190627043534034": ["20190627113837018", "20190716051021274"], "20190627043645877": ["20190627113957127", "20190716051111102"] };
const norm = (c) => c.replace(/\s/g, "").replace(/[×xX]/g, "*");
const cellsOf = (l) => l.trim().replace(/^\|/, "").split("|").map((c) => norm(c.trim()));
const J = JSON.parse(fs.readFileSync(JF, "utf8")).filter((x) => !x.none && x.lines[0].indexOf("S90AC") < 0);
const res = [];
for (const x of J) for (const r of x.rows) {
  const want = cellsOf(r.row);
  for (const [i, f] of (PAIR[x.file] || []).entries()) {
    const ed = i ? "RU" : "CN";
    const lines = fs.readFileSync(`${D}/${f}.txt`, "utf8").split(/\r?\n/).filter((l) => l.trim().startsWith("|"));
    const stream = lines.flatMap(cellsOf);
    let how = null;
    for (let k = 0; k + 16 <= stream.length && !how; k++) if (want.every((c, j) => stream[k + j] === c)) how = "liền";
    // cách 2: mọi ô khác "/" "—" của dòng có trong cụm 1–4 dòng của bản kia bắt đầu ở dòng chứa model, đúng thứ tự
    if (!how) {
      for (let a = 0; a < lines.length && !how; a++) {
        const c0 = cellsOf(lines[a]); if (!c0.includes(want[0])) continue;
        const pool = lines.slice(a, a + 4).flatMap(cellsOf);
        let p = pool.indexOf(want[0]), okk = p >= 0;
        for (const c of want.slice(1)) { if (!okk) break; const q = pool.indexOf(c, p + 1); if (q < 0) okk = false; else p = q; }
        if (okk) how = "theo thứ tự trong cụm 4 dòng";
      }
    }
    // khác: ô nào khác so với dòng bản kia cùng model (nếu có)
    let diff = "";
    if (!how) {
      const cand = stream.map((c, k) => (c === want[0] ? stream.slice(k, k + 16) : null)).filter(Boolean);
      diff = cand.map((c) => want.map((w, j) => (w === c[j] ? null : `${j + 1}:${w}≠${c[j]}`)).filter(Boolean).join(",")).join(" || ");
    }
    res.push([x.file, want[0], want[12], ed, how || "KHÔNG THẤY", diff].join("\t"));
  }
}
console.log(res.join("\n"));

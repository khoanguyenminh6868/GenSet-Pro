// node topcmp.mjs <main.json> <br.json> <out.tsv> — top 30 main ↔ nhánh genmac-tiep-2; mỗi dòng vào / ra xếp lý do:
//  A dòng catalogue genmac mới (39 máy GM_ROWS) vào; B dòng bảng Tìm NCC cũ của 39 máy đó ra; P PYREX G141BS ra (drop);
//  S ALPHA GU40IO (bỏ xi lanh); C dòng genmac khác; D NCC khác cùng động cơ với dòng genmac đổi trong lượt; E ranh top 30 (lượt có A–D)
import fs from "node:fs";
const [A, B, out] = process.argv.slice(2);
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const NEW = ["ZEUS G800CO", "GAMMA G180JO", "ALPHA G60DO", "EXPERT G250VO", "EXPERT G300VO", "EXPERT G330VO", "EXPERT G350VO", "EXPERT G380VO", "EXPERT G400VO", "EXPERT G450VO", "EXPERT G505VO", "EXPERT G590VO", "EXPERT G650VO", "EXPERT G700VO", "EXPERT G750VO", "DUPLEX G15YO", "DUPLEX G20YO-E3", "ALPHA G30YO", "ALPHA G35YO", "ALPHA G40YO", "ALPHA G45YO", "EXPERT G308DSO", "EXPERT G450DSO", "EXPERT G500DSO", "EXPERT G635DSO", "EXPERT G750DSO", "EXPERT G800DSO", "DUPLEX G10PO-E3", "DUPLEX G13PO-E3", "DUPLEX G20PO-E3", "BETA G80PO-E3", "GAMMA G100PO-E3", "GAMMA G130PO-E3", "GAMMA G150PO-E3", "ALPHA G30YO-E3", "ALPHA G35YO-E3", "ALPHA G40YO-E3", "ALPHA G45YO-E3"].map((m) => m.replace(/[^A-Z0-9]/gi, "").toUpperCase());
const rowOf = (v) => v.split("||").slice(1).join("||");
const modelOf = (v) => { const r = rowOf(v); return r.startsWith("|") ? (r.split("|")[1] || "").replace(/[^A-Z0-9]/gi, "").toUpperCase() : r.replace(/[^A-Z0-9]/gi, "").toUpperCase(); };
// dòng bảng cũ là chữ dính không dấu "|": model = tiền tố DÀI NHẤT trong danh sách ("ALPHAG30YOE3…" là ALPHA G30YO-E3, không G30YO)
const isNew = (v) => { const m = modelOf(v); return rowOf(v).startsWith("|") ? NEW.find((x) => m === x) : NEW.filter((x) => m.startsWith(x)).sort((p, q) => q.length - p.length)[0]; };
const cnt = { luot: 0, doi: 0, chiDoiCho: 0 }, rows = [];
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  cnt.luot++;
  const x = a[k]?.top || [], y = b[k]?.top || [];
  if (JSON.stringify(x) === JSON.stringify(y)) continue;
  cnt.doi++;
  const xs = new Set(x), ys = new Set(y);
  if (x.length === y.length && [...x].sort().join() === [...y].sort().join()) { cnt.chiDoiCho++; rows.push([k, "=", "đổi chỗ", ""].join("\t")); continue; }
  const turn = [...y.filter((v) => !xs.has(v)).map((v) => [k, "+", v]), ...x.filter((v) => !ys.has(v)).map((v) => [k, "-", v])];
  const gmEng = new Set(turn.filter((t) => t[2].startsWith("genmac|")).map((t) => t[2].split("|")[1]));
  for (const t of turn) {
    const v = t[2], sup = v.split("|")[0], ek = v.split("|")[1], cat = rowOf(v).startsWith("|");
    let why;
    if (sup === "genmac" && /PYREXG141BS/.test(modelOf(v))) why = "P PYREX G141BS (drop)";
    else if (sup === "genmac" && /ALPHAGU40IO/.test(modelOf(v))) why = "S ALPHA GU40IO (bỏ xi lanh)";
    else if (sup === "genmac" && t[1] === "+" && cat && isNew(v)) why = "A dòng catalogue mới (GM_ROWS)";
    else if (sup === "genmac" && t[1] === "-" && !cat && isNew(v)) why = "B dòng bảng Tìm NCC cũ (39 bảng xoá)";
    else if (sup === "genmac") why = "C dòng genmac khác";
    else if (gmEng.has(ek)) why = "D NCC khác cùng động cơ";
    else why = "?";
    t.push(why);
  }
  const has = turn.some((t) => t[3] !== "?");
  for (const t of turn) { if (t[3] === "?" && has) t[3] = "E ranh top 30"; const c = `${t[3]} ${t[1] === "+" ? "vào" : "ra"}`; cnt[c] = (cnt[c] || 0) + 1; rows.push([t[0], t[1], t[3], t[2].slice(0, 240)].join("\t")); }
}
console.log(JSON.stringify(cnt, null, 1));
fs.writeFileSync(out, rows.join("\n") + "\n");

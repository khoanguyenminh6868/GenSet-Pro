// node topcmp.mjs <main.json> <br.json> <tsv out> — top 30 main ↔ nhánh genmac-tiep. Khoá dòng genmac của nhánh có thêm ô cm3: so sau
// khi bỏ ô đó (dòng catalogue 50 Hz 8 ô → bỏ ô 7; 60 Hz 9 ô → bỏ ô 8). Mỗi dòng vào / ra xếp lý do:
//  A dòng genmac mới (máy chấm nghìn, động cơ có trong GM_THOUSANDS), B dòng genmac bảng cũ ra (17 bảng thay), C dòng genmac đổi thứ hạng
//  vì số dung tích / xi lanh mới, D dòng NCC khác cùng động cơ với dòng genmac đổi, E ranh top 30 (lượt có dòng A–D), KHÁC.
import fs from "node:fs";
const [A, B, out] = process.argv.slice(2);
const a = JSON.parse(fs.readFileSync(A, "utf8")), b = JSON.parse(fs.readFileSync(B, "utf8"));
const NEWM = new Set(["ZEUSG1000PO","ZEUSG1150PO","ZEUSG1260PO","ZEUSG1500PO","ZEUSG1700PO","ZEUSG2000PO","ZEUSG2250PO","EXTREMEG1000PS","EXTREMEG1150PS","EXTREMEG1260PS","EXTREMEG1500PS","EXTREMEG1700PS","ZEUSG1010CO","ZEUSG1250CO","EXTREMEG1010CS","EXTREMEG1250CS","ZEUSG1000BO","ZEUSG1150BO","ZEUSG1250BO","ZEUSG1500BO","ZEUSG1700BO","ZEUSG2000BO","ZEUSG2500BO","PLATINUMG1000BS","EXTREMEG1150BS","EXTREMEG1250BS","EXTREMEG1500BS","EXPERTG900DSO","ZEUSRGU1101PO","ZEUSRGU1301PO","ZEUSGU1601PO","EXTREMEGU1101PS","EXTREMERGU1301PS","EXTREMEGU1601PS","ZEUSGU1001CO","ZEUSGU1601CO","EXTREMEGU1001CS","EXTREMEGU1311CS","EXTREMEGU1601CS"]);
const OLD = new Set(["ZEUSG1000PO", "ZEUSG1150PO", "ZEUSG1260PO", "ZEUSG1500PO", "ZEUSG1700PO", "ZEUSG2000PO", "ZEUSG2250PO", "ZEUSG1010CO", "ZEUSG1250CO", "ZEUSG1000BO", "ZEUSG1150BO", "ZEUSG1250BO", "ZEUSG1500BO", "ZEUSG1700BO", "ZEUSG2000BO", "ZEUSG2500BO", "EXPERTG900DSO"]);
const norm = (v) => {
  const [sup, ek, ...rest] = v.split("|");
  if (sup !== "genmac") return v;
  const line = v.split("||").slice(1).join("||"), c = line.split("|");
  // khoá dòng của do-gop = keyOf(chữ dòng): ô là chuỗi đã bỏ dấu; dòng catalogue nhánh có thêm ô cm3 trước ô kg
  return { sup, ek, line, cells: c };
};
// nhánh: dòng catalogue genmac = "genmac|<động cơ>|<đầu phát>||" + "|MODEL|…|cyl|cm3|kg" (9 ô 50 Hz / 10 ô 60 Hz kể cả ô rỗng đầu)
const key = (v) => {
  if (!v.startsWith("genmac|")) return v;
  const i = v.indexOf("||"), head = v.slice(0, i), c = v.slice(i + 2).split("|");
  return c.length >= 9 ? `${head}||${[...c.slice(0, -2), c[c.length - 1]].join("|")}` : v;
};
const cnt = { luot: 0, doi: 0, chiDoiCho: 0 }, rows = [];
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  cnt.luot++;
  const x = (a[k]?.top) || [], y0 = (b[k]?.top) || [];
  const y = y0.map((v) => (v.startsWith("genmac|") && b[k] ? v : v));
  const xk = x.map((v) => v), yk = y.map((v) => (v.startsWith("genmac|") ? key(v) : v));
  // dòng genmac của main không có ô cm3: khoá giữ nguyên
  if (JSON.stringify(xk) === JSON.stringify(yk)) continue;
  cnt.doi++;
  const xs = new Set(xk), ys = new Set(yk);
  if (xk.length === yk.length && [...xk].sort().join() === [...yk].sort().join()) { cnt.chiDoiCho++; rows.push([k, "=", "đổi chỗ", ""].join("\t")); continue; }
  const turn = [];
  for (const [s, v] of [...yk.filter((v) => !xs.has(v)).map((v) => ["+", v]), ...xk.filter((v) => !ys.has(v)).map((v) => ["-", v])]) turn.push([k, s, v]);
  const gmEng = new Set(turn.filter((t) => t[2].startsWith("genmac|")).map((t) => t[2].split("|")[1]));
  for (const t of turn) {
    const [sup, ek] = t[2].split("|"), gm = t[2].replace(/[^A-Z0-9|]/gi, "").toUpperCase();
    let why;
    const model = (t[2].split("||")[1] || "").split("|").filter(Boolean)[0] || "";
    if (sup === "genmac" && t[1] === "+" && NEWM.has(model)) why = "A dòng genmac mới (chấm nghìn)";
    else if (sup === "genmac" && t[1] === "-" && [...OLD].some((m) => model.startsWith(m))) why = "B dòng genmac bảng Tìm NCC cũ ra (máy chấm nghìn)";
    else if (sup === "genmac") why = "C dòng genmac đổi hạng";
    else if (gmEng.has(ek)) why = "D NCC khác cùng động cơ";
    else why = "?";
    t.push(why);
  }
  const has = turn.some((t) => t[3] !== "?");
  for (const t of turn) { if (t[3] === "?" && has) t[3] = "E ranh top 30"; const c = `${t[3]} ${t[1] === "+" ? "vào" : "ra"}`; cnt[c] = (cnt[c] || 0) + 1; rows.push([t[0], t[1], t[3], t[2].slice(0, 240)].join("\t")); }
}
console.log(JSON.stringify(cnt, null, 1));
fs.writeFileSync(out, rows.join("\n") + "\n");

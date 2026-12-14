// quote.mjs <wt> <vdiff.tsv> <out.tsv> : mỗi ô "them" / "ban-ghi-them" (lees) → dòng chữ tờ (sources/lees-power/<n>.md) chứa NHÃN của ô
// và GIÁ TRỊ (so sau khi bỏ khoảng trắng). Nhãn theo khoá (mã riêng, không dùng bộ đọc). In số ô không thấy / thấy nhiều dòng khác số.
import fs from "node:fs"; import path from "node:path";
const [, , WT, IN, OUT] = process.argv;
const LAB = {
  voltage: [/^\| Voltage \| V \|/, /^\| V \| \d/], speed: [/^\| Rated speed \| rpm \|/],
  fuel: [/Fuel Consumption 100% load \| L\/H/, /At 100% of power rating/, /^\| L\/H \|/], fuel75: [/Fuel Consumption 75% load \| L\/H/, /At 75% of power rating/, /^\| L\/H \|/],
  fuel50: [/Fuel Consumption 50% load \| L\/H/, /At 50% of power rating/, /^\| L\/H \|/],
  excit: [/^\| Exciter type \|/], avr: [/^\| Voltage regulator \|/], insul: [/^\| Insulation \|/], vreg: [/^\| full-load\(with < 0\.5% drift due \|/],
  cyl: [/Cylinder/], bore: [/Bore/], disp: [/Displacement/], compr: [/Compression/i], oil: [/Lube Oil Capacity/],
};
const sq = (s) => String(s).replace(/\s+/g, "");
const out = [["ban_ghi", "o", "gia_tri", "dong_nguyen_van", "kiem"].join("\t")], cnt = {};
const lines = fs.readFileSync(IN, "utf8").split("\n").slice(1).filter(Boolean).map((l) => l.split("\t"));
const cells = [];
for (const [t, k, o, , b] of lines) {
  if (t === "them") cells.push([k, o, b]);
  if (t === "ban-ghi-them") for (const kv of b.split("; ")) { const i = kv.indexOf("="); cells.push([k, kv.slice(0, i), kv.slice(i + 1)]); }
}
for (const [k, o, vRaw] of cells) {
  const n = k.split("|")[0], L = fs.readFileSync(path.join(WT, "suppliers/sources/lees-power", n + ".md"), "utf8").split("\n").slice(4).map((l) => l.trim());
  const v = vRaw.replace(/ \[[^\]]*\]$/, "");
  let res, q = "";
  if (o.startsWith("power.")) {
    const re = new RegExp(`(^|[| ])${v.replace(".", "\\.")}($|[ |])`);
    const hit = L.filter((l) => l.startsWith("|") && re.test(l) && /kVA|kW|Standby|Prime|Power/.test(l));
    res = hit.length ? "co" : "KHONG"; q = hit.join(" / ");
  } else if (o === "makes" || o === "other") { res = "bo-qua"; }
  else {
    const key = o.replace(/^spec\./, "").replace(/\|.*/, ""), labs = LAB[key] || [/./];
    const esc = sq(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), bound = new RegExp(`(?<!\\d)(?<!\\d\\.)${esc}(?!\\d)(?!\\.\\d)`);
    const hit = L.filter((l) => labs.some((r) => r.test(l)) && bound.test(sq(l)));
    res = hit.length ? "co" : "KHONG"; q = hit.join(" / ");
  }
  cnt[res] = (cnt[res] || 0) + 1;
  out.push([k, o, vRaw, q, res].join("\t"));
}
fs.writeFileSync(OUT, out.join("\n") + "\n");
console.log(cells.length, "ô", JSON.stringify(cnt));
for (const r of out.filter((x) => x.endsWith("\tKHONG")).slice(0, 15)) console.log(r);

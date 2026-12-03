// node tsv.mjs <ctl.json> <norm.mjs-dir> <out.tsv>: mọi giá trị bản chuẩn của 13 trường chưa hiện, một dòng một giá trị.
import fs from "node:fs";
const [ctlJson, out] = process.argv.slice(2);
const { docs } = JSON.parse(fs.readFileSync(ctlJson, "utf8"));
const norm = new Map(fs.readFileSync(new URL("./norm.tsv", import.meta.url), "utf8").trim().split("\n").slice(1).map((l) => l.split("\t")).map((c) => [`${c[0]}|${c[2]}|${c[3]}`, c[4]]));
const F = ["protections", "alarms", "prot_overcurrent", "prot_earth_fault", "prot_reverse_power", "prot_mains_decoupling", "emergency_stop", "display", "languages", "event_log", "io", "max_sets", "ul"];
const rows = [];
for (const fid of F) for (const d of docs) for (const it of d.f[fid] || []) {
  const v = typeof it.value === "object" ? JSON.stringify(it.value) : String(it.value);
  rows.push([fid, d.brand, d.key, v, it.cond ? JSON.stringify(it.cond) : "", norm.get(`${fid}|${d.key}|${v}`) || "", it.src?.supplierId || "", it.src?.n ?? "", it.suppliers ?? "", String(it.raw || "").replace(/\s+/g, " ").slice(0, 200)].join("\t"));
}
fs.writeFileSync(out, "truong\thang\tmodel\tgia_tri\tdieu_kien\tten_chuan_de_xuat\tncc\tn\tso_ncc\tdong_nguon\n" + rows.join("\n") + "\n");
console.log(rows.length);

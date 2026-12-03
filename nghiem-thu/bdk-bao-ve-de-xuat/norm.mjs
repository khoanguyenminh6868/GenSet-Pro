// node norm.mjs <ctl.json> <out.tsv>: thử bảng đồng nghĩa ĐỀ XUẤT cho `protections` (theo mã ANSI + chữ) trên MỌI giá trị bản chuẩn;
// đếm tên chuẩn, model, ca không xếp được; đối chiếu bool prot_* với danh sách.
import fs from "node:fs";
const [ctlJson, out] = process.argv.slice(2);
const { docs } = JSON.parse(fs.readFileSync(ctlJson, "utf8"));
// [id chuẩn, tên Việt, nhóm, mã ANSI (regex trên mã), chữ (regex trên tên, cho mục không mã)]
export const CANON = [
  ["overspeed", "Quá tốc độ", "dong-co", /^12$/, /^over-?speed$/i],
  ["underspeed", "Thấp tốc độ", "dong-co", /^14$/, /^under-?speed$/i],
  ["aux_undervoltage", "Thấp áp nguồn phụ / ắc quy", "nguon-phu", /^27(X|DC)$/, /low battery voltage/i],
  ["aux_overvoltage", "Quá áp nguồn phụ / ắc quy", "nguon-phu", /^59(X|DC)$/, null],
  ["bus_undervoltage", "Thấp áp thanh cái / lưới", "luoi", null, null],
  ["bus_overvoltage", "Quá áp thanh cái / lưới", "luoi", null, null],
  ["bus_underfrequency", "Thấp tần thanh cái / lưới", "luoi", null, null],
  ["bus_overfrequency", "Quá tần thanh cái / lưới", "luoi", null, null],
  ["undervoltage", "Thấp áp", "may-phat", /^27P?$/, null],
  ["overvoltage", "Quá áp", "may-phat", /^59P?$/, null],
  ["underfrequency", "Thấp tần", "may-phat", /^81[UL]$/, null],
  ["overfrequency", "Quá tần", "may-phat", /^81[OH]$/, null],
  ["rocof", "Tốc độ biến thiên tần số (ROCOF)", "hoa-luoi", /^81R$/, null],
  ["vector_shift", "Nhảy pha (vector shift)", "hoa-luoi", /^78$/, null],
  ["earth_fault", "Chạm đất", "may-phat", /^(50G|50N|51N|64)$/, null],
  ["directional_oc", "Quá dòng có hướng", "may-phat", /^67$/, null],
  ["overcurrent", "Quá dòng", "may-phat", /^(50|51)(TD|P|V|C)?(\/(50|51)(TD|P|V)?)*$/, null],
  ["breaker_fail", "Hỏng máy cắt", "may-phat", /^50BF$/, null],
  ["current_unbalance", "Lệch dòng / dòng thứ tự nghịch", "may-phat", /^46$/, null],
  ["phase_sequence", "Sai thứ tự pha", "may-phat", null, /phase sequence/i],
  ["voltage_unbalance", "Lệch áp / áp thứ tự nghịch", "may-phat", /^47$/, null],
  ["reverse_power", "Công suất ngược", "may-phat", /^32R$/, null],
  ["loss_excitation", "Mất kích từ / nhận công suất phản kháng", "may-phat", /^(40|32RV)$/, null],
  ["over_excitation", "Quá kích từ / phát công suất phản kháng", "may-phat", /^32FV$/, null],
  ["overload", "Quá tải", "may-phat", /^(32|32P|32F)$/, /^(overload|excess power)$/i],
  ["undercurrent", "Thấp dòng", "may-phat", /^37$/, null],
  ["thermal", "Nhiệt độ (giám sát nhiệt)", "may-phat", /^49T?$/, null],
  ["fail_to_start", "Khởi động không thành", "dong-co", null, /^start fail$/i],
  ["fail_to_stop", "Dừng không thành", "dong-co", null, /^stop fail$/i],
  ["low_temperature", "Nhiệt độ thấp", "dong-co", null, /^low temperature$/i],
  ["mains_phase_order", "Sai thứ tự pha lưới", "luoi", null, /^mains phase order fail$/i],
];
const canonOf = (name) => {
  const m = String(name).match(/^(.*)\s\(ANSI ([^)]+)\)$/), text = m ? m[1] : String(name), code = m ? m[2] : null;
  const bus = /busbar|mains/i.test(text);
  if (bus && code) {
    if (/^27/.test(code)) return "bus_undervoltage"; if (/^59/.test(code)) return "bus_overvoltage";
    if (/^81U/.test(code)) return "bus_underfrequency"; if (/^81O/.test(code)) return "bus_overfrequency";
  }
  if (code === "47" && /phase sequence/i.test(text)) return "phase_sequence";
  for (const [id, , , re, tx] of CANON) { if (code && re && re.test(code)) return id; if (!code && tx && tx.test(text)) return id; }
  return null;
};
const rows = [], per = new Map(), none = [];
for (const fid of ["protections", "alarms"]) for (const d of docs) for (const it of d.f[fid] || []) {
  const c = canonOf(it.value); rows.push([fid, d.brand, d.key, it.value, c || "?"].join("\t"));
  if (!c) { none.push(`${d.key}: ${it.value}`); continue; }
  if (!per.has(c)) per.set(c, { models: new Set(), raw: new Set(), fid: new Set() }); const p = per.get(c); p.models.add(d.key); p.raw.add(it.value.replace(/\s\(ANSI [^)]+\)$/, "")); p.fid.add(fid);
}
for (const [id, vi, grp] of CANON) { const p = per.get(id); if (p) console.log([id, vi, grp, [...p.fid].join(","), p.models.size, p.raw.size, [...p.raw].join(" | ")].join("\t")); }
console.log("không xếp được:", none.length, none.slice(0, 20).join("; "));
const distinctRaw = new Set(rows.map((r) => r.split("\t")[3])).size;
console.log("giá trị thô khác nhau", distinctRaw, "→ tên chuẩn", per.size);
// bool prot_* ↔ danh sách
const PAIR = { prot_overcurrent: "overcurrent", prot_earth_fault: "earth_fault", prot_reverse_power: "reverse_power", prot_mains_decoupling: ["rocof", "vector_shift"] };
for (const [b, c] of Object.entries(PAIR)) {
  const cs = [].concat(c), withB = docs.filter((d) => d.f[b]?.length), withL = docs.filter((d) => (d.f.protections || []).some((it) => cs.includes(canonOf(it.value))));
  const both = withB.filter((d) => withL.includes(d)).length;
  console.log(`${b}: bool ${withB.length}, danh sách ${withL.length}, cả hai ${both}, chỉ danh sách ${withL.length - both}, chỉ bool ${withB.length - both}`);
}
const es = docs.filter((d) => d.f.emergency_stop?.length).length; console.log("emergency_stop bool", es);
fs.writeFileSync(out, "truong\thang\tmodel\tgia_tri_nguon\tten_chuan_de_xuat\n" + rows.join("\n") + "\n");

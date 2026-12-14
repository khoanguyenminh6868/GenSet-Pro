// node mktsv.mjs <load2.tsv> <cell.tsv> <out.tsv> — bảng chi tiết cho báo cáo koten-ocr-2 (mọi dòng đổi / thêm / không nạp + lý do).
import fs from "node:fs";
const [, , lf, cf, of] = process.argv;
const L = fs.readFileSync(lf, "utf8").trim().split("\n").map((l) => l.split("\t"));
const Cc = fs.readFileSync(cf, "utf8").trim().split("\n").map((l) => l.split("\t"));
const chk = new Map(Cc.map((c) => [c[2] + "|" + c[3], c]));
const out = [["loai", "muc", "n", "to_may", "dong_co", "cong_suat_prime_kW/kVA/standby_kW/kVA", "o_them_cyl/disp/gov", "dong_truoc", "dong_sau", "tep_nguon_o", "luot_khop_dong", "kiem_doc_lap", "ghi_chu"]];
const changed = new Map(L.filter((r) => r[0] === "dong-doi").map((r) => [r[1] + "|" + r[3].split("|")[1].trim(), r]));
for (const r of L) {
  if (r[0] === "muc1-them-o") {
    const [, file, , model, eng, pw, add, , info] = r;
    const n = info.match(/^n(\d+)/)[1], g0 = info.split(":")[1].split("→")[0];
    const d = changed.get(n + "|" + g0), c = chk.get(n + "|" + g0) || [];
    const muc = /→/.test(info) ? "2" : "1";
    out.push(["them-o", muc, n, model, eng, pw, add, d[3], d[4], file, (c[7] || "").replace("lượt khớp dòng=", ""), c[0] || "", /→/.test(info) ? `mã OCR cũ ${g0} → ${model} (ROW_EXCEPTIONS setgenset)` : ""]);
  } else if (r[0] === "khong-co-o-them") out.push(["khong-them-o", "1", r[8].match(/^n(\d+)/)[1], r[3], r[4], r[5], "", "", "", r[1], "", "", "dòng mới không có ô nào đủ ≥ 2 lượt + kiểm chéo NCC khác: dòng cũ giữ nguyên"]);
  else if (r[0] === "muc3-nap") {
    const nl = L.find((x) => x[0] === "dong-moi-muc3" && x[2].startsWith(`| ${r[3]} |`));
    const c = chk.get(nl[1] + "|" + r[3]) || [];
    out.push(["moi-lam-tron", "3", nl[1], r[3], r[4], r[5], r[6], "", nl[2], r[1], (c[7] || "").replace("lượt khớp dòng=", ""), c[0] || "", "ngoại lệ tường minh: kW tờ làm tròn ≠ 0,8 × kVA, nạp như tờ in"]);
  } else if (r[0] === "muc3-da-co") out.push(["khong-nap-da-co", "3", "", r[3], r[4], r[5], r[6], "", "", r[1], "", "", `đã có ở koten: ${r[8]} (khác công suất với tờ): không thêm bản ghi thứ hai`]);
  else if (r[0] === "cung-ma-khac-dong-co") out.push(["cung-ma-khac-dong-co", "1", r[1], r[2].split("|")[1].trim(), r[2].split("|")[6].trim(), "", "", r[2], "", "", "", "", `tệp mới chỉ có ${r[3]}: dòng cũ (cấu hình khác) không đụng`]);
}
for (const [m, e, why] of [["KB18D5", "", "mã động cơ không đủ 2 lượt (chỉ D: 4M06G20/5)"], ["KB29D6", "", "mã động cơ không đủ 2 lượt (chỉ A: 4M06G25/6)"], ["KB38D6", "", "mã động cơ không đủ 2 lượt (chỉ A: 4M06G33/6)"],
  ["KWE00D6", "", "không phải làm tròn: mã đọc sai của KW600D6, không nạp (bàn giao mục 3)"], ["KWE55D6", "", "không phải làm tròn: mã đọc sai của KW688D6, không nạp"], ["KR80D5", "", "không phải làm tròn: tờ in mã KR80D5 cho dòng 100 kVA, không nạp"]])
  out.push(["khong-nap", "3", "", m, e, "", "", "", "", "", "", "", why]);
fs.writeFileSync(of, out.map((r) => r.join("\t")).join("\n") + "\n");
const cnt = {};
for (const r of out.slice(1)) cnt[r[0] + "/" + r[1]] = (cnt[r[0] + "/" + r[1]] || 0) + 1;
console.log(cnt);

// node mktsv3b.mjs <ocr/out> <kot.json> <kots.json> <kotload.tsv> <out.tsv> — báo cáo đợt 3B: tệp (tải / OCR / nạp), dòng koten (nạp / bỏ + lý do)
import fs from "node:fs";
import path from "node:path";
const [, , out, kf, sf, lf, of] = process.argv;
const L = [["loai", "ncc", "tep", "trang", "model", "dong_co", "cong_suat_prime_standby", "cyl/disp/gov", "chi_tiet"].join("\t")];
const NOTE = {
  "baifa-power": "không tải: baifapower.cn đã 403, Khoa chốt bỏ",
  "rcg-power": "dừng: robots.txt của images.yybcdn.com trả 403",
  "keliang-fuan": "vai hãng đầu phát: không nạp theo luật", "lister-petter": "vai hãng động cơ: không nạp theo luật", yto: "vai hãng động cơ: không nạp theo luật (tờ xe nâng)",
  "lees-power": "leaflet Mitsubishi 9 model LSSM…S3: cả 9 đã có tờ chữ ở #1665 (nguồn tốt hơn): không nạp",
  "bobig-power": "catalogue bảng màu: OCR mất mã model ở hầu hết dòng: không nạp",
  senci: "tờ máy xăng / inverter nhiều cột: OCR vỡ cột: không nạp", "slong-power": "catalogue máy gas nhiều cột: OCR vỡ cột: không nạp",
  saonon: "catalogue / giới thiệu tiếng Trung: không có bảng tổ máy đọc được theo dòng: không nạp", "tide-power": "brochure giới thiệu / bảng chọn phụ tùng: không có bảng tổ máy theo dòng: không nạp",
  teksan: "tờ cho thuê / hybrid / pin mặt trời (TJ…HD) / máy xăng mini: không có bảng tổ máy diesel theo dòng: không nạp",
  "sunny-weifang": "hồ sơ công ty: không nạp", "yingtai-jiangsu": "báo cáo dấu chân carbon: không nạp", genmac: "chính sách công ty: không nạp",
};
for (const l of fs.readFileSync(path.join(out, "_tai.tsv"), "utf8").split("\n").filter(Boolean)) {
  const [ncc, url, http] = l.split("\t");
  if (ncc === "robots") continue;
  const name = decodeURIComponent(url.split("/").pop());
  let pages = "";
  for (const s of fs.existsSync(path.join(out, ncc)) ? fs.readdirSync(path.join(out, ncc)) : []) {
    const m = JSON.parse(fs.readFileSync(path.join(out, ncc, s, "meta.json"), "utf8"));
    if (m.url === url) pages = m.pages;
  }
  const note = ncc === "koten-power" ? (/Air Cooled/.test(name) ? "bảng theo cột (KD…SE/3, máy làm mát gió): bộ đọc theo dòng không đọc, không nạp" : "đọc: xem các dòng koten bên dưới") : NOTE[ncc] || "";
  L.push(["tep", ncc, name, pages, "", "", "", "", `tải ${http || "(không tải)"}; ${note}`].join("\t"));
}
// Tệp của hàng đợi gốc (80) không có trong _tai.tsv của lượt cuối (baifa bỏ; rcg bỏ khỏi queue sau lượt 1 vì robots 403).
const seen = new Set(L.slice(1).map((l) => l.split("\t")[2]));
for (const l of fs.readFileSync(process.env.QUEUE, "utf8").split("\n").slice(1).filter(Boolean)) {
  const c = l.split("\t");
  if (c[1] !== "anh" || c[8]) continue;
  const name = decodeURIComponent(c[2].split("/").pop());
  if (!seen.has(name)) L.push(["tep", c[0], name, c[4], "", "", "", "", NOTE[c[0]] || ""].join("\t"));
}
for (const l of fs.readFileSync(lf, "utf8").split("\n").filter(Boolean)) {
  const [k, name, pg, model, eng, pw, add, info] = l.split("\t");
  L.push([k, "koten-power", name, pg, model, eng, pw, add, info].join("\t"));
}
for (const f of JSON.parse(fs.readFileSync(kf, "utf8"))) for (const r of f.rows) {
  if (r.keep.engine) continue;
  const why = Object.entries(r.why).map(([k, v]) => `${k}: ${v}`).join("; ");
  L.push(["bo", "koten-power", f.name, `p${r.page}`, r.model, "", r.keep.prime ? [...r.keep.prime, ...r.keep.standby].join("/") : "", "", why.replace(/\t/g, " ")].join("\t"));
}
for (const r of JSON.parse(fs.readFileSync(sf, "utf8"))) {
  const why = Object.entries(r.why).map(([k, v]) => `${k}: ${v}`).join("; ");
  if (!r.keep.engine) L.push(["bo", "koten-power", r.name, "tờ đơn", r.model, "", r.keep.prime ? [...r.keep.prime, ...r.keep.standby].join("/") : "", "", why.replace(/\t/g, " ")].join("\t"));
  else if (why) L.push(["o-bo-to-don", "koten-power", r.name, "tờ đơn", r.model, r.keep.engine, "", "", why.replace(/\t/g, " ")].join("\t"));
}
fs.writeFileSync(of, L.join("\n") + "\n");
const c = {};
for (const l of L.slice(1)) c[l.split("\t")[0]] = (c[l.split("\t")[0]] || 0) + 1;
console.log(c);

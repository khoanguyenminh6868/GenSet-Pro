// Xep loai nhan (a/b/c/d) tu labels.json + tables.json.  node xep.mjs <outdir>
import fs from "node:fs";
import path from "node:path";
const OUT = process.argv[2];
const L = JSON.parse(fs.readFileSync(path.join(OUT, "labels.json"), "utf8"));
// depco / kena / sunkings: "| Details Engine | Brand | X": o dau la tien to, nhan that o o thu hai (bo do boi unpairDetails)
const RATING_SUPS = new Set(["stamford-avk-china", "shangyan-jiangsu", "wintpower", "keliang-fuan", "faraday-wuxi", "linz-electric", "kwise-generator", "firstall-power", "leroy-somer-fuzhou", "gfe-power", "mecc-alte"]);
// [nhom, loai, truong, regex, ghi chu]
const R = [
  ["nhieu-tien-to-details", "d", "", /^details /, "tiền tố 'Details X' của trang depco: nhãn thật ở ô thứ hai (unpairDetails đã đọc); phép đo lấy nhầm"],
  ["nuoc-lam-mat", "a", "engine.coolant_capacity", /冷却液容量.*coolind/, "yingtai: chữ nguồn viết sai 'coolind capacity'"],
  ["nhieu-lien-ket", "d", "", /^(download.*|click here|data ?sheet|datasheet|data pdf|pdf( download)?|download pdf|详细.*|下载|详情.*|contact|ato|.*appendix.*)$/, "ô liên kết / nút bấm"],
  ["nhieu-so-lam-tieu-de", "d", "", /^\d+(\.\d+)?\s*(kw|kva)\b|\d{3,}\s*kva|cummins \(ccec|^天然气|^longen$|^caterpillar$|^stamford$|^engine by |^1\d{3}kva/, "ô dữ liệu bị lấy làm tiêu đề cột (dòng máy nằm trong tiêu đề / dòng phân đoạn): việc bố cục"],
  ["nhieu-cau-van", "d", "", /^[•●·-]|generator will be|continuous operation\)|inside to meet|it can monitor|^alternator option|^---|^(?:\S+\s+){7,}/, "câu văn / gạch đầu dòng của PDF hai cột"],
  ["khoi-luong", "a", "genset.weight", /^n\.?w\.?\s*\(kg|^veight|leergewicht|^net weight/, ""],
  ["dien-ap-go-sai", "b", "genset.voltage", /^volrage$/, "depco: giá trị là '±1%' = ổn định điện áp, không phải điện áp"],
  ["do-on", "a", "genset.noise", /^sound decibel|decibel/, ""],
  ["tieu-hao-100", "b", "genset.fuel_100", /^fuel con\.?\s*\(?l|^fuel con\. l/, "nhãn không ghi tải (quy ước: 100%, ghi missing load)"],
  ["tieu-hao-khong-tai", "c", "genset.fuel_100", /^lt\/hr|us gal\/hr|^lt$|^燃油$/, "chỉ có đơn vị, tiêu đề tầng trên mất"],
  ["tieu-hao-70", "c", "", /70\s*%|25% load/, "mức tải không có trường (70%, 25%)"],
  ["nhien-lieu", "b", "genset.fuel", /^fuel( type)?$|^燃气机类型/, "giá trị Diesel / Gas: trường fuel hiện lấy từ fuelOf theo danh sách tường minh"],
  ["nuoc-lam-mat", "a", "engine.coolant_capacity", /cooling system capacity|radiator & engine capacity|coolant system capacity/, ""],
  ["dung-tich", "a", "engine.displacement", /^dspl/, ""],
  ["bon", "a", "genset.tank", /^tank l$/, ""],
  ["kich-thuoc", "b", "genset.dimensions", /dimmension|^lxlwxh|^l\s*x\s*w|^mm$/, "tiêu đề chỉ đơn vị / gõ sai"],
  ["loai-may", "c", "genset.genset_type", /^(soundproof( style)?|open( skid)?|canopied|canopy|trailer|silent|开放型|开架机组|静音型?|rad ?type)$/, "cột chia bảng theo loại vỏ: giá trị là kích thước / mã của từng bản"],
  ["dau-day", "c", "", /^connection type/, "kiểu đấu dây (Y, 3 pha 4 dây): chưa có trường"],
  ["on-dinh-ap", "a", "alternator.voltage_regulation", /volt(age)? deviation|steady state volt/, ""],
  ["dong-dien", "a", "genset.current", /^current( \(a\))?$|^rated currency/, "'Current' trơ: chỉ trong bảng tổ máy"],
  ["thoi-gian-chay", "a", "genset.runtime", /continuous operation hours/, ""],
  ["ip", "a", "alternator.ip", /^protection rating/, ""],
  ["lam-mat", "b", "engine.cooling", /^cooling( method)?$|冷却$/, "'Cooling' trơ: động cơ hay đầu phát tuỳ bảng; alternator.cooling chưa có key"],
  ["iso8528", "a", "genset.iso8528_class", /performance class/, "trường chưa có code đọc"],
  ["hieu-suat-nhiet", "d", "", /(thermal|total|electrical|overall|combined) efficiency|热效|综合效率|thermal output|^electrical( output)?$|^load$/, "máy khí / CHP: không có trường (Khoa không nhận eff tổ máy gas)"],
  ["thong-so-ngoai-bo-truong", "d", "", /平均有效压力|mean eff|effective pressure|mittlerer|air flow|^warranty|reactance|^x.{0,2}d$|number of vat|estimated engine delivery|^application|ship survey|^制造厂|^控制模式|监测|控制 engine|engine monitoring|engine control|欠压|^torque|^voltage stable time|sudden (increase|voltage)|sudden reduce|d\.c\. output|type of operation|engine configuration|continuous rated output/, "không có trường trong spec-fields.json"],
  ["mwm-da-ngon-ngu", "b", "", /^(tipo de motor|motortype|motortyp|type de moteur)$/, "mwm: dòng Model nhiều thứ tiếng (bảng model xoay ngang)"],
  ["model-hang-cong-suat", "chua-soat", "",/model|型号|型 号|^gen-?name|^engine|^alternator|generator|set$|brand|品牌|manufacturer|make|power|\bkva\b|\bkwe?\b|功率|prime|stand\s*-?by|^esp$|^prp$|freq|频率|\bhz\b|rated (output|performance)|^输出|^output|发动机|柴油|机 ?组|rating|specifications?$/, "model / công suất / hãng / tần số (bộ đọc riêng, không qua specKey)"],
];
const out = [];
for (const e of L) {
  let g, cl, field = "", note = "";
  const sups = e.sups;
  const rating = sups.filter(([s]) => RATING_SUPS.has(s)).reduce((a, [, v]) => a + v, 0);
  if (e.grp === "nhan-duoc") { g = "nhan-da-nhan-so-khong-vao"; cl = ""; field = e.sk; }
  else {
    const hit = R.find((r) => r[3].test(e.L));
    if (hit) [g, cl, field, , note] = [hit[0], hit[1], hit[2], null, hit[4]];
    else { g = e.lost < 20 ? "duoi-20-o-chua-xep" : "chua-xep"; cl = e.lost < 20 ? "d" : "c"; }
  }
  out.push({ ...e, g, cl, field, note, rating });
}
const sum = new Map();
for (const e of out) {
  const k = `${e.g}\t${e.cl}`; let x = sum.get(k); if (!x) sum.set(k, (x = { labels: 0, cells: 0, read: 0, rating: 0, eng: 0, sups: new Set(), top: [] }));
  x.labels++; x.cells += e.lost; x.read += e.lostRead; x.rating += e.rating; x.eng += e.eng; e.sups.forEach(([s]) => x.sups.add(s)); if (x.top.length < 6) x.top.push(`${e.L} ${e.lost}`);
}
console.log("nhom\tloai\tnhan\to\to_bang_da_doc\to_ncc_dau_phat\to_bang_co_dong_co\tncc\tvi_du");
for (const [k, x] of [...sum].sort((a, b) => b[1].cells - a[1].cells)) console.log([k, x.labels, x.cells, x.read, x.rating, x.eng, x.sups.size, x.top.join("; ")].join("\t"));
console.log("## rut duoc nhung ban chuan khong nhan: key\to\to_bang_khong_ban_ghi_nao_co_ten_to_may");
const ex = new Map(); for (const e of out) { if (!e.ext) continue; const x = ex.get(e.sk || "(khong key)") || [0, 0]; x[0] += e.ext; x[1] += e.extNoSet; ex.set(e.sk || "(khong key)", x); }
console.log([...ex].sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => `${k}\t${v[0]}\t${v[1]}`).join("\n"));
console.log("tong ext", [...ex.values()].reduce((a, v) => a + v[0], 0), "noset", [...ex.values()].reduce((a, v) => a + v[1], 0));
const nd = new Map();
for (const e of out.filter((e) => e.g === "nhan-da-nhan-so-khong-vao")) { let x = nd.get(e.sk); if (!x) nd.set(e.sk, (x = { c: 0, r: 0, rating: 0, s: new Map() })); x.c += e.lost; x.r += e.lostRead; x.rating += e.rating; e.sups.forEach(([s, v]) => x.s.set(s, (x.s.get(s) || 0) + v)); }
console.log("## nhan da nhan, theo key: key\to\to_bang_da_doc\to_ncc_dau_phat\tncc\tncc_nhieu_nhat");
for (const [k, x] of [...nd].sort((a, b) => b[1].c - a[1].c)) console.log([k, x.c, x.r, x.rating, x.s.size, [...x.s].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([s, v]) => `${s} ${v}`).join(", ")].join("\t"));
console.log("## chua-xep >= 60");
console.log(out.filter((e) => e.g === "chua-xep" && e.lost >= 60).map((e) => `${e.L} ${e.lost}/${e.sups.length}n ${e.sups[0][0]}`).join("\n"));
const tsv = [["nhan", "nhan_mau", "nhom", "loai", "truong_de_xuat", "specKey", "o_bo", "o_bo_bang_da_doc", "o_bo_bang_0_ban_ghi", "o_tong_co_nhan", "so_ncc", "o_ncc_dau_phat", "o_bang_co_dong_co", "o_bo_doc_rut_nhung_chuan_khong_nhan", "ncc", "ghi_chu", "vi_du_1", "vi_du_2"],
  ...out.sort((a, b) => b.lost - a.lost).map((e) => [e.L, e.raw, e.g, e.cl, e.field, e.sk, e.lost, e.lostRead, e.lostZero, e.cells, e.sups.length, e.rating, e.eng, e.ext, e.sups.slice().sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s, v]) => `${s} ${v}`).join(", "), e.note, ...[0, 1].map((i) => e.ex[i] ? `${e.ex[i].id} n${e.ex[i].n} b${e.ex[i].ti}: ${e.ex[i].line}` : "")])];
fs.writeFileSync(path.join(OUT, "buoc-3-4-con-lai-nhan.tsv"), tsv.map((r) => r.map((v) => String(v ?? "").replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n") + "\n");

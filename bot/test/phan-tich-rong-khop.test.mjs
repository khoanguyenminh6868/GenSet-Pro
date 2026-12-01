// Hai bản luật "bản phân tích rỗng" là hai bản chép tay: analysisEmpty (bot, sync-pure.js) và analysisEmptyWhy (web, index.html).
// Test chạy CÙNG một bộ đầu vào biên qua cả hai và đòi cùng kết luận rỗng / không rỗng (kể cả gỡ lớp bọc). Sửa một bản mà
// quên bản kia thì test này đỏ. Dữ liệu giả, không có chữ hồ sơ mời thầu.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");
const HTML = fs.readFileSync(path.join(HERE, "..", "..", "web", "index.html"), "utf8");

// Lấy đoạn của index.html từ "const ANALYSIS_WRAP" tới trước "const unwrapMemo" (isObjAnalysis, unwrapAnalysisResult, anaHasText,
// analysisEmptyWhy) và chạy trong vm riêng.
const a = HTML.indexOf("const ANALYSIS_WRAP"), b = HTML.indexOf("const unwrapMemo");
assert.ok(a > 0 && b > a, "không tách được đoạn luật rỗng của index.html");
const ctx = {};
vm.runInNewContext(`${HTML.slice(a, b)}\nthis.why = analysisEmptyWhy; this.unwrap = unwrapAnalysisResult;`, ctx);

const botEmpty = (r) => P.analysisEmpty(r) !== "";
const webEmpty = (r, extra = {}) => ctx.why({ status: "done", result: r, ...extra }) !== "";

const FULL = {
  summary: "", keyInfo: { bidName: null, notifyNo: null, generatorCapacity: null, budget: "" },
  generatorSets: [], technicalSpecs: [], contractTerms: [], qualificationRequirements: [], highlights: [],
  requiredDocuments: [], restrictiveClauses: [], questionsForClarification: [],
};
const w = (o) => ({ ...FULL, ...o });
const ki = (o) => w({ keyInfo: o });

const CASES = {
  // result không phải object
  null: null, mangRong: [], chuoiRong: "", so0: 0, chuoi: "abc", so5: 5, true: true, false: false, undef: undefined, mangCoMuc: [{ a: 1 }],
  // dạng đúng, không có gì
  rong: FULL, chiKeyInfoRong: { keyInfo: {} }, doiTuongRong: {}, khongCoKeyInfo: { summary: "chỉ tóm tắt" },
  tomTatDai: w({ summary: "Không đọc được tệp. ".repeat(40) }),
  // giá trị vô nghĩa
  khoangTrang: ki({ budget: "   " }), chuoiNull: ki({ budget: "null" }), chuoiUndefined: ki({ budget: "undefined" }),
  na: ki({ budget: "N/A" }), gachNgang: ki({ budget: "---" }), nullViet: ki({ budget: "NULL" }),
  soNaN: ki({ budget: NaN }), keyInfoMang: w({ keyInfo: ["x"] }), keyInfoChuoi: w({ keyInfo: "x" }), keyInfoNull: w({ keyInfo: null }),
  // keyInfo: chỉ trường định danh (rỗng) / có trường khác (không rỗng)
  chiBidName: ki({ bidName: "Mua máy phát điện" }),
  chiNotifyNo: ki({ notifyNo: "IB0000000001" }),
  chiInvestor: ki({ investor: "Ban A" }),
  chiProcuring: ki({ procuringEntity: "Bên B" }),
  bonDinhDanh: ki({ bidName: "Gói", notifyNo: "IB1", investor: "A", procuringEntity: "B" }),
  dinhDanhVaTrong: ki({ bidName: "Gói", budget: null, warranty: "" }),
  dinhDanhVaNa: ki({ bidName: "Gói", budget: "n/a" }),
  dinhDanhVaNgan: ki({ bidName: "Gói", budget: "1.000.000 đ" }),
  dinhDanhVaCongSuat: ki({ bidName: "Gói", generatorCapacity: "500 kVA dự phòng" }),
  chiNganSach: ki({ budget: "1 tỷ" }), chiSo: ki({ budget: 1000 }), so0KeyInfo: ki({ budget: 0 }),
  keyInfoLong: ki({ bidName: "Gói", extra: { sau: ["x"] } }), keyInfoLongRong: ki({ bidName: "Gói", extra: { sau: [""] } }),
  // generatorSets
  setKhongSo: w({ generatorSets: [{ qty: 2, primeKva: null, standbyKva: 0 }] }),
  setPrimeKva: w({ generatorSets: [{ qty: 1, primeKva: 80 }] }),
  setStandbyKw: w({ generatorSets: [{ standbyKw: "64" }] }),
  setSoAm: w({ generatorSets: [{ primeKva: -5 }] }),
  setChuoiSo: w({ generatorSets: [{ primeKva: "abc" }] }),
  setNull: w({ generatorSets: [null, 3, "x"] }),
  setObject: w({ generatorSets: { primeKva: 100 } }),
  // các danh sách
  specCoChu: w({ technicalSpecs: [{ item: "Điện áp", requirement: "400 V" }] }),
  specTrong: w({ technicalSpecs: [{ item: "", requirement: null }] }),
  specNull: w({ technicalSpecs: [null, {}, []] }),
  specChuoi: w({ technicalSpecs: ["Điện áp 400 V"] }),
  specKhongPhaiMang: w({ technicalSpecs: "Điện áp 400 V" }),
  hopDong: w({ contractTerms: ["Bảo hành 12 tháng"] }), hopDongTrong: w({ contractTerms: [" ", null] }),
  nangLuc: w({ qualificationRequirements: [{ title: "Doanh thu" }] }),
  highlightCo: w({ highlights: [{ severity: "info", title: "Một điểm" }] }),
  highlightRong: w({ highlights: [{ severity: "", title: null }] }),
  tailieu: w({ requiredDocuments: ["Giấy phép"] }), tailieuTrong: w({ requiredDocuments: [" "] }),
  hanChe: w({ restrictiveClauses: ["Điều khoản"] }), cauHoi: w({ questionsForClarification: ["Hỏi"] }),
  danhSachKhongHopLe: w({ highlights: "có chữ", requiredDocuments: { a: "b" } }),
  // bọc lớp: cả hai bên gỡ lớp rồi cùng kết luận
  bocRong: { status: "done", result: FULL, notes: [], analyzedAt: "x", by: "hsmt-worker" },
  bocCoChu: { status: "done", result: ki({ budget: "1 tỷ" }), notes: [] },
  bocHaiLop: { result: { result: FULL } },
  bocBaLopCoChu: { result: { result: { result: w({ requiredDocuments: ["A"] }) } } },
  bocBonLop: { result: { result: { result: { result: w({ requiredDocuments: ["A"] }) } } } },
  bocMangRong: { result: [] },
  bocKhoaLa: { status: "done", result: ki({ budget: "1" }), extra: 1 },
  bocVoiKeyInfo: { keyInfo: { budget: "1" }, result: FULL },
};

test("hai bản luật rỗng của bot và web cho cùng kết luận trên ≥ 40 đầu vào biên", () => {
  const names = Object.keys(CASES);
  assert.ok(names.length >= 40, `chỉ có ${names.length} ca`);
  const lech = [];
  for (const name of names) {
    // Web luôn đọc qua analysisOf (đã gỡ lớp bọc); bot gỡ trong unwrapAnalysis. Hai bên gỡ phải ra cùng một kết quả.
    const rawResult = CASES[name];
    const botInner = P.unwrapAnalysis(rawResult).result, webInner = ctx.unwrap(rawResult);
    try { assert.deepEqual(botInner, webInner); } catch { lech.push(`${name}: gỡ lớp bọc khác nhau`); continue; }
    if (botEmpty(botInner) !== webEmpty(webInner)) lech.push(`${name}: bot ${botEmpty(botInner) ? "rỗng" : "có nội dung"}, web ${webEmpty(webInner) ? "rỗng" : "có nội dung"}`);
    // Không gỡ lớp: cùng đầu vào thẳng vào hai hàm luật.
    if (botEmpty(rawResult) !== webEmpty(rawResult)) lech.push(`${name} (không gỡ lớp): bot ${botEmpty(rawResult) ? "rỗng" : "có nội dung"}, web ${webEmpty(rawResult) ? "rỗng" : "có nội dung"}`);
  }
  assert.deepEqual(lech, []);
});

test("bốn ca result không phải object (null, [], \"\", 0) đều là rỗng / lỗi ở cả bot và web", () => {
  for (const r of [null, [], "", 0]) {
    assert.equal(botEmpty(r), true, JSON.stringify(r));
    assert.equal(webEmpty(r), true, JSON.stringify(r));
  }
});

test("keyInfo chỉ có trường định danh là rỗng ở cả hai; thêm một trường khác có chữ thì không rỗng", () => {
  const id = { bidName: "Gói", notifyNo: "IB1", investor: "A", procuringEntity: "B" };
  for (const r of [ki(id), ki({ ...id, budget: "" })]) { assert.equal(botEmpty(r), true); assert.equal(webEmpty(r), true); }
  for (const r of [ki({ ...id, budget: "1 tỷ" }), ki({ ...id, generatorCapacity: "80 kVA" })]) { assert.equal(botEmpty(r), false); assert.equal(webEmpty(r), false); }
});

test("web: bản _lite chỉ Chương V (basis specs) không bao giờ bị coi là rỗng; _lite khác thì theo luật chung", () => {
  assert.equal(webEmpty(FULL, { _lite: true, basis: "specs" }), false);
  assert.equal(webEmpty(FULL, { _lite: true }), true);
  assert.equal(webEmpty(FULL, { basis: "specs" }), true, "bản đầy đủ không có ngoại lệ");
  assert.equal(webEmpty(null, { _lite: true, basis: "specs" }), true, "result không phải object vẫn là lỗi");
});

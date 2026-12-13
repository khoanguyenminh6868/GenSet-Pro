// Thông tin đơn vị chủ đầu tư (genbid-sync.js investors, Khoa 12/12/2026: lấy một lần, sau đó chỉ chủ đầu tư mới, làm sau Sync hằng ngày):
// hàm thuần ở sync-pure.js. Dữ liệu chi tiết
// dưới đây có CẤU TRÚC như phản hồi thật của muasamcong (đo trên GitHub Actions 12/12/2026); giá trị là dữ liệu GIẢ có nhãn,
// trừ tên trường.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");

// Giờ Việt Nam → mốc ms (UTC+7).
const vn = (s) => Date.parse(s.replace(" ", "T") + ":00+07:00");
const SLOTS = ["10:10", "14:10", "18:10"];

test("lịch: sau Sync của ngày, không cuối tuần, không sát mốc Sync kế (không lịch định kỳ)", () => {
  // 01/12/2026 là thứ Ba.
  const at = (t, o = {}) => P.investorDue({ now: vn(t), slots: SLOTS, host: "PC1", lastSync: "2026-12-01 10:10", ...o });
  assert.equal(at("2026-12-01 09:00").why, "chờ Sync đầu ngày");
  assert.equal(at("2026-12-01 10:30", { lastSync: "2026-11-30 18:10" }).why, "Sync hôm nay chưa chạy xong");
  assert.deepEqual(at("2026-12-01 10:30"), { due: true, why: "" });
  // Ngày nào cũng chạy (có chủ đầu tư mới là lấy), không chờ mốc nào khác.
  assert.equal(at("2026-12-16 10:30", { lastSync: "2026-12-16 10:10" }).due, true);
  assert.equal(at("2026-12-01 13:50").why, "sắp tới Sync 14:10");
  assert.equal(at("2026-12-01 13:30").due, true);
  // Mốc 14:10 đã Sync (máy bật buổi chiều): vẫn tính là sau Sync của ngày.
  assert.equal(at("2026-12-01 15:00", { lastSync: "2026-12-01 14:10" }).due, true);
  assert.equal(at("2026-12-01 19:00", { lastSync: "2026-12-01 18:10" }).due, true);
});

test("lịch: cuối tuần không; lượt trước đã xong (doneAt) không chặn lượt sau (có mã mới thì lấy)", () => {
  assert.equal(P.investorDue({ now: vn("2026-11-01 11:00"), lastSync: "2026-11-01 10:10" }).why, "cuối tuần"); // Chủ nhật
  assert.equal(P.investorDue({ now: vn("2026-12-05 11:00"), lastSync: "2026-12-05 10:10" }).why, "cuối tuần"); // thứ Bảy
  const done = { doneAt: "2026-12-01T08:00:00Z", host: "PC1", leaseUntil: "2026-12-01T08:00:00Z" };
  assert.equal(P.investorDue({ now: vn("2026-12-02 11:00"), lastSync: "2026-12-02 10:10", round: done }).due, true);
});

test("lịch: hai máy — máy khác giữ khoá còn hạn thì chờ, hết hạn thì làm tiếp; chính máy mình thì làm tiếp", () => {
  const now = vn("2026-12-01 11:00"), lease = new Date(now + 10 * 60e3).toISOString(), gone = new Date(now - 60e3).toISOString();
  const base = { now, lastSync: "2026-12-01 10:10", host: "PC1" };
  assert.equal(P.investorDue({ ...base, round: { month: "2026-12", host: "sandbox", leaseUntil: lease } }).why, "máy sandbox đang làm");
  assert.equal(P.investorDue({ ...base, round: { month: "2026-12", host: "sandbox", leaseUntil: gone } }).due, true);
  assert.equal(P.investorDue({ ...base, round: { month: "2026-12", host: "PC1", leaseUntil: lease } }).due, true);
});

test("mã cần lấy: CHỈ mã chưa có doc; bản đã có (kể cả rất cũ) không lấy lại; mã lỗi thử lại sau 7 ngày; chạy dở làm tiếp", () => {
  const now = Date.parse("2026-12-12T00:00:00Z");
  const codes = ["0100109106", "vn0100109106", "z000055565", "0105470482-001", "", null, "bad code!", "2601162707"];
  const have = { "0100109106": { fetchedAt: "2025-01-01T00:00:00Z" }, "2601162707": { notFound: true, fetchedAt: "2026-12-01T00:00:00Z" } };
  // "vn" bỏ, trùng mã chỉ một lần; mã rác bỏ; z… và mã chi nhánh -001 mỗi mã một doc (không gộp); bản 2025 không làm mới.
  assert.deepEqual(P.investorTargets(codes, have, { now }), ["z000055565", "0105470482-001"]);
  // Lỗi 2 ngày trước: chưa thử lại; lỗi 8 ngày trước: thử lại; dữ liệu tried hỏng: thử lại.
  assert.deepEqual(P.investorTargets(codes, have, { now, tried: { z000055565: { at: "2026-12-10T00:00:00Z", why: "lỗi mạng" } } }), ["0105470482-001"]);
  assert.deepEqual(P.investorTargets(codes, have, { now, tried: { z000055565: { at: "2026-12-04T00:00:00Z", why: "lỗi mạng" } } }), ["z000055565", "0105470482-001"]);
  assert.deepEqual(P.investorTargets(codes, have, { now, tried: { z000055565: "chuỗi cũ" } }), ["z000055565", "0105470482-001"]);
  // Chạy dở: phần đã lấy có doc → lượt sau chỉ còn phần chưa lấy; hết mã mới → [].
  assert.deepEqual(P.investorTargets(codes, { ...have, z000055565: { fetchedAt: "2026-12-01T00:00:00Z" } }, { now }), ["0105470482-001"]);
  assert.deepEqual(P.investorTargets([], have), []);
});

const DETAIL = { orgFullName: "ĐƠN VỊ GIẢ A (dữ liệu giả)", orgEnName: "FAKE UNIT A", orgCode: "vn0100000001", businessType: "LLC1", taxCode: "0100000001",
  idTypes: "TAX_CODE", taxNation: "VN", officePro: "01", officeDis: "00167", officeWar: null, officeAdd: "Số 1 đường Giả", officePhone: "024 1234 5678 / 0912345678",
  officeWeb: "www.vi-du-gia.vn", repName: "NGƯỜI GIẢ", repPosition: "Giám đốc giả", agencyName: "71", budgetCode: null, officeZipcode: null };
const AREAS = [{ code: "01", name: "Thành phố Hà Nội" }, { code: "00167", name: "Phường Cầu Giấy" }];
const AGENCIES = [{ code: "88", name: "Cơ quan giả khác" }, { code: "71", name: "Cơ quan chủ quản giả" }];
const TYPES = [{ code: "LLC1", name: "Công ty trách nhiệm hữu hạn một thành viên" }];

test("doc chủ đầu tư: chỉ trường đơn vị, không người đại diện, số di động bỏ, có ngày lấy + link nguồn", () => {
  const d = P.investorDoc({ code: "0100000001", detail: DETAIL, areas: AREAS, agencies: AGENCIES, types: TYPES, url: "https://muasamcong.mof.gov.vn/x?tendererCode=vn0100000001", at: "2026-12-01T04:00:00Z" });
  assert.deepEqual(d, {
    code: "0100000001", orgCode: "vn0100000001", fullName: "ĐƠN VỊ GIẢ A (dữ liệu giả)", enName: "FAKE UNIT A", taxCode: "0100000001",
    businessType: "Công ty trách nhiệm hữu hạn một thành viên", businessTypeCode: "LLC1", agency: "Cơ quan chủ quản giả", agencyCode: "71", budgetCode: "",
    province: "Thành phố Hà Nội", provinceCode: "01", ward: "Phường Cầu Giấy", wardCode: "00167", street: "Số 1 đường Giả",
    phone: "02412345678", web: "www.vi-du-gia.vn", fetchedAt: "2026-12-01T04:00:00Z", src: "https://muasamcong.mof.gov.vn/x?tendererCode=vn0100000001",
  });
  const text = JSON.stringify(d);
  assert.doesNotMatch(text, /NGƯỜI GIẢ|Giám đốc giả|0912345678/);
});

test("doc chủ đầu tư ca âm: trống, sai mã (chi nhánh khớp contains), mã z…, thiếu danh mục thì không đoán tên", () => {
  assert.equal(P.investorDoc({ code: "0100000001", detail: null, row: null }), null);
  assert.equal(P.investorDoc({ code: "", detail: DETAIL }), null);
  // Tìm "0100000001" trả cả chi nhánh 0100000001-001: chi tiết của chi nhánh không phải của mã này.
  assert.equal(P.investorDoc({ code: "0100000001", detail: { ...DETAIL, orgCode: "vn0100000001-001" } }), null);
  const z = P.investorDoc({ code: "z000000009", detail: { orgCode: "vnz000000009", orgFullName: "Phòng giả xã A", officePro: "38", officeDis: "16021", officeAdd: "Thôn giả", agencyName: "101", officePhone: "0987654321" } });
  assert.equal(z.code, "z000000009");
  assert.equal(z.taxCode, "");
  // Danh mục tỉnh / cơ quan chủ quản không có trong phản hồi: tên để trống, giữ mã, không đoán.
  assert.equal(z.province, ""); assert.equal(z.provinceCode, "38"); assert.equal(z.agency, ""); assert.equal(z.agencyCode, "101");
  assert.equal(z.phone, ""); // chỉ có số di động
  // Chỉ có dòng danh sách (không chi tiết): lấy trường của danh sách, không có repFullname.
  const r = P.investorDoc({ code: "0100000002", row: { orgCode: "vn0100000002", orgFullname: "Đơn vị giả B", repFullname: "NGƯỜI GIẢ B", officeAdd: "Số 2", officePhone: "1900 1234" } });
  assert.equal(r.fullName, "Đơn vị giả B"); assert.equal(r.phone, "19001234");
  assert.doesNotMatch(JSON.stringify(r), /NGƯỜI GIẢ B/);
});

test("mã chủ đầu tư: chỉ gói máy phát của bidhist (theo đối tượng gói), gói mới trước, gói không mã bỏ", () => {
  const bidhist = [
    { bidName: "Mua sắm máy phát điện 100 kVA", investorCode: "0100000001", publicDate: "2025-01-01T00:00:00Z" },
    { bidName: "Mua sắm điều hoà", investorCode: "0100000002", publicDate: "2026-01-01T00:00:00Z" },
    { bidName: "Cung cấp tổ máy phát điện dự phòng", investorCode: "z000000003", publicDate: "2026-06-01T00:00:00Z" },
    { bidName: "Mua sắm máy phát điện", investorCode: "", publicDate: "2026-07-01T00:00:00Z" },
    null,
  ];
  const tenders = [{ bidName: "Mua máy phát điện", investorCode: "0100000004", publicDate: "2026-12-01T00:00:00Z" }, { bidName: "x", publicDate: "2026-12-02T00:00:00Z" }];
  assert.deepEqual(P.investorCodesOf(bidhist, tenders), ["0100000004", "z000000003", "0100000001"]);
  assert.deepEqual(P.investorCodesOf([], []), []);
});

test("lỗi giữ bản cũ: lỗi mạng không có bản mới; trang không còn thấy mã thì không đè bản có dữ liệu", () => {
  const old = { code: "0100000001", fullName: "Đơn vị giả", fetchedAt: "2026-01-01T00:00:00Z" };
  assert.equal(P.investorKeep(old, null), null); // lỗi mạng / timeout: không ghi
  assert.equal(P.investorKeep(old, { code: "0100000001", notFound: true }), null);
  const fresh = { code: "0100000001", fullName: "Đơn vị giả (tên mới)" };
  assert.equal(P.investorKeep(old, fresh), fresh);
  const nf = { code: "0100000009", notFound: true };
  assert.equal(P.investorKeep(undefined, nf), nf);
  assert.equal(P.investorKeep({ notFound: true }, nf), nf);
});

test("điện thoại cơ quan / website: chỉ số bàn, tổng đài; web không phải email", () => {
  assert.equal(P.officePhoneOf("(024) 3762 5630"), "02437625630");
  assert.equal(P.officePhoneOf("+84 24 6255 6789"), "02462556789");
  assert.equal(P.officePhoneOf("0912 345 678"), "");
  assert.equal(P.officePhoneOf("0236.3822.111; 0905111222"), "02363822111");
  assert.equal(P.officePhoneOf(null), "");
  assert.equal(P.officeWebOf("https://www.vi-du.gov.vn/"), "https://www.vi-du.gov.vn/");
  assert.equal(P.officeWebOf("ten@vi-du.vn"), "");
  assert.equal(P.officeWebOf("không có"), "");
  assert.equal(P.investorId("vnz000055565"), "z000055565");
  assert.equal(P.investorId("0100109106-001"), "0100109106-001");
  assert.equal(P.investorId("x"), "");
});

// Soát #1501 N1: tìm theo mã là "chứa" (nhiều chi nhánh); mã đúng không ở trang đầu thì KHÔNG được coi là "không có trên trang".
test("trang kết quả tìm mã: chỉ coi là đã hết khi không còn trang nào khác (không ghi notFound oan)", () => {
  const rows = (n) => Array.from({ length: n }, (_, i) => ({ orgCode: `vn0100000${i}-00${i}` })); // dữ liệu GIẢ
  assert.equal(P.investorLookupComplete({ content: [], totalElements: 0, totalPages: 0, last: true }), true); // không khớp gì: notFound thật
  assert.equal(P.investorLookupComplete({ content: rows(3), totalElements: 3, totalPages: 1, last: true }), true);
  assert.equal(P.investorLookupComplete({ content: rows(10), totalElements: 37, totalPages: 4, last: false }), false); // còn trang khác
  assert.equal(P.investorLookupComplete({ content: rows(10), totalElements: 37 }), false); // chỉ có số tổng
  assert.equal(P.investorLookupComplete({ content: rows(10), totalPages: 4 }), false); // chỉ có số trang
  assert.equal(P.investorLookupComplete({ content: rows(2), totalElements: 2 }), true);
  // Không có số tổng nào: trang đầy 10 dòng coi là chưa hết, ít hơn thì hết.
  assert.equal(P.investorLookupComplete({ content: rows(10) }), false);
  assert.equal(P.investorLookupComplete({ content: rows(4) }), true);
  assert.equal(P.investorLookupComplete(null), true); // không có gì để đọc tiếp
});

// Soát #1501 N3: bị chặn thì MỌI máy nghỉ 12 giờ (investorround.stoppedAt), không chỉ máy bị chặn.
test("lịch: máy khác tôn trọng stoppedAt 12 giờ của investorround; qua 12 giờ hoặc không bị chặn thì chạy", () => {
  const base = { now: vn("2026-12-01 12:00"), slots: SLOTS, host: "PC1", lastSync: "2026-12-01 10:10" };
  const stopped = (h) => ({ host: "sandbox", leaseUntil: "2026-12-01T00:00:00Z", stoppedAt: new Date(vn("2026-12-01 12:00") - h * 3600e3).toISOString(), stopWhy: "muasamcong trả HTTP 429" });
  const r = P.investorDue({ ...base, round: stopped(3) });
  assert.equal(r.due, false);
  assert.match(r.why, /bị chặn lúc .*HTTP 429.*nghỉ 12 giờ/);
  assert.equal(P.investorDue({ ...base, round: stopped(11.9) }).due, false);
  assert.equal(P.investorDue({ ...base, round: stopped(12.1) }).due, true);
  assert.equal(P.investorDue({ ...base, round: { ...stopped(3), stoppedAt: "", stopWhy: "" } }).due, true); // đã xoá sau lượt thành công
  assert.equal(P.investorDue({ ...base, round: { host: "PC1", doneAt: "x" } }).due, true);
  // Chính máy bị chặn cũng nghỉ (cùng quy tắc, không chỉ tệp của máy).
  assert.equal(P.investorDue({ ...base, host: "sandbox", round: stopped(1) }).due, false);
});

// Chủ đầu tư là cá nhân (điều phối 12/12/2026): không lưu tên / địa chỉ / số định danh; nhận biết bằng trường trang trả về.
test("nhận biết cá nhân bằng idTypes / loại hình của trang, không đoán theo tên hay theo mã; đơn vị mã z… không bị bỏ nhầm", () => {
  const types = [{ code: "LLC1", name: "Công ty trách nhiệm hữu hạn một thành viên" }, { code: "CN", name: "Cá nhân, hộ kinh doanh" }]; // danh mục GIẢ
  const is = (o) => P.investorIsIndividual(o);
  assert.equal(is({ detail: { idTypes: "TAX_CODE", businessType: "LLC1" }, types }), false); // đơn vị
  assert.equal(is({ detail: { idTypes: "CITIZEN_ID_GIA", businessType: "LLC1" }, types }), true); // loại giấy tờ khác MST
  assert.equal(is({ row: { idTypes: "PASSPORT_GIA" } }), true); // chỉ có ở dòng danh sách
  assert.equal(is({ detail: { businessType: "CN" }, types }), true); // loại hình "Cá nhân…"
  assert.equal(is({ detail: { orgCode: "vnz000055565", orgFullName: "Nguyễn Văn Giả", businessType: "LLC1", idTypes: "TAX_CODE" }, types }), false); // mã z…, tên giống người: không đoán
  assert.equal(is({ detail: { orgCode: "vnz000055565" }, types }), false); // thiếu cả hai trường: không coi là cá nhân
  assert.equal(is({}), false);
  assert.equal(is({ detail: { idTypes: null, businessType: null } }), false);
});

// Đo thật 13/12/2026: một đơn vị sự nghiệp có idTypes ",TAX_CODE" (thừa dấu phẩy) từng bị tính là cá nhân.
test("idTypes dạng danh sách: là đơn vị chỉ khi còn ít nhất một phần và mọi phần là TAX_CODE", () => {
  const org = { businessType: "NON_BUSINESS_UNIT" };
  const saved = (detail) => !P.investorIsIndividual({ detail }) && !P.investorKindUnknown({ detail });
  for (const t of [",TAX_CODE", "TAX_CODE", "TAX_CODE,", " TAX_CODE , ", "tax_code", "TAX_CODE,TAX_CODE"]) {
    assert.equal(saved({ ...org, idTypes: t }), true, t);
    assert.equal(saved({ idTypes: t }), true, t + " (không có loại hình)");
    assert.equal(P.investorIsIndividual({ row: { idTypes: t } }), false, t + " (dòng danh sách)");
  }
  for (const t of [",", " , ,", "TAX_CODE,CITIZEN_ID_GIA", "CITIZEN_ID_GIA,TAX_CODE", ",PASSPORT_GIA", "TAX_CODE;CITIZEN_ID_GIA", "TAX_CODE_GIA"]) {
    assert.equal(saved({ ...org, idTypes: t }), false, t); // loại hình đơn vị cũng không cứu
    assert.equal(saved({ idTypes: t }), false, t);
  }
  assert.equal(saved({ idTypes: "" }), false); // trống và không có loại hình: chưa rõ, không lưu
  assert.equal(saved({ idTypes: "", businessType: null }), false);
  assert.equal(saved({ idTypes: ",TAX_CODE", businessType: "HO_KD" }), false); // hộ kinh doanh vẫn không lưu
});

test("idTypes trống: lưu khi trang ghi rõ loại hình đơn vị; cá nhân / hộ kinh doanh / mã không có trong danh mục thì không", () => {
  const types = [{ code: "BR", name: "Chi nhánh" }, { code: "HKD_X", name: "Hộ kinh doanh cá thể" }, { code: "CN_X", name: "Cá nhân" }, { code: "NFD_X", name: "Hộ kinh doanh".normalize("NFD") }]; // mã GIẢ
  const saved = (detail, row, t = types) => !P.investorIsIndividual({ detail, row, types: t }) && !P.investorKindUnknown({ detail, row, types: t });
  for (const idTypes of [null, "", undefined]) {
    assert.equal(saved({ idTypes, businessType: "BR" }), true);
    assert.equal(saved({ idTypes, businessType: "" }, { businessType: "BR" }), true); // loại hình chỉ có ở dòng danh sách
    for (const b of ["HKD_X", "CN_X", "NFD_X", "HO_KD", "MA_LA", "", " ", null]) assert.equal(saved({ idTypes, businessType: b }), false, String(b));
  }
  assert.equal(saved({ idTypes: "TAX_CODE", businessType: "HKD_X" }), false); // hộ kinh doanh có MST
  assert.equal(saved({ idTypes: "TAX_CODE", businessType: "BR" }, { businessType: "HO_KD" }), false); // hai nguồn lệch: nghi cá nhân thì không lưu
  assert.equal(saved({ idTypes: "TAX_CODE", businessType: "MA_LA" }), false); // mã lạ, dù có MST: chưa rõ
  assert.equal(saved({ idTypes: "TAX_CODE", businessType: "BR" }, { businessType: "MA_LA" }), false);
  assert.equal(saved({ idTypes: "TAX_CODE", businessType: null }), true); // có MST, trang không ghi loại hình: như cũ
  // Danh mục không tải được (rỗng, hỏng): chỉ mã đơn vị đã biết được lưu, dù có TAX_CODE hay không.
  for (const t of [[], null, {}, [null], [{ code: "BR" }]]) {
    for (const idTypes of ["", "TAX_CODE", ",TAX_CODE"]) {
      for (const b of ["LLC1", "BR", "NON_BUSINESS_UNIT", "SC", "RO"]) assert.equal(saved({ idTypes, businessType: b }, undefined, t), true, b);
      for (const b of ["HGD", "HO_GD", "HOGIADINH", "HO_CT", "HCT", "MA_LA", "HO_KD", "CA_NHAN"]) assert.equal(saved({ idTypes, businessType: b }, undefined, t), false, b);
    }
  }
  // Tên loại hình: hai dấu cách, "Hộ KD", "Thương nhân cá nhân"; "Hội…" là đơn vị.
  const named = (name) => saved({ idTypes: "TAX_CODE", businessType: "X1" }, undefined, [{ code: "X1", name }]);
  for (const n of ["Hộ  kinh doanh", "Hộ KD", "Hộ gia đình", "Thương nhân cá nhân", "CÁ NHÂN"]) assert.equal(named(n), false, n);
  for (const n of ["Hội đồng quản lý quỹ", "Hợp tác xã", "Doanh nghiệp tư nhân"]) assert.equal(named(n), true, n);
  // Giấy tờ lệch giữa trang chi tiết và dòng danh sách.
  assert.equal(saved({ idTypes: "TAX_CODE", businessType: "BR" }, { idTypes: "CITIZEN_ID_GIA" }), false);
  assert.equal(saved({ idTypes: "", businessType: "BR" }, { idTypes: "CITIZEN_ID_GIA" }), false);
  const src = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8");
  assert.match(src, /investorKindUnknown\(\{ detail: info, row, types \}\)/);
  assert.match(src, /!investorKindsLoaded\(types\) && .*throw new Error\("không tải được danh mục loại hình"\)/);
});

test("mã cá nhân đã xem (chỉ dấu băm, không lưu mã) không bị đọc lại; mã khác vẫn lấy", () => {
  const hashOf = (id) => "h:" + id.length + id.slice(-2); // băm GIẢ
  const codes = ["0100000001", "0100000002", "z000055565"];
  const skipped = { [hashOf("0100000002")]: "2026-12-12" };
  assert.deepEqual(P.investorTargets(codes, {}, { skipped, hashOf }), ["0100000001", "z000055565"]);
  assert.deepEqual(P.investorTargets(codes, {}, { skipped }), codes); // không có hashOf: không lọc (lượt thử --codes)
  assert.ok(!JSON.stringify(skipped).includes("0100000002")); // dấu không chứa mã
});

// Soát #1501 (12/12/2026) B1 / N1 / N3: không chuỗi nào (doc ngoài đơn vị, round, log) chứa MÃ của cá nhân / mã không có / mã lỗi.
const SECRET = "bi-mat-gia-khong-in-ra-0123456789"; // khoá bot GIẢ
const KEY = P.investorMarkKey(SECRET), MARK = (c) => P.investorMarkOf(KEY, c);
const CODES = ["0100000001", "z000055565", "0100000001-002"]; // mã GIẢ (dạng MST / z… / chi nhánh)
const leaks = (code, ...parts) => parts.some((x) => new RegExp(String(code).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(JSON.stringify(x ?? "")));

test("dấu của mã: HMAC tách miền, khoá dẫn xuất (HKDF) chứ không dùng thẳng khoá bot; 16 hex; không lộ khoá / mã", async () => {
  const { createHmac } = await import("node:crypto");
  for (const c of CODES) {
    const m = MARK(c);
    assert.match(m, /^[0-9a-f]{16}$/);
    assert.equal(m, MARK(c.toUpperCase()), "không phân biệt hoa thường");
    assert.notEqual(m, createHmac("sha256", SECRET).update(c).digest("hex").slice(0, 16), "không phải HMAC thẳng bằng khoá bot trên mã trần");
    assert.notEqual(m, createHmac("sha256", SECRET).update("investor-mark:" + c).digest("hex").slice(0, 16), "không dùng thẳng khoá bot, dù có tách miền");
    assert.ok(!m.includes(c) && !JSON.stringify(m).includes(SECRET));
  }
  assert.notEqual(MARK(CODES[0]), MARK(CODES[1]));
  assert.notEqual(MARK(CODES[0]), P.investorMarkOf(P.investorMarkKey("khoa-khac"), CODES[0]));
  assert.deepEqual(P.investorMarksOnly({ [MARK("a1b2")]: 1, "0100000001": { at: "x" }, z000055565: 2, "xyz": 3 }), { [MARK("a1b2")]: 1 }, "khoá theo mã của bản cũ bị bỏ");
});

test("quyết định của vòng lặp: lỗi giữa chừng / cá nhân / không có / nhiều kết quả → không doc, không round, không log nào chứa mã", () => {
  const now = "2026-12-12T10:00:00.000Z";
  for (const code of CODES) {
    const mark = MARK(code);
    const timeout = new Error(`locator.click: Timeout 30000ms exceeded, hasText: /^\\s*vn${code}\\s*$/i\nlocator('h4').filter({ hasText: /^\\s*vn${code}\\s*$/i })`);
    const steps = [
      P.investorStep({ code, mark, now, error: timeout }),
      P.investorStep({ code, mark, now, error: new Error(`trang của vn${code.toUpperCase()} lỗi`) }),
      P.investorStep({ code, mark, now, result: { individual: true } }),
      P.investorStep({ code, mark, now, result: { code, notFound: true, fetchedAt: now } }),
      P.investorStep({ code, mark, now, error: new Error("nhiều kết quả " + code), more: true }),
      P.investorStep({ code, mark, now, prev: { more: 2 }, error: new Error("x"), more: true }),
    ];
    for (const st of steps) {
      assert.equal(st.doc, null, st.kind);
      assert.ok(!leaks(code, st.tried, st.skip, st.log), `${st.kind}: ${JSON.stringify([st.tried, st.skip, st.log])}`);
      assert.ok(!JSON.stringify([st.tried, st.skip]).includes(SECRET));
      for (const k of Object.keys({ ...st.tried, ...st.skip })) assert.equal(k, mark);
    }
    assert.deepEqual(steps.map((s) => s.kind), ["error", "error", "personal", "missing", "more", "skip"]);
    assert.equal(steps[0].tried[mark].why.includes("<mã>"), true);
    assert.equal(steps[0].streak, true); assert.equal(steps[4].streak, false);
  }
  // Mã không có trên trang: KHÔNG doc notFound theo mã, chỉ dấu; cá nhân: chỉ dấu.
  const miss = P.investorStep({ code: CODES[0], mark: MARK(CODES[0]), now, result: { notFound: true } });
  assert.equal(miss.doc, null); assert.equal(miss.skip[MARK(CODES[0])].why, "không có trên trang");
  // Đơn vị có doc: ghi investor/<mã> như trước (id = mã là doc của đơn vị, không phải cá nhân).
  const ok = P.investorStep({ code: CODES[0], mark: MARK(CODES[0]), now, result: { code: CODES[0], fullName: "ĐƠN VỊ GIẢ" } });
  assert.equal(ok.kind, "doc"); assert.equal(ok.doc.coll, "investor"); assert.equal(ok.doc.id, CODES[0]); assert.equal(ok.tried, null);
});

test("nhiều kết quả (MorePages): lần 1, 2 thử lại sau; lần 3 thì ngừng (ghi dấu), đếm theo dấu", () => {
  const code = CODES[0], mark = MARK(code), now = "2026-12-12T10:00:00.000Z";
  const s1 = P.investorStep({ code, mark, now, error: new Error("m"), more: true });
  assert.equal(s1.tried[mark].more, 1);
  const s2 = P.investorStep({ code, mark, now, prev: s1.tried[mark], error: new Error("m"), more: true });
  assert.equal(s2.tried[mark].more, 2); assert.equal(s2.skip, null);
  const s3 = P.investorStep({ code, mark, now, prev: s2.tried[mark], error: new Error("m"), more: true });
  assert.equal(s3.kind, "skip"); assert.ok(s3.skip[mark]); assert.equal(s3.tried, null);
  assert.equal(P.INVESTOR_MORE_MAX, 3);
  // Sau khi ngừng: không còn là mục tiêu, kể cả sau 30 ngày.
  const later = Date.parse(now) + 30 * 864e5;
  assert.deepEqual(P.investorTargets([code], {}, { now: later, skipped: s3.skip, tried: {}, hashOf: MARK }), []);
});

test("investorTargets với dấu: tried / skipped khoá theo dấu; khoá theo mã của bản cũ bị bỏ qua", () => {
  const now = Date.parse("2026-12-12T10:00:00Z"), recent = "2026-12-11T00:00:00Z";
  const [a, b, c] = CODES;
  assert.deepEqual(P.investorTargets(CODES, {}, { now, hashOf: MARK }), CODES);
  assert.deepEqual(P.investorTargets(CODES, {}, { now, tried: { [MARK(a)]: { at: recent } }, hashOf: MARK }), [b, c]); // lỗi gần đây: nghỉ 7 ngày
  assert.deepEqual(P.investorTargets(CODES, {}, { now, skipped: { [MARK(b)]: { at: recent, why: "cá nhân" } }, hashOf: MARK }), [a, c]);
  assert.deepEqual(P.investorTargets(CODES, {}, { now, tried: { [a]: { at: recent } }, hashOf: MARK }), CODES, "khoá theo mã không còn tác dụng");
});

// Đo thật 12/12/2026 (Actions, chỉ số đếm): dòng danh sách có `businessType` (LLC1, NON_BUSINESS_UNIT, HO_KD…) mà KHÔNG có `idTypes`;
// trang là Spring Page (pageSize 10, totalPages, totalElements, last). Mã loại hình là mã danh mục, không phải dữ liệu đơn vị.
test("loại hình thật của dòng danh sách: hộ kinh doanh coi như cá nhân; đơn vị (LLC1, NON_BUSINESS_UNIT) không; thiếu cả hai → chưa rõ, không lưu", () => {
  const is = (o) => P.investorIsIndividual(o);
  assert.equal(is({ row: { businessType: "HO_KD" } }), true);
  assert.equal(is({ row: { businessType: "LLC1" } }), false);
  assert.equal(is({ row: { businessType: "NON_BUSINESS_UNIT" } }), false);
  assert.equal(is({ detail: { idTypes: "TAX_CODE", businessType: "NON_BUSINESS_UNIT" } }), false);
  assert.equal(P.investorKindUnknown({ row: {}, detail: {} }), true);
  assert.equal(P.investorKindUnknown({ row: { businessType: null }, detail: { idTypes: "" } }), true);
  assert.equal(P.investorKindUnknown({ row: { businessType: "LLC1" } }), false);
  assert.equal(P.investorKindUnknown({ detail: { idTypes: "TAX_CODE" } }), false);
  const code = CODES[0], mark = MARK(code);
  const st = P.investorStep({ code, mark, now: "2026-12-12T10:00:00.000Z", result: { individual: true, unknown: true } });
  assert.equal(st.doc, null); assert.equal(st.skip[mark].why, "chưa rõ loại hình"); assert.ok(!leaks(code, st.skip, st.log));
  // Dạng trang đã đo: một dòng đủ trang; 10 dòng của 159 trang là chưa hết.
  assert.equal(P.investorLookupComplete({ content: [{}], totalPages: 1, totalElements: 1, pageSize: 10, currentPage: 1, first: true, last: true }), true);
  assert.equal(P.investorLookupComplete({ content: Array(10).fill({}), totalPages: 159, totalElements: 1585, pageSize: 10, currentPage: 1, first: true, last: false }), false);
});

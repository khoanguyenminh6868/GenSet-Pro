// Thông tin chủ đầu tư hằng tháng (genbid-sync.js investors, Khoa duyệt 12/12/2026): hàm thuần ở sync-pure.js. Dữ liệu chi tiết
// dưới đây có CẤU TRÚC như phản hồi thật của muasamcong (đo trên GitHub Actions 12/12/2026); giá trị là dữ liệu GIẢ có nhãn,
// trừ tên trường.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");

// Giờ Việt Nam → mốc ms (UTC+7).
const vn = (s) => Date.parse(s.replace(" ", "T") + ":00+07:00");
const SLOTS = ["10:10", "14:10", "18:10"];

test("lịch: ngày làm việc đầu tháng, sau Sync của ngày, không cuối tuần, không sát mốc Sync kế", () => {
  // 01/12/2026 là thứ Ba.
  const at = (t, o = {}) => P.investorDue({ now: vn(t), slots: SLOTS, host: "PC1", lastSync: "2026-12-01 10:10", ...o });
  assert.equal(at("2026-12-01 09:00").why, "chờ Sync đầu ngày");
  assert.equal(at("2026-12-01 10:30", { lastSync: "2026-11-30 18:10" }).why, "Sync hôm nay chưa chạy xong");
  assert.deepEqual(at("2026-12-01 10:30"), { due: true, why: "", month: "2026-12" });
  assert.equal(at("2026-12-01 13:50").why, "sắp tới Sync 14:10");
  assert.equal(at("2026-12-01 13:30").due, true);
  // Mốc 14:10 đã Sync (máy bật buổi chiều): vẫn tính là sau Sync của ngày.
  assert.equal(at("2026-12-01 15:00", { lastSync: "2026-12-01 14:10" }).due, true);
  assert.equal(at("2026-12-01 19:00", { lastSync: "2026-12-01 18:10" }).due, true);
});

test("lịch: cuối tuần, tháng bắt đầu bằng cuối tuần, tháng đã xong, sang tháng mới", () => {
  // 01/11/2026 là Chủ nhật: ngày làm việc đầu tháng là thứ Hai 02/11.
  assert.equal(P.investorDue({ now: vn("2026-11-01 11:00"), lastSync: "2026-11-01 10:10" }).why, "cuối tuần");
  assert.equal(P.investorDue({ now: vn("2026-12-05 11:00"), lastSync: "2026-12-05 10:10" }).why, "cuối tuần"); // thứ Bảy
  assert.equal(P.investorDue({ now: vn("2026-11-02 11:00"), lastSync: "2026-11-02 10:10" }).due, true);
  const done = { month: "2026-12", doneAt: "2026-12-01T08:00:00Z", host: "PC1" };
  assert.equal(P.investorDue({ now: vn("2026-12-02 11:00"), lastSync: "2026-12-02 10:10", round: done }).why, "tháng 2026-12 đã xong");
  // Sang tháng: bản ghi tháng trước (xong hay dở) không chặn tháng mới.
  assert.equal(P.investorDue({ now: vn("2027-01-01 11:00"), lastSync: "2027-01-01 10:10", round: done }).due, true);
  assert.equal(P.investorDue({ now: vn("2027-01-01 11:00"), lastSync: "2027-01-01 10:10", round: { month: "2026-12", host: "PC2", leaseUntil: "2026-12-30T00:00:00Z" } }).due, true);
  // Chưa xong tháng trước, đã qua ngày đầu: ngày làm việc sau vẫn làm tiếp.
  assert.equal(P.investorDue({ now: vn("2026-12-03 11:00"), lastSync: "2026-12-03 10:10", round: { month: "2026-12", host: "PC1" } }).due, true);
});

test("lịch: hai máy — máy khác giữ khoá còn hạn thì chờ, hết hạn thì làm tiếp; chính máy mình thì làm tiếp", () => {
  const now = vn("2026-12-01 11:00"), lease = new Date(now + 10 * 60e3).toISOString(), gone = new Date(now - 60e3).toISOString();
  const base = { now, lastSync: "2026-12-01 10:10", host: "PC1" };
  assert.equal(P.investorDue({ ...base, round: { month: "2026-12", host: "sandbox", leaseUntil: lease } }).why, "máy sandbox đang làm");
  assert.equal(P.investorDue({ ...base, round: { month: "2026-12", host: "sandbox", leaseUntil: gone } }).due, true);
  assert.equal(P.investorDue({ ...base, round: { month: "2026-12", host: "PC1", leaseUntil: lease } }).due, true);
});

test("mã cần lấy: chưa có doc (mới); doc đã có không lấy lại (Khoa #1496); lỗi trong tháng để tháng sau; chạy dở làm tiếp", () => {
  const codes = ["0100109106", "vn0100109106", "z000055565", "0105470482-001", "", null, "bad code!", "2601162707"];
  const have = { "0100109106": { fetchedAt: "2026-01-01T00:00:00Z" }, "2601162707": { notFound: true, fetchedAt: "2026-12-01T00:00:00Z" } };
  // "vn" bỏ, trùng mã chỉ một lần; mã rác bỏ; z… và mã chi nhánh -001 mỗi mã một doc (không gộp).
  assert.deepEqual(P.investorTargets(codes, have), ["z000055565", "0105470482-001"]);
  assert.deepEqual(P.investorTargets(codes, have, { tried: { z000055565: "lỗi mạng" } }), ["0105470482-001"]);
  // Chạy dở: phần đã lấy có doc → lượt sau chỉ còn phần chưa lấy.
  assert.deepEqual(P.investorTargets(codes, { ...have, z000055565: { fetchedAt: "2026-12-01T00:00:00Z" } }), ["0105470482-001"]);
  // Tuỳ chọn làm mới (mặc định tắt): bản cũ hơn 30 ngày lấy lại.
  assert.deepEqual(P.investorTargets(codes, have, { refreshDays: 30, now: Date.parse("2026-12-12T00:00:00Z") }), ["0100109106", "z000055565", "0105470482-001"]);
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

import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const N = require(process.argv[2] + "/wt95c/bot/genbid-hsmt/sync-pure.js"), O = require(process.argv[2] + "/wtbase/bot/genbid-hsmt/sync-pure.js");
const cat = [{ code: "CN1", name: "Cá nhân" }, { code: "K1", name: "Hộ kinh doanh" }, { code: "K2", name: "Hộ gia đình" }, { code: "K3", name: "Hộ cá thể" }, { code: "K4", name: "HỘ KINH DOANH" },
  { code: "K5", name: "Hộ  kinh doanh" }, { code: "K6", name: "Hộ kinh doanh".normalize("NFD") }, { code: "K7", name: "Cá nhân kinh doanh" }, { code: "K8", name: "Thương nhân cá nhân" },
  { code: "K9", name: "Hộ KD" }, { code: "K11", name: "Cá  nhân" }, { code: "K12", name: " Hộ kinh doanh cá thể" }, { code: "LLC1", name: "Công ty TNHH" }, { code: "NON_BUSINESS_UNIT", name: "Đơn vị sự nghiệp" }, { code: "BR", name: "Chi nhánh" }, { code: "K10", name: "Tổ hợp tác" }, { code: "K13", name: "Hợp tác xã" }, { code: "K14", name: "Doanh nghiệp tư nhân" }];
// kết quả quyết định: saved / not-saved(cá nhân) / not-saved(chưa rõ: retry nếu !loaded)
const dec = (P, a) => P.investorIsIndividual(a) ? "cá nhân" : P.investorKindUnknown(a) ? (!P.investorKindsLoaded(a.types) && (a.detail?.businessType || a.row?.businessType) ? "LỖI-thử-lại" : "chưa rõ") : "LƯU";
const rows = [];
const run = (label, a) => rows.push([label, dec(N, a)]);
console.log("== danh mục tải được");
for (const c of cat) for (const id of ["TAX_CODE", ""]) run(`${c.code} "${c.name}" idTypes=${JSON.stringify(id)}`, { detail: { idTypes: id, businessType: c.code }, types: cat });
console.log("== danh mục KHÔNG tải được");
for (const t of [[], undefined, null, {}, "x", [null], [{ code: "K1" }]]) for (const code of ["HGD", "HO_GD", "HO_CT", "K1", "HO_KD", "LLC1", "NON_BUSINESS_UNIT", "BR", "RO", "SC", "ECONOMY_ORG", "LEGAL_TYPE_OTHER", "llc1", "ZZ"]) for (const id of ["TAX_CODE", ""]) if (!(t !== undefined && id === "" && ["HGD", "ZZ"].indexOf(code) < 0 && JSON.stringify(t) !== "[]")) run(`types=${JSON.stringify(t)} mã=${code} idTypes=${JSON.stringify(id)}`, { detail: { idTypes: id, businessType: code }, types: t });
console.log("== lệch chi tiết / dòng / idTypes");
run("detail TAX_CODE, row CITIZEN_ID", { detail: { idTypes: "TAX_CODE", businessType: "LLC1" }, row: { idTypes: "CITIZEN_ID" }, types: cat });
run("detail '', row CITIZEN_ID", { detail: { idTypes: "", businessType: "LLC1" }, row: { idTypes: "CITIZEN_ID" }, types: cat });
run("detail TAX_CODE, không loại hình, không danh mục", { detail: { idTypes: "TAX_CODE" }, types: [] });
run("detail TAX_CODE, không loại hình, có danh mục", { detail: { idTypes: "TAX_CODE" }, types: cat });
run("detail {}, row LLC1 idTypes TAX_CODE", { detail: {}, row: { idTypes: "TAX_CODE", businessType: "LLC1" }, types: cat });
run("businessType 'null' + TAX_CODE, không danh mục", { detail: { idTypes: "TAX_CODE", businessType: "null" }, types: [] });
run("hộ KD ở row, org ở detail", { detail: { idTypes: "TAX_CODE", businessType: "LLC1" }, row: { businessType: "K1" }, types: cat });
run("danh mục một phần (chỉ LLC1), mã K1 TAX_CODE", { detail: { idTypes: "TAX_CODE", businessType: "K1" }, types: [{ code: "LLC1", name: "Công ty TNHH" }] });
run("danh mục một phần (chỉ LLC1), mã BR TAX_CODE", { detail: { idTypes: "TAX_CODE", businessType: "BR" }, types: [{ code: "LLC1", name: "Công ty TNHH" }] });
for (const r of rows) console.log(r[0].padEnd(70), r[1]);
// cũ → mới: có chuyển "không lưu → lưu" nào không (danh mục tải được, mọi tên)
let regress = [];
for (const c of cat) for (const id of ["TAX_CODE", "", ",TAX_CODE", "CITIZEN_ID"]) for (const where of ["detail", "row"]) { const a = { [where]: { idTypes: id, businessType: c.code }, types: cat }; const o = O.investorIsIndividual(a) || O.investorKindUnknown(a), n = N.investorIsIndividual(a) || N.investorKindUnknown(a); if (o && !n) regress.push([c.code, id, where]); }
console.log("cũ không lưu → mới LƯU (danh mục tải được):", JSON.stringify(regress));

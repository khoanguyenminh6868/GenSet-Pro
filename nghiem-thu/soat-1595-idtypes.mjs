import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const N = require(process.argv[2] + "/wt95b/bot/genbid-hsmt/sync-pure.js"), O = require(process.argv[2] + "/wtbase/bot/genbid-hsmt/sync-pure.js");
const cat = [{ code: "CN1", name: "Cá nhân" }, { code: "K1", name: "Hộ kinh doanh" }, { code: "K2", name: "Hộ gia đình" }, { code: "K3", name: "Hộ cá thể" }, { code: "K4", name: "HỘ KINH DOANH" },
  { code: "K5", name: "Hộ  kinh doanh" }, { code: "K6", name: "Hộ kinh doanh".normalize("NFD") }, { code: "K7", name: "Cá nhân kinh doanh" }, { code: "K8", name: "Thương nhân cá nhân" },
  { code: "K9", name: "Hộ KD" }, { code: "LLC1", name: "Công ty TNHH" }, { code: "NON_BUSINESS_UNIT", name: "Đơn vị sự nghiệp" }, { code: "BR", name: "Chi nhánh" }, { code: "K10", name: "Tổ hợp tác" }];
const show = (label, a) => console.log(label.padEnd(64), "cá nhân:", N.investorIsIndividual(a), "chưa rõ:", N.investorKindUnknown(a), "→", N.investorIsIndividual(a) || N.investorKindUnknown(a) ? "KHÔNG lưu" : "LƯU");
console.log("== danh mục tải được");
for (const c of cat) for (const id of ["TAX_CODE", ""]) show(`${c.code} "${c.name}" idTypes=${JSON.stringify(id)}`, { detail: { idTypes: id, businessType: c.code }, types: cat });
console.log("== danh mục KHÔNG tải được (types = [])");
for (const code of ["CN1", "K1", "HO_KD", "HKD", "HGD", "HO_GD", "HOGIADINH", "HO_CT", "HCT", "CA_NHAN", "CANHAN", "INDIVIDUAL", "PERSONAL", "PERSON", "LLC1", "NON_BUSINESS_UNIT"]) for (const id of ["TAX_CODE", ""]) show(`mã ${code} idTypes=${JSON.stringify(id)}`, { detail: { idTypes: id, businessType: code }, types: [] });
console.log("== danh mục tải được nhưng mã không có tên");
for (const id of ["TAX_CODE", ""]) show(`mã ZZ lạ idTypes=${JSON.stringify(id)}`, { detail: { idTypes: id, businessType: "ZZ" }, types: cat });
console.log("== lệch chi tiết / dòng");
show("detail TAX_CODE, row CCCD", { detail: { idTypes: "TAX_CODE", businessType: "LLC1" }, row: { idTypes: "CITIZEN_ID" }, types: cat });
show("detail '' , row CCCD", { detail: { idTypes: "", businessType: "LLC1" }, row: { idTypes: "CITIZEN_ID" }, types: cat });
show("detail null, row CCCD", { detail: { idTypes: null, businessType: "LLC1" }, row: { idTypes: "CITIZEN_ID" }, types: cat });
show("detail LLC1, row K1 (hộ KD)", { detail: { idTypes: "TAX_CODE", businessType: "LLC1" }, row: { businessType: "K1" }, types: cat });
show("detail K1, row LLC1", { detail: { idTypes: "TAX_CODE", businessType: "K1" }, row: { businessType: "LLC1" }, types: cat });
show("detail không loại hình, row K1", { detail: { idTypes: "TAX_CODE" }, row: { businessType: "K1" }, types: cat });
show("detail rỗng không idTypes, row LLC1", { detail: {}, row: { businessType: "LLC1" }, types: cat });
console.log("== types không phải mảng / hỏng");
for (const ty of [undefined, null, {}, "x", [null], [{ code: "K1" }], [{ code: 1, name: "Hộ kinh doanh" }]]) show("types=" + JSON.stringify(ty) + " K1 TAX_CODE", { detail: { idTypes: "TAX_CODE", businessType: "K1" }, types: ty });
console.log("== cũ vs mới, danh mục tải được, idTypes TAX_CODE|'': tên đổi");
for (const c of cat) for (const id of ["TAX_CODE", ""]) { const a = { detail: { idTypes: id, businessType: c.code }, types: cat }; const o = O.investorIsIndividual(a) || O.investorKindUnknown(a), n = N.investorIsIndividual(a) || N.investorKindUnknown(a); if (o !== n) console.log(" ", c.code, c.name, JSON.stringify(id), o ? "không lưu" : "lưu", "→", n ? "không lưu" : "lưu"); }

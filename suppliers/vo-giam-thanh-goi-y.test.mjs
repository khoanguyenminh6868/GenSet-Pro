// node --test suppliers/vo-giam-thanh-goi-y.test.mjs — Gợi ý cấu hình so khối lượng / kích thước / độ ồn với ĐÚNG bản (vo-giam-thanh PR 3,
// Khoa duyệt 12/12/2026): HSMT đòi máy có vỏ giảm thanh (vỏ cách âm / giảm âm / chống ồn) → số của máy có vỏ; đòi máy trần → số máy trần;
// không nêu → như trước. Nguồn chỉ ghi số của bản kia → "xác nhận khi đặt hàng", không mượn số bản kia. Dòng thật của suppliers/cn (build()).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { khoaRules, buildAsked, rowBuilds } from "./config-bot.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CAT = globalThis.GenbidCatalog;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8"));
// Dòng tổ máy như config-bot đọc (`uses` của build()), dòng nguồn bắt đầu bằng `start`.
const useOf = (id, start) => {
  for (const e of CAT.build([sup(id)]).engines) for (const u of e.uses) if (String(u.line || "").startsWith(start)) return u;
  throw new Error(`không thấy dòng ${start}`);
};
const cfg = (checks = []) => ({ rank: 1, checks });
const R = (code, item, requirement, extra = {}) => ({ code, item, requirement, quote: requirement, part: "genset", level: "core", ...extra });
const CANOPY = R("canopy", "Vỏ cách âm", "Tổ máy có vỏ cách âm (vỏ giảm âm) đồng bộ", { level: "option" });
const OPEN = R("genset_type", "Loại tổ máy", "Máy trần (open type), lắp cố định");
const st = (c) => c.checks.map((x) => [x.item, x.status, x.confirm || null, x.offered || ""]);

test("buildAsked: vỏ cách âm / giảm âm / chống ồn → máy có vỏ; máy trần / open type → máy trần; giảm âm ống xả, 'không yêu cầu', 'tùy chọn', cả hai → null", () => {
  const W = R("weight", "Khối lượng", "≤ 3000 kg");
  assert.equal(buildAsked([W, CANOPY], W), "enclosed");
  assert.equal(buildAsked([W, R("canopy", "Vỏ", "Vỏ chống ồn, sơn tĩnh điện")], W), "enclosed");
  assert.equal(buildAsked([R("weight", "Khối lượng", "≤ 3000 kg (máy có vỏ giảm thanh)")], R("weight", "Khối lượng", "≤ 3000 kg (máy có vỏ giảm thanh)")), "enclosed");
  assert.equal(buildAsked([W, OPEN], W), "open");
  assert.equal(buildAsked([W], W), null, "HSMT không nêu");
  assert.equal(buildAsked([W, R("other", "Ống xả", "Ống xả có bộ giảm âm loại công nghiệp")], W), null, "giảm âm của ống xả, không phải vỏ (và không phải mục canopy / genset_type)");
  assert.equal(buildAsked([W, R("canopy", "Vỏ cách âm", "Vỏ cách âm: không yêu cầu")], W), null);
  assert.equal(buildAsked([W, R("canopy", "Vỏ cách âm", "Vỏ cách âm (tùy chọn)")], W), null);
  assert.equal(buildAsked([W, CANOPY, OPEN], W), null, "cả hai bản: không đoán");
  // Cả từ (soát #1520): "máy trang bị" / "máy Trang bị kèm" không phải "máy trần" (chữ thật của HSMT trong bidhist); \b của JS không hiểu chữ có dấu.
  assert.equal(buildAsked([W, R("genset_type", "Loại tổ máy", "Tổ máy cố định; mỗi máy trang bị 02 bộ sạc ắc quy")], W), null);
  assert.equal(buildAsked([W, R("genset_type", "Loại tổ máy", "Kiểu tổ máy\nTrang bị kèm: Ắc quy")], W), null);
  assert.equal(buildAsked([W, R("genset_type", "Loại tổ máy", "Kiểu máy: Máy trần; lắp cố định")], W), "open");
  assert.equal(buildAsked([W, R("genset_type", "Loại tổ máy", "Loại: máy trần.")], W), "open");
  assert.equal(buildAsked([W, R("canopy", "Vỏ", "Có vỏ chống ồn đồng bộ")], W), "enclosed");
  assert.equal(buildAsked([W, R("canopy", "Vỏ", "Vỏ cách âmx")], W), null);
});

test("long-gen LGXL-11 (400 kg máy trần, 600 kg máy có vỏ): HSMT đòi vỏ → so 600; đòi máy trần → so 400; không nêu → như trước", () => {
  const row = useOf("long-gen", "| LGXL-11 |");
  assert.deepEqual(rowBuilds(row, "weight", "kg").map((x) => `${x.build}=${x.s.value}`).sort(), ["enclosed=600", "open=400"]);
  const W = R("weight", "Khối lượng", "≤ 500 kg");
  assert.deepEqual(st(khoaRules(cfg(), [W, CANOPY], row)), [["Khối lượng", "not_met", null, "600 kg (máy có vỏ giảm thanh, KG (silent))"]]);
  assert.deepEqual(st(khoaRules(cfg(), [W, OPEN], row)), [["Khối lượng", "met", null, "400 kg (máy trần, KG (open))"]]);
  // Không nêu bản: như trước (tiêu đề nêu bản → không so, không đổi).
  assert.deepEqual(st(khoaRules(cfg(), [W], row)), []);
  // Kích thước: mm, so từng chiều với đúng bản.
  const D = R("dimensions", "Kích thước", "≤ 1700 x 900 x 1200 mm");
  assert.deepEqual(st(khoaRules(cfg(), [D, CANOPY], row)), [["Kích thước", "met", null, "1600*800*1100 mm (máy có vỏ giảm thanh, L*M*H(mm) (silent))"]]);
});

test("nguồn chỉ ghi số của bản kia → xác nhận khi đặt hàng, KHÔNG mượn số bản kia (long-gen n107 LGMS1815: ô kích thước máy có vỏ '40HQ')", () => {
  const row = useOf("long-gen", "| LGMS1815 |");
  const D = R("dimensions", "Kích thước", "≤ 7000 x 2500 x 2600 mm");
  const c = khoaRules(cfg([{ item: "Kích thước", part: "genset", status: "unclear", offered: "" }]), [D, CANOPY], row).checks[0];
  assert.deepEqual([c.status, c.confirm], ["confirm", "order"]);
  assert.match(c.note, /nguồn chưa ghi kích thước của máy có vỏ giảm thanh/);
  assert.match(c.note, /không dùng số của máy trần/);
  assert.doesNotMatch(c.status, /met/);
  // Cùng dòng, HSMT đòi máy trần: so số máy trần 6150*2150*2400.
  assert.equal(khoaRules(cfg(), [D, OPEN], row).checks[0].status, "met");
  // Khối lượng máy có vỏ có (19500): so.
  assert.equal(khoaRules(cfg(), [R("weight", "Khối lượng", "≤ 20000 kg"), CANOPY], row).checks[0].status, "met");
});

test("dòng chỉ có số KHÔNG ghi bản: như trước (HSMT đòi vỏ, dòng không nói bản → không đổi)", () => {
  const row = { header: ["| Model | Weight (kg)"], line: "| X-1 | 3550", title: "", specs: [{ key: "weight", label: "Gross Weight(kg)", value: "3550" }] };
  assert.equal(khoaRules(cfg(), [R("weight", "Khối lượng", "≤ 3000 kg"), CANOPY], row).checks.length, 0);
  // HSMT đòi máy trần ở mục riêng, dòng một số chưa rõ bản: cũng không so (như khi đòi vỏ).
  assert.equal(khoaRules(cfg(), [R("weight", "Khối lượng", "≤ 3000 kg"), OPEN], row).checks.length, 0);
  // HSMT không nêu bản: so như trước.
  assert.equal(khoaRules(cfg(), [R("weight", "Khối lượng", "≤ 3000 kg")], row).checks[0].status, "not_met");
});

test("số cố định / không có trần: như trước (bản không xét)", () => {
  const row = useOf("long-gen", "| LGXL-11 |");
  const f = khoaRules(cfg(), [R("weight", "Khối lượng", "620 kg"), CANOPY], row).checks[0];
  assert.equal(f.status, "confirm");
  assert.match(f.note, /số cố định/);
});

test("check đã đạt / không đạt / mâu thuẫn nguồn: không đụng", () => {
  const row = useOf("long-gen", "| LGXL-11 |");
  const W = R("weight", "Khối lượng", "≤ 500 kg");
  assert.equal(khoaRules(cfg([{ item: "Khối lượng", part: "genset", status: "met" }]), [W, CANOPY], row).checks[0].status, "met");
  assert.equal(khoaRules(cfg([{ item: "Khối lượng", part: "genset", status: "unclear", conflict: true }]), [W, CANOPY], row).checks[0].status, "unclear");
});

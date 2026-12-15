// node --test suppliers/westinpower-tan-so.test.mjs — westinpower-tan-so (Khoa duyệt 14/12/2026): tờ westinpower khác TẦN SỐ hoặc
// ĐIỆN ÁP là cấu hình riêng. Ở bước ứng viên: luật "một tổ máy một chỗ" (`oneSetRows`, #1637 / #1653) không gộp hai dòng tờ khác
// tần số / điện áp (hay một bên không ghi), và tiêu đề ứng viên ghi tần số + điện áp của tờ để hai cấu hình cùng tên phân biệt được.
// Chỉ westinpower; dữ liệu thật cn/westinpower.json.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { candidates, hintsOf, oneSetRows, catalogMd, setCfgOf } from "./config-bot.mjs";

process.env.GENBID_STD_ENGINE = "0";
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog;
const W = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "westinpower.json"), "utf8"));
const free = () => ({ ...hintsOf("Chương V. Yêu cầu kỹ thuật\nMáy phát điện 60Hz, động cơ 1106A-70TAG3"), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const list = [W], cat = C.build(list), cap = { value: 197, unit: "kVA" };
const r = candidates(cat, cap, free(), { suppliers: list });
const row = (n) => r.all.find((x) => x.u.n === n && x.u.genset);

// sua-nho-1412-b (Khoa duyệt 14/12/2026): bảng tờ cũ n1118 TP220TS (link 50 Hz, chữ tờ 60 Hz 277/480 V) đã bỏ; ca "một bên không ghi
// điện áp" thử bằng bản chép dòng n1125 bỏ tần số + điện áp.
test("TP220TS: tờ 127/220 V n1125 và 220/380 V n1128 không gộp; dòng không ghi điện áp cũng không gộp vào chúng", () => {
  assert.equal(row(1118), undefined, "bảng tờ cũ n1118 đã bỏ");
  for (const n of [1125, 1128]) assert.ok(row(n), `n${n}`);
  assert.equal(setCfgOf(row(1125).u), "60|127/220");
  assert.equal(setCfgOf(row(1128).u), "60|220/380");
  assert.equal(oneSetRows(r.all.filter((x) => [1125, 1128].includes(x.u.n))).size, 0);
  // Bản chép như bảng tờ cũ n1118 trước đây: không tần số, không điện áp, không đầu phát, không phải bản ghi tờ `parts`.
  const b = row(1125), bare = { ...b, a: null, u: { ...b.u, n: 1118, freq: null, setVolt: undefined, other: null, sheetParts: undefined }, why: [] };
  assert.equal(setCfgOf(bare.u), null);
  assert.equal(oneSetRows([bare, { ...b, why: [] }]).size, 0);
  // Đối chứng: dòng ghi đúng tần số + điện áp của tờ n1125 thì gộp như luật cũ (một tổ máy).
  const a = bare, w = { ...a, u: { ...a.u, freq: 60, setVolt: "127/220V" }, why: [] };
  assert.equal(oneSetRows([w, { ...b, why: [] }]).size, 1);
  // NCC khác: luật không đổi (không cần setVolt; dòng bảng ghi 60 Hz như luật #1653).
  const o = (x) => ({ ...x, u: { ...x.u, supplierId: "ncc-khac", setVolt: undefined, freq: 60 }, why: [] });
  assert.equal(oneSetRows([o(a), o(b)]).size, 1);
});

test("tiêu đề ứng viên ghi tần số + điện áp của tờ westinpower (hai cấu hình cùng tên phân biệt được)", () => {
  const { md } = catalogMd(cat, cap, free(), { suppliers: list });
  const heads = md.split("\n").filter((l) => /^### \d+\. TP220TS /.test(l));
  assert.ok(heads.length >= 1, "có dòng TP220TS");
  for (const h of heads) assert.match(h, /^### \d+\. TP220TS (\(tờ: 60 Hz, (220\/127V|380\/220V)\) )?— /);
  assert.ok(heads.some((h) => /\(tờ: 60 Hz, (220\/127V|380\/220V)\)/.test(h)));
});

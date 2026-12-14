// Chọn cấu hình đạt hết (ai-chon-dat-het, Khoa 14/12/2026 "merge đi. làm 2,3"): mục bắt buộc cần xác nhận ghi ở gaps,
// một câu ở notes khi không cấu hình nào đạt hết, lời của lệnh check, dòng đầu catalog.md, cờ GENBID_DAT_HET.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rankConfigs, openItemsOf, openNotes, openText, OPEN_GAP, OPEN_NOTE } from "./config-bot.mjs";

const reqs = [
  { item: "Tỷ số nén", part: "engine", level: "core", requirement: "≥ 19:1" },
  { item: "Bộ điều tốc", part: "engine", level: "core", requirement: "Điện tử" },
  { item: "Bồn dầu", part: "genset", level: "option", requirement: "Bồn 8 giờ" },
  { item: "Bảo vệ, dừng máy", part: "controller", level: "core", requirement: "Dừng máy khi", parts: [{ item: "Quá áp" }, { item: "Thấp áp" }] },
];
const cfg = (model, checks, extra = {}) => ({ engine: { model, make: "Cummins" }, alternator: { model: "UCI274" }, controller: { model: "DSE7320" }, suppliers: [{ supplierId: "x", n: 1 }], checks, ...extra });
const ck = (item, status, extra = {}) => ({ item, part: "engine", level: "core", status, ...extra });
const ctl = (a, b) => ({ item: "Bảo vệ, dừng máy", part: "controller", level: "core", status: "unclear", parts: [{ item: "Quá áp", status: a }, { item: "Thấp áp", status: b }] });
const allMet = (m) => cfg(m, [ck("Tỷ số nén", "met"), ck("Bộ điều tốc", "met"), ck("Bồn dầu", "unclear", { level: "option" }), ctl("met", "met")]);

test("openItemsOf: chưa rõ, met chưa kiểm, phần BĐK, yêu cầu chưa có check; bỏ option và confirm chứng từ", () => {
  assert.deepEqual(openItemsOf(allMet("A"), reqs), []);
  const c = cfg("B", [ck("Tỷ số nén", "unclear"), ck("Bộ điều tốc", "met", { unverified: true }), ctl("met", "unclear")]);
  assert.deepEqual(openItemsOf(c, reqs), ["Tỷ số nén", "Bộ điều tốc", "Bảo vệ, dừng máy (Thấp áp)"]);
  assert.deepEqual(openItemsOf(cfg("C", [ck("Tỷ số nén", "confirm"), ck("Bộ điều tốc", "met"), ctl("met", "met")]), reqs), []);
  assert.deepEqual(openItemsOf(cfg("D", [ck("Tỷ số nén", "met"), ctl("met", "met")]), reqs), ["Bộ điều tốc"]);
});

test("có cấu hình đạt hết: gaps nêu mục của cấu hình còn lại, không ghi notes", () => {
  const r = { requirements: reqs, configs: [allMet("A"), cfg("B", [ck("Tỷ số nén", "unclear"), ck("Bộ điều tốc", "met"), ctl("met", "met")], { gaps: ["Hỏi bảo hành"] })] };
  rankConfigs(r);
  const b = r.configs.find((c) => c.engine.model === "B"), a = r.configs.find((c) => c.engine.model === "A");
  assert.deepEqual(b.gaps, ["Hỏi bảo hành", "Cần xác nhận (yêu cầu bắt buộc): Tỷ số nén."]);
  assert.ok(!(a.gaps || []).some((g) => OPEN_GAP.test(g)));
  assert.ok(!(r.notes || []).some((n) => OPEN_NOTE.test(n)));
  assert.equal(openText(r), "");
});

test("không cấu hình nào đạt hết: một câu notes chỉ tới Tìm NCC / internet, lời cho agent; chạy lại không nhân đôi", () => {
  const r = { requirements: reqs, configs: [cfg("B", [ck("Tỷ số nén", "unclear"), ck("Bộ điều tốc", "met"), ctl("met", "met")]), cfg("C", [ck("Tỷ số nén", "unclear"), ck("Bộ điều tốc", "unclear"), ctl("met", "met")])] };
  rankConfigs(r);
  rankConfigs(r);
  const n = r.notes.filter((x) => OPEN_NOTE.test(x));
  assert.equal(n.length, 1);
  assert.match(n[0], /^Chưa có cấu hình nào chắc chắn đạt mọi yêu cầu bắt buộc: cấu hình ít mục nhất \(#1 Cummins B\) còn 1 mục cần xác nhận \(Tỷ số nén\)\. Bấm Tìm NCC/);
  assert.match(n[0], /tìm trên internet\.$/);
  for (const c of r.configs) assert.equal(c.gaps.filter((g) => OPEN_GAP.test(g)).length, 1);
  assert.match(openText(r), /^CHƯA CÓ CẤU HÌNH NÀO ĐẠT HẾT/);
  // Khi đã có cấu hình đạt hết (agent thay ứng viên), câu notes cũ của code đi.
  r.configs.push(allMet("A"));
  rankConfigs(r);
  assert.ok(!r.notes.some((x) => OPEN_NOTE.test(x)));
});

test("cờ GENBID_DAT_HET=0: không ghi gì, gỡ dòng cũ của code", () => {
  const r = { requirements: reqs, configs: [cfg("B", [ck("Tỷ số nén", "unclear"), ck("Bộ điều tốc", "met"), ctl("met", "met")])] };
  openNotes(r);
  assert.ok(r.notes.some((x) => OPEN_NOTE.test(x)));
  process.env.GENBID_DAT_HET = "0";
  try {
    openNotes(r);
    assert.ok(!r.notes.some((x) => OPEN_NOTE.test(x)));
    assert.ok(!(r.configs[0].gaps || []).some((g) => OPEN_GAP.test(g)));
  } finally { delete process.env.GENBID_DAT_HET; }
});

test("config-prompt.md nêu luật chọn dòng không trượt mục nào và câu khi không cấu hình nào đạt hết", () => {
  const p = fs.readFileSync(new URL("./config-prompt.md", import.meta.url), "utf8");
  assert.match(p, /Rows that fail nothing first/);
  assert.match(p, /CHƯA CÓ CẤU HÌNH NÀO ĐẠT HẾT/);
  assert.match(p, /names each such requirement in `gaps`/);
});

// Ca thử riêng của người soát #1634 (không nằm trong PR).
import test from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const WT = process.env.WT;
process.env.GENBID_INGEST_TOKEN_FILE = "/tmp/claude-0/s/338348916811/scratchpad/tok";
const M = await import(pathToFileURL(`${WT}/suppliers/config-bot.mjs`).href);
const { rankConfigs, dropNotMet, notMetOf, droppedText } = M;
const reqs = [
  { item: "Tỷ số nén", part: "engine", level: "core", requirement: "≥ 17:1" },
  { item: "Bồn dầu", part: "genset", level: "option", requirement: "8 giờ" },
  { item: "Độ ồn", part: "genset", requirement: "≤ 75 dB" },
  { item: "Nhóm BĐK", part: "controller", level: "core", requirement: "x", parts: [{ item: "A" }, { item: "B" }] },
];
const cfg = (m, checks, extra = {}) => ({ engine: { model: m, make: "Cummins" }, alternator: { model: "UCI" + m }, controller: { model: "DSE7320" }, suppliers: [{ supplierId: "s", n: 1 }], checks, ...extra });
const ck = (item, status, part = "engine", extra = {}) => ({ item, part, status, level: "core", ...extra });
const names = (r) => r.configs.map((c) => c.engine.model);
for (const part of ["engine", "alternator", "genset", "controller"]) {
  test(`not_met bắt buộc ở bộ phận ${part} bị bỏ`, () => {
    const r = { requirements: reqs, configs: [cfg("A", [ck("X", "not_met", part)]), cfg("B", [ck("X", "met", part)])] };
    rankConfigs(r); assert.deepEqual(names(r), ["B"]);
  });
}
test("not_met ở check KHÔNG có level, yêu cầu khớp tên là core → bỏ; yêu cầu là option → giữ", () => {
  const r = { requirements: reqs, configs: [cfg("A", [{ item: "Độ ồn", part: "genset", status: "not_met" }]), cfg("B", [{ item: "Bồn dầu", part: "genset", status: "not_met" }])] };
  rankConfigs(r); assert.deepEqual(names(r), ["B"]);
});
test("check không khớp yêu cầu nào, không level, not_met → coi bắt buộc (bỏ)", () => {
  const r = { requirements: reqs, configs: [cfg("A", [{ item: "Mục lạ", part: "genset", status: "not_met" }])] };
  rankConfigs(r); assert.equal(r.configs.length, 0);
});
test("chưa rõ / cần xác nhận / unverified: giữ", () => {
  const r = { requirements: reqs, configs: [cfg("A", [ck("Tỷ số nén", "unclear")]), cfg("B", [ck("Tỷ số nén", "confirm")]), cfg("C", [ck("Tỷ số nén", "not_met", "engine", { unverified: true })])] };
  rankConfigs(r); assert.deepEqual(names(r).sort(), ["A", "B", "C"].filter((x) => x !== "C").sort(), "C: not_met mang cờ unverified");
});
test("nhóm BĐK: một phần not_met → bỏ; nhóm not_met mà phần đều met/unclear → giữ", () => {
  const g = (parts, st) => ck("Nhóm BĐK", st, "controller", { parts });
  const r = { requirements: reqs, configs: [cfg("A", [g([{ item: "A", status: "met" }, { item: "B", status: "not_met" }], "unclear")]), cfg("B", [g([{ item: "A", status: "met" }, { item: "B", status: "unclear" }], "not_met")])] };
  rankConfigs(r); assert.deepEqual(names(r), ["B"]);
});
test("keptFind / keptWeb / composed / named: không miễn", () => {
  const r = { requirements: reqs, configs: ["keptFind", "keptWeb", "composed", "named", "fromFind"].map((k, i) => cfg("K" + i, [ck("Tỷ số nén", "not_met")], { [k]: k === "named" ? "model" : true }))};
  rankConfigs(r); assert.equal(r.configs.length, 0);
});
test("lũy đẳng 3 lần, dropped không phình, ghi chú 1 dòng", () => {
  const r = { requirements: reqs, configs: [cfg("A", [ck("Tỷ số nén", "not_met", "engine", { offered: "16:1" })]), cfg("B", [ck("Tỷ số nén", "met")])] };
  for (let i = 0; i < 3; i++) rankConfigs(r);
  assert.equal(r.dropped.length, 1); assert.equal(r.notes.filter((n) => /^Đã bỏ/.test(n)).length, 1);
});
test("dropped phình khi cấu hình bỏ được thay bằng bản cùng key nhưng khác BĐK", () => {
  const a = cfg("A", [ck("Tỷ số nén", "not_met")]);
  const r = { requirements: reqs, configs: [a] };
  rankConfigs(r);
  r.configs = [cfg("A", [ck("Tỷ số nén", "not_met")], { controller: { model: "HGM9510" } })];
  rankConfigs(r);
  console.log("dropped sau khi đổi BĐK:", r.dropped.map((d) => d.dkey), r.notes.filter((n) => /^Đã bỏ/.test(n)));
});
test("về 0 rồi có cấu hình: message mất, dropped giữ; rồi về 0 lại: message có lại", () => {
  const r = { requirements: reqs, configs: [cfg("A", [ck("Tỷ số nén", "not_met")])] };
  rankConfigs(r); assert.match(r.message, /^Không còn cấu hình nào đạt/);
  r.configs.push(cfg("B", [ck("Tỷ số nén", "met")])); rankConfigs(r); assert.equal(r.message, undefined);
  r.configs = []; rankConfigs(r); assert.match(r.message || "", /^Không còn cấu hình nào đạt/, "configs rỗng, dropped còn → message");
});
test("message do agent ghi (không phải chung) khi configs rỗng ban đầu không bị thay", () => {
  const r = { requirements: reqs, configs: [], message: "Gói không mua máy phát.", dropped: [{ key: "k", dkey: "k|", name: "x", fails: [{ item: "Tỷ số nén", offered: "", hsmt: "" }] }] };
  rankConfigs(r); assert.equal(r.message, "Gói không mua máy phát.");
});
test("message agent cũ 'không tìm thấy…' khác chung + toàn bộ bị bỏ → message agent giữ, mất yêu cầu trượt", () => {
  const r = { requirements: reqs, configs: [cfg("A", [ck("Tỷ số nén", "not_met")])], message: "Chưa tìm thấy động cơ phù hợp." };
  rankConfigs(r); console.log("message:", r.message);
});
test("droppedText khi về 0 nói MỘT cấu hình", () => {
  const r = { requirements: reqs, configs: [cfg("A", [ck("Tỷ số nén", "not_met")])] }; rankConfigs(r);
  assert.match(droppedText(r), /MỘT cấu hình/);
});

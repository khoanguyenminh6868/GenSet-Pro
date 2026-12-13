// Câu 5 (điều phối 13/12/2026, lượt 13 giai đoạn 2 Keypower dừng vì engStandby đọc 21 / 39): (a) engPrime / engStandby bỏ phiếu theo
// PHẦN SỐ "kW/rpm" (phần đơn vị không phân biệt hoa thường, bỏ khoảng trắng), lưu chuẩn "N/rpm (kW/rpm)", ngưỡng phiếu giữ nguyên;
// `--revote` chỉ điền ô đang trống vì "không đủ phiếu"; (b) ô in "NA/1500" / "-/1500" là ô không có số.
import test from "node:test";
import assert from "node:assert/strict";
import { votesOf, winnerOf, revoteSheet, numVoteKey, judge, TEMPLATES } from "./ocr-sheets.mjs";
import { cellStats } from "./ocr-sheets-gate.mjs";

const T = TEMPLATES.keypower, rows = Object.fromEntries(T.blocks.flatMap((b) => b.rows).map((r) => [r.key, r]));
const win = (k, all) => winnerOf(votesOf(all, rows[k]), rows[k]);

test("only engPrime / engStandby vote on the number part", () => {
  assert.deepEqual(Object.values(rows).filter((r) => r.numVote).map((r) => r.key).sort(), ["engPrime", "engStandby"]);
  assert.equal(numVoteKey("480/1500 (KW /rpm)"), "480/1500 (kW/rpm)");
  assert.equal(numVoteKey("441 /1500 (kW/RPM)"), "441/1500 (kW/rpm)");
  assert.equal(numVoteKey("154,/1500 (kW /rpm)"), null);
  assert.equal(numVoteKey("NA/1500 (kW/rpm)"), null);
});

test("kW / KW split votes now agree on the number and store the canonical text", () => {
  // p156 lượt 13: 6 / 6 lượt "480/1500", 4 "kW /rpm" + 2 "KW /rpm" → trước: không đủ phiếu.
  assert.equal(win("engStandby", ["480/1500 (kW /rpm)", "480/1500 (KW /rpm)", "480/1500 (KW /rpm)", "480/1500 (kW /rpm)", "480/1500 (kW /rpm)", "480/1500 (kW /rpm)"]), "480/1500 (kW/rpm)");
  assert.equal(win("engPrime", ["441 /1500 (kW /rpm)", "441 /1500 (KW/rpm)", "441/1500 (KW/rpm)", "441 /1500 (kW/rpm)", "441/1500 (kW/rpm)", "441 /1500 (kW/rpm)"]), "441/1500 (kW/rpm)");
});

test("the vote threshold and the two-numbers rule are unchanged", () => {
  // Hai số khác nhau mỗi số ≥ 2 phiếu → không nhận (như cũ).
  assert.equal(win("engPrime", ["480/1500 (kW/rpm)", "480/1500 (KW/rpm)", "480/1500 (kW/rpm)", "460/1500 (kW/rpm)", "460/1500 (KW/rpm)", "480/1500 (kW/rpm)"]), null);
  // Một số chỉ 2 phiếu mà có giá trị đúng dạng khác → không nhận.
  assert.equal(win("engPrime", ["480/1500 (kW/rpm)", "480/1500 (KW/rpm)", "4800/1500 (kW/rpm)"]), null);
  // ≥ 3 phiếu, số khác chỉ 1 phiếu → nhận (như cũ).
  assert.equal(win("engPrime", ["480/1500 (kW/rpm)", "480/1500 (KW/rpm)", "480/1500 (kW /rpm)", "4800/1500 (kW/rpm)"]), "480/1500 (kW/rpm)");
  // Hàng khác không đổi: phân biệt hoa thường như cũ.
  assert.equal(rows.engine.numVote, undefined);
});

test("--revote fills only cells left empty for lack of votes; filled cells keep their text", () => {
  const sheet = {
    fields: { engPrime: ["430/1500 (kW /rpm)"], engStandby: [null], power: ["100/125", null] },
    bad: { engStandby: 'không đủ phiếu: "473/1500 (kW /rpm)" "473/1500 (KW /rpm)"', "power#2": "không đủ phiếu: x" },
    raw: { engPrime: [["430/1500 (kW /rpm)", "430/1500 (KW /rpm)", "430/1500 (kW /rpm)", "430/1500 (kW /rpm)"]], engStandby: [["473/1500 (kW /rpm)", "473/1500 (KW /rpm)", "473/1500 (KW /rpm)", "473/1500 (kW /rpm)", "473/1500 (kW /rpm)"]], power: [[], ["110/138", "110/138", "110/138"]] },
  };
  assert.deepEqual(revoteSheet(sheet, "keypower"), [{ key: "engStandby", col: 1, value: "473/1500 (kW/rpm)" }]);
  assert.equal(sheet.fields.engPrime[0], "430/1500 (kW /rpm)"); // giữ nguyên chữ
  assert.equal(sheet.fields.power[1], null); // hàng không numVote: không bỏ phiếu lại
  assert.equal(sheet.bad.engStandby, undefined);
  // Ô trống vì lý do khác (tờ ghi NA, mực chạm mép) không bỏ phiếu lại.
  const s2 = { fields: { engPrime: [null] }, bad: { engPrime: "mực chạm mép phải của ô (ô bị cắt)" }, raw: { engPrime: [["480/1500 (kW/rpm)", "480/1500 (kW/rpm)", "480/1500 (kW/rpm)"]] } };
  assert.deepEqual(revoteSheet(s2, "keypower"), []);
});

test("rejudge's re-vote of a gapped read keeps the accepted text of a numVote cell", () => {
  const web = { model: "KP-X", prime: "300/375", standby: "330/413", hz: "50", engine: "E1" };
  const sheet = { fields: { model: ["KP-X"], power: ["300/375", "330/413"], hz: ["50"], engine: ["E1"], engPrime: ["330/1500 (kW /rpm)"] }, bad: {},
    raw: { engPrime: [["330/1500 (kW /rpm)", "330/1500 (kW /rpm)", "330/1500 (kW /rpm)", "3 30/1500 (kW /rpm)"]] } };
  assert.deepEqual(judge(sheet, web, "keypower").keep.engPrime, ["330/1500 (kW /rpm)"]);
});

test("(b) an engine power cell printed NA/1500 or -/1500 is not a printed number", () => {
  const st = (votes) => cellStats({ sheet: { bad: { engStandby: "không đủ phiếu" }, raw: { engStandby: [votes] } }, judge: { keep: {}, drop: {} } }, T).engStandby[0].printed;
  assert.equal(st(["NA/1500 (kW/ rpm)", "NA/1500 (kW/ rpm)", "NA/1500 (kW/rpm)", "NA/1500 (kKW/ rpm)", "NA/1500 (kW/rpm)", "NA/1500 (kW/ rpm)"]), false);
  assert.equal(st(["-/1500(kW/rpm)", "-/1500(kW/ rpm)", "-/1500(kW/rpm)", "-/1500(kW/rpm)", "-/1500(kW/ rpm)", "-/1500(kW/ rpm)"]), false);
  assert.equal(st(["N/A/1500 (kW/rpm)", "N/A/1500 (kW/rpm)", "NA/1500 (kW/rpm)"]), false);
  // Số thật đọc hỏng vẫn là ô có in; dạng NA chỉ áp cho hai hàng công suất động cơ.
  assert.equal(st(["5098/1500 (kW /rpm)", "5089/1500 (kW/rpm)", "509/1500 (kW/rpm]", "508/1500 (kW /rpm)"]), true);
  assert.equal(st(["NA/1500 (kW/rpm)", "480/1500 (kW/rpm)", "480/1500 (kW/rpm)"]), true);
  const other = cellStats({ sheet: { bad: { fuel: "không đủ phiếu" }, raw: { fuel: [["-/1500", "-/1500", "-/1500"]] } }, judge: { keep: {}, drop: {} } }, T).fuel[0].printed;
  assert.equal(other, true);
});

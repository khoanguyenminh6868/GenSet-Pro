// Bỏ cấu hình không đạt (bo-khong-dat, Khoa 13/12/2026: "từ này cấu hình nào không đạt thì không được đưa vào danh sách gợi ý
// nữa"): dropNotMet ở đầu rankConfigsOf, ghi chú + result.dropped, message khi về 0, lời của lệnh check, BĐK "hoặc tương đương".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { rankConfigs, dropNotMet, notMetOf, droppedText, noteDropped, cfgKey, cfgName, NO_CONTROLLER, DROP_NOTE, DROP_MSG, runOutcome, findAfterRank, mergeText, dropKey } from "./config-bot.mjs";
import { filterOf } from "./engine-traits.mjs";

const reqs = [
  { item: "Tỷ số nén", part: "engine", level: "core", requirement: "Tỉ số nén 17:1" },
  { item: "Bồn dầu", part: "genset", level: "option", requirement: "Bồn 8 giờ" },
  { item: "Bảo vệ, dừng máy", part: "controller", level: "core", requirement: "Dừng máy khi", parts: [{ item: "Quá áp" }, { item: "Thấp áp" }] },
];
const cfg = (model, checks, extra = {}) => ({ engine: { model, make: "Cummins" }, alternator: { model: "UCI274" }, controller: { model: "DSE7320" }, suppliers: [{ supplierId: "x", n: 1 }], checks, ...extra });
const met = (item, part = "engine") => ({ item, part, level: "core", status: "met" });
const nm = (item, part = "engine", extra = {}) => ({ item, part, level: "core", status: "not_met", offered: "16:1", requirement: "Tỉ số nén 17:1", ...extra });

test("not_met ở yêu cầu bắt buộc bị bỏ, cấu hình đạt phía sau vào thay", () => {
  const r = { requirements: reqs, configs: [cfg("A1", [nm("Tỷ số nén")]), cfg("B2", [met("Tỷ số nén")]), cfg("C3", [{ ...met("Tỷ số nén"), status: "unclear" }])] };
  rankConfigs(r);
  assert.deepEqual(r.configs.map((c) => c.engine.model), ["B2", "C3"]);
  assert.equal(r.dropped.length, 1);
  assert.equal(r.dropped[0].name, "Cummins A1");
  assert.deepEqual(r.dropped[0].fails, [{ item: "Tỷ số nén", offered: "16:1", hsmt: "Tỉ số nén 17:1" }]);
  const n = r.notes.filter((x) => DROP_NOTE.test(x));
  assert.equal(n.length, 1);
  assert.match(n[0], /^Đã bỏ 1 cấu hình không đạt yêu cầu bắt buộc: Cummins A1 \(Tỷ số nén: chào 16:1 ↔ HSMT Tỉ số nén 17:1\)\.$/);
  assert.equal(r.message, undefined);
});

test("chưa rõ / cần xác nhận / not_met chỉ ở option: giữ", () => {
  const r = { requirements: reqs, configs: [cfg("A1", [{ ...nm("Bồn dầu", "genset"), level: "option" }]), cfg("B2", [{ ...met("Tỷ số nén"), status: "confirm" }]), cfg("C3", [{ ...met("Tỷ số nén"), status: "unclear" }])] };
  rankConfigs(r);
  assert.equal(r.configs.length, 3);
  assert.equal(r.dropped, undefined);
  assert.ok(!(r.notes || []).some((x) => DROP_NOTE.test(x)));
});

test("level lấy từ yêu cầu khi check không ghi; nhóm BĐK đếm từng phần như scoreOf", () => {
  const noLevel = { item: "Bồn dầu", part: "genset", status: "not_met" };
  assert.deepEqual(notMetOf({ checks: [noLevel] }, reqs), []);
  const grp = { item: "Bảo vệ, dừng máy", part: "controller", level: "core", status: "unclear", parts: [{ item: "Quá áp", status: "met" }, { item: "Thấp áp", status: "not_met", offered: "Không có" }] };
  const f = notMetOf({ checks: [grp] }, reqs);
  assert.equal(f.length, 1);
  assert.equal(f[0].item, "Bảo vệ, dừng máy: Thấp áp");
  assert.equal(f[0].offered, "Không có");
  // Nhóm ghi not_met mà không phần nào not_met: theo phần (như scoreOf), không bỏ.
  assert.deepEqual(notMetOf({ checks: [{ ...grp, status: "not_met", parts: [{ item: "Quá áp", status: "unclear" }] }] }, reqs), []);
});

test("không áp miễn trừ: cấu hình giữ từ Tìm NCC, internet, ghép, tổ máy HSMT nêu đích danh cũng bị bỏ", () => {
  const web = cfg("W1", [nm("Tỷ số nén")], { engine: { model: "W1", make: "Perkins", src: { kind: "internet" } } });
  const r = { requirements: reqs, configs: [cfg("K1", [nm("Tỷ số nén")], { keptFind: true }), web, cfg("G1", [nm("Tỷ số nén")], { composed: true }), cfg("N1", [nm("Tỷ số nén")], { named: "model" })] };
  rankConfigs(r);
  assert.equal(r.configs.length, 0);
  assert.equal(r.dropped.length, 4);
  assert.ok(r.dropped.find((d) => d.name === "Perkins W1").web);
  assert.ok(r.dropped.find((d) => d.name === "Cummins G1").composed);
});

test("về 0: message nêu yêu cầu làm trượt; có cấu hình lại thì message của code mất", () => {
  const r = { requirements: reqs, configs: [cfg("A1", [nm("Tỷ số nén")]), cfg("B2", [nm("Tỷ số nén"), nm("Đồng bộ thương hiệu", "genset", { offered: "3 hãng", requirement: "2/3 bộ phận cùng hãng" })])] };
  rankConfigs(r);
  assert.equal(r.configs.length, 0);
  assert.match(r.message, DROP_MSG);
  assert.match(r.message, /đã bỏ 2 cấu hình không đạt; yêu cầu làm trượt: Tỷ số nén \(2\/2 cấu hình\), Đồng bộ thương hiệu \(1\/2 cấu hình\)\.$/);
  // Tìm NCC thêm cấu hình đạt: chấm lại, danh sách đã bỏ còn nguyên, message của code mất.
  r.configs.push(cfg("C3", [met("Tỷ số nén")]));
  rankConfigs(r);
  assert.deepEqual(r.configs.map((c) => c.engine.model), ["C3"]);
  assert.equal(r.dropped.length, 2);
  assert.equal(r.message, undefined);
  assert.equal(r.notes.filter((x) => DROP_NOTE.test(x)).length, 1);
  assert.match(r.notes.find((x) => DROP_NOTE.test(x)), /^Đã bỏ 2 cấu hình/);
});

test("message của agent / lượt bỏ qua không bị ghi đè; message chung của check thì thay", () => {
  const own = { requirements: reqs, configs: [cfg("A1", [nm("Tỷ số nén")])], message: "Không gợi ý cấu hình: gói không mua máy phát." };
  rankConfigs(own);
  assert.equal(own.message, "Không gợi ý cấu hình: gói không mua máy phát.");
  const gen = { requirements: reqs, configs: [cfg("A1", [nm("Tỷ số nén")])], message: "Không có động cơ và đầu phát nào trong hệ thống hay trên internet đáp ứng đủ yêu cầu của HSMT." };
  rankConfigs(gen);
  assert.match(gen.message, DROP_MSG);
});

test("chấm lại lũy đẳng: không ghi chú, không dòng bỏ lặp", () => {
  const r = { requirements: reqs, configs: [cfg("A1", [nm("Tỷ số nén")]), cfg("B2", [met("Tỷ số nén")])] };
  rankConfigs(r); rankConfigs(r); rankConfigs(r);
  assert.equal(r.dropped.length, 1);
  assert.equal(r.notes.filter((x) => DROP_NOTE.test(x)).length, 1);
});

test("hai bản BĐK của cùng động cơ + đầu phát là hai dòng bỏ riêng", () => {
  const a = cfg("A1", [nm("Tỷ số nén")]), b = cfg("A1", [nm("Tỷ số nén")], { controller: { model: "HGM9510" } });
  const r = { requirements: reqs, configs: [a, b] };
  dropNotMet(r);
  assert.equal(r.dropped.length, 2);
});

test("NO_CONTROLLER (HSMT đòi BĐK, cấu hình không có) là không đạt nên bị bỏ", () => {
  const r = { requirements: reqs, configs: [cfg("A1", [met("Tỷ số nén")], { controller: null }), cfg("B2", [met("Tỷ số nén")])] };
  rankConfigs(r);
  assert.deepEqual(r.configs.map((c) => c.engine.model), ["B2"]);
  assert.equal(r.dropped[0].fails[0].item, NO_CONTROLLER);
});

test("lệnh check: lời cho agent khi còn / hết cấu hình đạt", () => {
  const r = { requirements: reqs, configs: [cfg("A1", [nm("Tỷ số nén")])] };
  rankConfigs(r);
  const t = droppedText(r);
  assert.match(t, /^ĐÃ BỎ 1 CẤU HÌNH KHÔNG ĐẠT/);
  assert.match(t, /KHÔNG CÒN CẤU HÌNH NÀO ĐẠT: thử trước các ứng viên khác trong catalog\.md/);
  assert.match(t, /bước 4: WebSearch MỘT cấu hình thoả tỉ số nén/);
  r.configs = [cfg("B2", [met("Tỷ số nén")])];
  rankConfigs(r);
  assert.match(droppedText(r), /Còn 1 cấu hình đạt/);
  assert.equal(droppedText({ configs: [] }), "");
});

test("soát #1634 E1: cấu hình internet cũng bị bỏ → lệnh check bảo DỪNG, không bảo bước 4 lần nữa", () => {
  const web = cfg("W1", [nm("Tỷ số nén")], { engine: { model: "W1", make: "Perkins", src: { kind: "internet" } } });
  const r = { requirements: reqs, configs: [cfg("A1", [nm("Tỷ số nén")]), web] };
  rankConfigs(r);
  const t = droppedText(r);
  assert.match(t, /KỂ CẢ CẤU HÌNH ĐÃ TÌM TRÊN INTERNET: DỪNG, không tìm thêm trên mạng/);
  assert.doesNotMatch(t, /làm bước 4/);
  assert.match(r.message, DROP_MSG);
});

test("noteDropped không ghi lý do 'trùng / vượt trần' cho cấu hình bỏ vì không đạt", () => {
  const a = cfg("A1", [nm("Tỷ số nén")]), b = cfg("B2", [met("Tỷ số nén")]);
  const given = [a, b].map((c, i) => ({ rank: i + 1, key: cfgKey(c), name: cfgName(c) }));
  const r = { requirements: reqs, configs: [a, b] };
  rankConfigs(r);
  noteDropped(given, r, []);
  assert.ok(!r.notes.some((n) => /^Code đã bỏ cấu hình Cummins A1/.test(n)));
});

test("soát #1634 M4: lượt dừng giữa chừng đăng lại kết quả cũ cũng bỏ cấu hình không đạt", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bkd-m4-"));
  try {
    const prev = { requirements: reqs, configs: [cfg("A1", [nm("Tỷ số nén")]), cfg("B2", [met("Tỷ số nén")])], notes: [] };
    const o = runOutcome(dir, { stdout: "", error: { message: "quá 40 phút" } }, prev, new Date("2026-12-13T10:00:00Z"));
    assert.deepEqual(o.kept.configs.map((c) => c.engine.model), ["B2"]);
    assert.equal(o.kept.dropped.length, 1);
    assert.ok(o.kept.notes.some((n) => DROP_NOTE.test(n)));
    assert.match(o.kept.notes.at(-1), /bị dừng giữa chừng/);
    assert.equal(prev.configs.length, 2, "không sửa kết quả cũ truyền vào");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("soát #1634 L2: Tìm NCC không báo 'thêm / bổ sung' cho cấu hình bị bỏ ngay sau rankConfigs; hạng theo danh sách mới", () => {
  const a = cfg("A1", [met("Tỷ số nén")], { rank: 1 }), b = cfg("B2", [nm("Tỷ số nén")], { rank: 2 }), c = cfg("C3", [met("Tỷ số nén")], { rank: 3 });
  const r = { requirements: reqs, configs: [a, b, c] };
  const out = { joined: [{ rank: 2, supplierId: "ncc-b" }, { rank: 3, supplierId: "ncc-c" }], created: [{ rank: 2, engine: "B2", supplierId: "ncc-b" }] };
  const keyOf = new Map(r.configs.map((x) => [x.rank, dropKey(x)]));
  rankConfigs(r);
  findAfterRank(r, out, keyOf);
  assert.deepEqual(out.joined, [{ rank: 2, supplierId: "ncc-c" }]);
  assert.deepEqual(out.created, []);
  assert.equal(out.gone, 2);
  const t = mergeText(out);
  assert.match(t, /^2 cấu hình vừa thêm \/ bổ sung bị bỏ vì không đạt yêu cầu bắt buộc/);
  assert.match(t, /bổ sung ncc-c vào cấu hình #2/);
  assert.doesNotMatch(t, /thêm \d+ cấu hình mới/);
  assert.match(mergeText({ joined: [], created: [], gone: 1 }), /^1 cấu hình vừa thêm/);
  assert.match(mergeText({ joined: [], created: [] }), /^không có dòng bảng nào/);
});

test("soát #1634 M2: input.md và config-prompt.md không còn câu 'không đạt vẫn hiện, xếp sau'", () => {
  const bot = fs.readFileSync(new URL("./config-bot.mjs", import.meta.url), "utf8"), pr = fs.readFileSync(new URL("./config-prompt.md", import.meta.url), "utf8");
  assert.doesNotMatch(bot, /\(vẫn hiện, xếp sau\)/);
  assert.match(bot, /KHÔNG ĐẠT ở bộ điều khiển nên cấu hình bị BỎ khỏi danh sách/);
  assert.doesNotMatch(pr, /shown, ranked after|best first: fewest `not_met` on the engine/);
});

test("BĐK HSMT nêu đích danh: 'hoặc tương đương' được ghi lên term", () => {
  const strict = filterOf("Bộ điều khiển: PowerCommand PCC 3.3, hiển thị LCD");
  const eq = filterOf("Bộ điều khiển: PowerCommand hoặc tương đương, hiển thị LCD");
  const pc = (f) => f.controllers.find((c) => /PowerCommand/i.test(c.term));
  if (!pc(strict) || !pc(eq)) return; // engine-traits.json không có PowerCommand: không kiểm
  assert.equal(pc(strict).equivalent, undefined);
  assert.equal(pc(eq).equivalent, true);
});

// Nguồn chữ của mục "Yêu cầu kỹ thuật hay gặp" làm trong Sync hằng ngày (điều phối 12/12/2026, Khoa chốt: KHÔNG lịch tháng, KHÔNG AI):
// hàm thuần ở sync-pure.js. Dữ liệu GIẢ (cấu trúc bidhist thật: config.text, lots[].goods[].reqOrigin, url; notice/<TBMT>.chapters).
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");

const H = (key, o = {}) => ({ notifyNo: key, bidName: "Mua sắm máy phát điện 100 kVA", url: "https://muasamcong.mof.gov.vn/x", lots: [], ...o });

test("không còn lịch tháng / phần đếm cần Claude (monthlyDue, reqAiPending)", () => {
  assert.equal(P.monthlyDue, undefined);
  assert.equal(P.reqAiPending, undefined);
});

test("gói cũ thiếu chữ yêu cầu: không config.text, không xuất xứ yêu cầu, không Phân tích, không reqtext; không đọc lại; không gói đã đánh dấu không đọc được", () => {
  const bh = [
    H("A1", { config: { text: "Xuất xứ: G7" } }),
    H("A2", { lots: [{ goods: [{ name: "Máy phát điện", reqOrigin: "Châu Âu" }] }] }),
    H("A3"), // có Phân tích
    H("A4"), // thiếu
    H("A5", { config: { text: "", src: "không có tệp HSMT" } }), // thiếu nhưng đã đọc (cache)
    H("A6", { bidName: "Mua sắm điều hoà" }), // không phải máy phát
    H("A7", { url: "" }), // không có trang kết quả
    H("A8", { config: { text: "", unreadable: true } }), // đã đánh dấu tệp không đọc được
    H("A9"), // có reqtext
    null,
  ];
  const ana = new Set(["A3"]), cache = { A5: { kvas: [], text: "" } }, reqIds = new Set(["A9"]);
  assert.deepEqual(P.reqFillTargets(bh, ana, cache, { reqIds }).map((d) => d.notifyNo), ["A4"]);
  // Chạy dở: A4 đọc xong (vào cache) → lượt sau không còn gì (tự dừng).
  assert.deepEqual(P.reqFillTargets(bh, ana, { ...cache, A4: { kvas: [] } }, { reqIds }), []);
  assert.deepEqual(P.reqFillTargets([], ana, {}), []);
  assert.equal(P.reqTextMissing(H("x", { config: { text: "  " } }), new Set()), true);
  assert.equal(P.reqTextMissing(H("x"), new Set(), new Set(["x"])), false);
});

test("gói cũ: tối đa 10 gói mỗi Sync, gói mới nhất trước; hết thì rỗng", () => {
  const bh = Array.from({ length: 25 }, (_, i) => H("IB26" + String(100 + i).padStart(8, "0")));
  const first = P.reqFillTargets(bh, new Set(), {});
  assert.equal(first.length, 10);
  assert.equal(P.REQ_BACKFILL_MAX, 10);
  assert.equal(first[0].notifyNo, "IB2600000124"); // mới nhất trước
  const cache = Object.fromEntries(first.map((d) => [d.notifyNo, { kvas: [] }]));
  assert.equal(P.reqFillTargets(bh, new Set(), cache).length, 10);
  const all = Object.fromEntries(bh.map((d) => [d.notifyNo, { kvas: [] }]));
  assert.deepEqual(P.reqFillTargets(bh, new Set(), all), []);
  assert.equal(P.REQ_UNREADABLE_TRIES, 2);
});

test("gói mới: Chương V trong thông báo mời thầu đã đọc → reqtext gọn; không có chương V thì không; không mở thêm trang", () => {
  const lines = ["Công suất: 500 kVA, 3 pha", "Động cơ: Cummins hoặc tương đương, xuất xứ G7", "Đầu phát: Stamford, xuất xứ Châu Âu", "Điều khoản thanh toán chuyển khoản 30 ngày", "Số lượng: 02 tổ"];
  const body = Array.from({ length: 400 }, (_, i) => `Dòng giả số ${i}: không liên quan đến yêu cầu`).concat(lines).join("\n");
  const notice = { notifyNo: "IB2600000001", chapters: [{ name: "Chương III. Tiêu chuẩn đánh giá", text: "x".repeat(900) }, { name: "Chương V. Yêu cầu về kỹ thuật", text: body }] };
  const rq = P.noticeReqText(notice);
  assert.ok(rq && rq.text.includes("G7") && rq.text.includes("Châu Âu"));
  assert.ok(!rq.text.includes("Điều khoản thanh toán"), "chỉ dòng yêu cầu kỹ thuật, như config.text");
  assert.ok(rq.text.length < body.length / 4 && rq.text.length <= 6000, "gọn hơn nhiều so với chương gốc");
  assert.match(rq.src, /Chương V/);
  assert.equal(P.noticeReqText({ chapters: [{ name: "Chương III", text: body }] }), null);
  assert.equal(P.noticeReqText({ chapters: [{ name: "Chương VII. Mẫu hợp đồng", text: body }] }), null, "VII không phải V");
  assert.equal(P.noticeReqText({ chapters: [{ name: "Chương V", text: "ngắn" }] }), null);
  assert.equal(P.noticeReqText({ chapters: [] }), null);
  assert.equal(P.noticeReqText(null), null);
  // Đo (dữ liệu giả): chương V hơn 20 KB chữ → doc reqtext cỡ vài trăm byte.
  const bytes = JSON.stringify({ notifyNo: "IB2600000001", ...rq }).length;
  assert.ok(bytes < 1500, `doc reqtext ${bytes} byte`);
});

test("bidhist từ trang kết quả Sync: cùng dạng historyRound; không ghi đè bản đầy đủ hơn bằng bản thiếu", () => {
  const lot = (n) => ({ lotNo: "", bidders: Array.from({ length: n }, (_, i) => ({ name: "Nhà thầu giả " + i, taxCode: "01000000" + i })) });
  const feedT = { notifyNo: "IB2600000002", bidName: "Mua máy phát điện", investorName: "Bệnh viện giả", investorCode: "vn0100000001", location: "Hà Nội", publicDate: "2026-12-01T01:00:00Z", estimatedPrice: 1e9 };
  const h = P.histFromFeed(feedT);
  assert.equal(h.investorCode, "0100000001"); // bỏ tiền tố vn như histTender
  assert.equal(h.notifyNo, "IB2600000002");
  const fresh = { ...h, final: false, source: "kqmt", lots: [lot(2)], url: "u", at: "t2" };
  assert.equal(P.histKeepFuller(null, fresh), fresh); // chưa có: ghi
  assert.equal(P.histKeepFuller(null, { ...fresh, lots: [] }), null); // trang không có nhà thầu: không ghi
  // Bản cũ đã có kết quả cuối, bản mới chỉ biên bản mở thầu: giữ cũ.
  assert.equal(P.histKeepFuller({ ...fresh, final: true, lots: [lot(3)] }, fresh), null);
  // Cùng mức nhưng ít nhà thầu hơn: giữ cũ. Có kết quả cuối: thay, giữ config cũ và trường bản cũ có mà bản mới không có.
  assert.equal(P.histKeepFuller({ ...fresh, lots: [lot(3)] }, fresh), null);
  const old = { ...fresh, lots: [lot(1)], config: { text: "G7", kvas: [] }, winnerTax: ["x"] };
  const up = P.histKeepFuller(old, { ...fresh, final: true, lots: [lot(2)] });
  assert.equal(up.final, true);
  assert.deepEqual(up.config, old.config);
  assert.deepEqual(up.winnerTax, ["x"]);
});

// Điều phối 12/12/2026: historyRound (history chạy tay) từng ghi đè CẢ doc bidhist và chỉ lấy lại config từ tệp máy .genbid-histcfg.json.
test("history: bản cũ trên web có config mà máy không có tệp histcfg → config giữ nguyên (và mọi trường chỉ có ở bản cũ)", () => {
  const lot = { lotNo: "", bidders: [{ name: "Nhà thầu giả", taxCode: "0100000001" }] };
  const old = { notifyNo: "IB2600000003", bidName: "Mua máy phát điện", final: false, lots: [lot], url: "u", at: "t1", config: { kvas: [{ v: 500, u: "kVA" }], text: "Xuất xứ G7 (BỊA)", src: "Chương V" }, audit: ["x"] };
  const fresh = { notifyNo: "IB2600000003", bidName: "Mua máy phát điện", final: true, lots: [lot], url: "u", at: "t2" };
  const out = P.histRoundDoc(old, fresh, /* máy không có tệp histcfg: */ undefined, { allowEmpty: true });
  assert.deepEqual(out.config, old.config, "config.text của web không được mất");
  assert.equal(out.final, true);
  assert.deepEqual(out.audit, ["x"]);
  // Máy có histcfg mà web chưa có config: bù từ tệp máy. Web đã có config: web thắng (không ghi đè bằng tệp máy cũ hơn).
  assert.deepEqual(P.histRoundDoc({ ...old, config: undefined }, fresh, { kvas: [], text: "tệp máy" }).config.text, "tệp máy");
  assert.equal(P.histRoundDoc(old, fresh, { kvas: [], text: "tệp máy cũ" }).config.text, "Xuất xứ G7 (BỊA)");
  // Chưa có bản cũ: ghi như trước (kể cả lô rỗng của history chạy tay).
  assert.equal(P.histRoundDoc(undefined, { ...fresh, lots: [] }, null, { allowEmpty: true }).final, true);
  // Bản cũ đã có kết quả cuối, bản mới chưa: giữ cũ (không ghi).
  assert.equal(P.histRoundDoc({ ...old, final: true }, { ...fresh, final: false }), null);
});

test("history: thiếu .genbid-history.json thì dựng danh sách đã đọc từ bidhist trên web (không đọc lại ~1.600 gói)", () => {
  const docs = [
    { id: "A", data: { notifyNo: "A", url: "u", stepCode: "notify-contractor-step-4-kqlcnt", final: true, at: "2026-11-01T00:00:00Z" } },
    { id: "B", data: { notifyNo: "B", url: "u", stepCode: "notify-contractor-step-3-bomt", final: false, at: "2026-11-02T00:00:00Z" } },
    { id: "C", data: { notifyNo: "C", stepCode: "x" } }, // không có trang kết quả: không tính là đã đọc
    null,
  ];
  assert.deepEqual(P.histReadFromDocs(docs), {
    A: { step: "notify-contractor-step-4-kqlcnt", final: true, at: "2026-11-01T00:00:00Z" },
    B: { step: "notify-contractor-step-3-bomt", final: false, at: "2026-11-02T00:00:00Z" },
  });
  assert.deepEqual(P.histReadFromDocs([]), {});
  assert.deepEqual(P.histReadFromDocs(null), {});
});

// Soát 12/12/2026 (#1497 B1): lỗi NÉM khi đọc Chương V gói cũ cũng đếm; lỗi chung cả lượt không tính cho từng gói.
test("đếm lỗi đọc Chương V gói cũ: null và lỗi ném đều đếm; 2 lần thì ghi dấu; lỗi chung cả lượt không tính; đọc được thì xoá", () => {
  const T = (f, o) => P.reqFailTally(f, o);
  // Gói A ném lỗi lần 1 (có gói B đọc được: không phải lỗi chung) → 1; lần 2 → đủ 2: ghi dấu.
  let t = T({}, [{ key: "A", kind: "thrown" }, { key: "B", kind: "ok" }]);
  assert.deepEqual(t.fails, { A: 1 }); assert.deepEqual(t.mark, []);
  t = T(t.fails, [{ key: "A", kind: "thrown" }, { key: "C", kind: "null" }]);
  assert.deepEqual(t.mark, ["A"]); assert.equal(t.fails.C, 1);
  // Tệp không tải được (null) đếm như trước: 2 lần.
  t = T({ C: 1 }, [{ key: "C", kind: "null" }]);
  assert.deepEqual(t.mark, ["C"]);
  // Mọi gói của lượt đều ném lỗi (mất mạng): không tính cho gói nào.
  t = T({ A: 1 }, [{ key: "A", kind: "thrown" }, { key: "B", kind: "thrown" }, { key: "C", kind: "thrown" }]);
  assert.deepEqual(t, { fails: { A: 1 }, mark: [] });
  // Đọc được thì bỏ bộ đếm của gói đó.
  assert.deepEqual(T({ A: 1, X: 1 }, [{ key: "A", kind: "ok" }]).fails, { X: 1 });
  assert.deepEqual(T({}, []), { fails: {}, mark: [] });
  // Đủ 2 lần ném lỗi liên tiếp ở hai lượt KHÔNG chung cả lượt → gói đó rơi khỏi danh sách bù (reqFillTargets bỏ gói có config.unreadable).
  const d = H("U1", { config: { text: "", unreadable: true } });
  assert.deepEqual(P.reqFillTargets([d], new Set(), {}), []);
});

test("histKeepFuller: config rỗng của bản mới không đè config có chữ của bản cũ; --full (force) ghi đè bản 'đầy đủ hơn' nhưng giữ config và trường cũ", () => {
  const lot = (n) => ({ lotNo: "", bidders: Array.from({ length: n }, (_, i) => ({ name: "NT giả " + i })) });
  const old = { notifyNo: "K", final: true, lots: [lot(3)], url: "u", config: { text: "Xuất xứ G7 (BỊA)", kvas: [], src: "Chương V" }, winnerTax: ["x"] };
  // Config rỗng / thiếu chữ của bản mới.
  for (const cfg of [{ text: "", kvas: [] }, { text: "   ", src: "không đọc được", unreadable: true }, null, undefined]) {
    const up = P.histKeepFuller(old, { notifyNo: "K", final: true, lots: [lot(4)], url: "u", ...(cfg !== undefined ? { config: cfg } : {}) });
    assert.equal(up.config.text, "Xuất xứ G7 (BỊA)", JSON.stringify(cfg));
    assert.deepEqual(up.winnerTax, ["x"]);
  }
  // Config có chữ của bản mới thay config cũ.
  assert.equal(P.histKeepFuller(old, { notifyNo: "K", final: true, lots: [lot(4)], config: { text: "mới", kvas: [] } }).config.text, "mới");
  // Không force: bản ít nhà thầu hơn bị bỏ; force: ghi đè nhưng giữ config + trường cũ.
  const thin = { notifyNo: "K", final: true, lots: [lot(1)], url: "u2" };
  assert.equal(P.histKeepFuller(old, thin), null);
  const forced = P.histKeepFuller(old, thin, { force: true });
  assert.equal(forced.lots[0].bidders.length, 1); assert.equal(forced.url, "u2");
  assert.equal(forced.config.text, "Xuất xứ G7 (BỊA)"); assert.deepEqual(forced.winnerTax, ["x"]);
  // force cũng cho bản chưa có kết quả cuối đè bản đã final (đọc lại để sửa bộ đọc).
  assert.equal(P.histKeepFuller(old, { ...thin, final: false }, { force: true }).final, false);
  // histRoundDoc truyền force.
  assert.ok(P.histRoundDoc(old, thin, null, { force: true }));
  assert.equal(P.histRoundDoc(old, thin, null, {}), null);
});

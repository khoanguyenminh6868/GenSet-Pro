// Hai lỗi phiên chạy bù báo (12/12/2026): (1) chữ HSMT sẵn có trên web (IB2300279095, ~128.000 ký tự) bị bỏ khi không thấy công suất,
// chữ yêu cầu ghi ra trống; (2) tên nguồn nêu tệp đã bỏ qua. Hàm thuần ở sync-pure.js + "dây" trong genbid-sync.js (kiểm bằng chữ hàm).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");
const SRC = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8");
const body = (name) => { const m = SRC.match(new RegExp(`^(?:async )?function ${name}\\(`, "m")); assert.ok(m); return SRC.slice(m.index, SRC.indexOf("\n}\n", m.index) + 3); };

// Chữ HSMT dài, có yêu cầu kỹ thuật nhưng KHÔNG có công suất kVA / kW.
const LONG = Array.from({ length: 300 }, (_, i) => `Dòng ${i}: Xuất xứ: G7; hãng sản xuất động cơ: Cummins; bộ điều khiển: Deepsea; số lượng ${i % 3 + 1} bộ.`).join("\n");

test("histPickConfig: thấy công suất trước; không thì nguồn CÓ CHỮ đầu tiên; chữ sẵn có trên web không bị bỏ; toàn rỗng thì null", () => {
  const known = P.histConfigOf(LONG, "HSMT trên web (không thấy công suất)");
  assert.equal(known.kvas.length, 0); assert.ok(known.text.length > 200, "chữ giữ lại được (cắt gọn, không rỗng)");
  const empty = { kvas: [], text: "", src: "không có tệp HSMT", at: "t" };
  // Tệp không cho gì: dùng chữ sẵn có, KHÔNG phải config trống.
  assert.equal(P.histPickConfig([empty, known, null]), known);
  // Có nguồn thấy công suất: nó thắng.
  const power = P.histConfigOf("Máy phát điện 500 kVA, xuất xứ G7", "tệp HSMT: a.pdf");
  assert.ok(power.kvas.length);
  assert.equal(P.histPickConfig([power, known]), power);
  assert.equal(P.histPickConfig([known, power]), power);
  // Cùng không thấy công suất: lấy bản NHIỀU CHỮ NHẤT, tệp ngắn không đè chữ web dài (soát lần 4 N1).
  const fileText = P.histConfigOf("Xuất xứ: Mỹ; hãng sản xuất: Cummins", "tệp HSMT: b.pdf");
  assert.ok(fileText.text.length > 0 && fileText.text.length < known.text.length);
  assert.equal(P.histPickConfig([fileText, known]), known);
  assert.equal(P.histPickConfig([known, fileText]), known);
  assert.equal(P.histPickConfig([fileText, null]), fileText);
  // Bằng chữ: nguồn đứng trước.
  const twin = { ...known, src: "khác" };
  assert.equal(P.histPickConfig([twin, known]), twin);
  // Thấy công suất thắng dù ngắn hơn.
  assert.equal(P.histPickConfig([known, P.histConfigOf("Máy 100 kVA", "t")]).kvas.length > 0, true);
  assert.equal(P.histPickConfig([empty, null]), null);
  assert.equal(P.histPickConfig(null), null);
});

test("histConfigKeep: config mới rỗng chữ không đè config đang có chữ", () => {
  const old = { text: "Xuất xứ G7", kvas: [] }, empty = { text: "  ", kvas: [], src: "không có tệp HSMT" };
  assert.equal(P.histConfigKeep(old, empty), old);
  assert.equal(P.histConfigKeep(null, empty), empty);
  // Bản mới có chữ, dài ngang: đè. Ngắn hơn QUÁ NỬA: giữ cũ (soát lần 4 N1).
  const neu = { text: "Xuất xứ G7, mới", kvas: [] };
  assert.equal(P.histConfigKeep(old, neu), neu);
  const long = { text: "x".repeat(5941), kvas: [] }, short = { text: "Số lượng: 01 bộ", kvas: [] };
  assert.equal(P.histConfigKeep(long, short), long);
  const half = { text: "y".repeat(2970), kvas: [] }, lessHalf = { text: "y".repeat(2971), kvas: [] };
  assert.equal(P.histConfigKeep(long, half), long, "2970×2 < 5941: giữ cũ");
  assert.equal(P.histConfigKeep(long, lessHalf), lessHalf, "2971×2 ≥ 5941: đè");
  // Công suất: cũ thấy mà mới không → giữ cũ; mới thấy mà cũ không → mới thắng dù ngắn.
  const pw = { text: "Máy 500 kVA " + "z".repeat(100), kvas: [{ v: 500, u: "kVA" }] }, noPw = { text: "z".repeat(1000), kvas: [] };
  assert.equal(P.histConfigKeep(pw, noPw), pw);
  assert.equal(P.histConfigKeep(noPw, pw), pw);
  // force (--key): bản mới có chữ đè kể cả ngắn / mất công suất; bản rỗng chữ vẫn không đè.
  assert.equal(P.histConfigKeep(long, short, { force: true }), short);
  assert.equal(P.histConfigKeep(pw, noPw, { force: true }), noPw);
  assert.equal(P.histConfigKeep(long, { text: "", kvas: [] }, { force: true }), long);
  assert.equal(P.histConfigKeep(null, short), short); assert.equal(P.histConfigKeep({ text: "" }, short), short);
});

test("histFileSrc: nguồn chỉ nêu tệp đã cho chữ; tệp bỏ qua / không đọc được không được nêu", () => {
  const long = "x".repeat(500);
  assert.equal(P.histFileSrc(["EHSMT-chung.pdf", "Chuong-V.pdf"], ["", long]), "tệp HSMT: Chuong-V.pdf");
  assert.equal(P.histFileSrc(["a.pdf", "b.docx"], [long, long]), "tệp HSMT: a.pdf, b.docx");
  // Ít chữ: ghi chú như cũ. Không tệp nào có chữ: không nêu tệp nào như "nguồn".
  assert.equal(P.histFileSrc(["a.pdf"], ["ngắn"]), "tệp HSMT: a.pdf (bản scan, không đọc được chữ)");
  assert.equal(P.histFileSrc(["a.pdf", "b.pdf"], ["", " "]), "tệp HSMT: a.pdf, b.pdf (không đọc được chữ)");
  assert.equal(P.histFileSrc(["a.pdf"], undefined), "tệp HSMT: a.pdf (không đọc được chữ)");
});

test("dây histReadConfig: chữ sẵn có / webform giữ làm phương án dự phòng ở mọi lối ra; nguồn tính từ chữ từng tệp", () => {
  const b = body("histReadConfig");
  assert.match(b, /const kc = known\.trim\(\) \? histConfigOf\(known, /);
  assert.match(b, /const fb = \(cfg\) => histPickConfig\(\[cfg, kc, wc\]\) \|\| cfg;/);
  assert.match(b, /if \(!pick\.length\) return fb\(\{ kvas: \[\], text: "", /);
  assert.match(b, /if \(!got\.length\) return histPickConfig\(\[kc, wc\]\);/);
  assert.match(b, /return fb\(histConfigOf\(texts\.join\("\\n"\), histFileSrc\(got, texts\)\)\);/);
  assert.ok(!/tệp HSMT: \$\{got\.join/.test(b), "không còn ghi tên mọi tệp đã tải");
  assert.match(b, /texts = r\.texts;/);
  assert.match(b, /else texts = got\.map\(/);
  assert.match(body("historyConfigRound"), /config: histConfigKeep\(cur\.config, cfg, \{ force: !!key \}\)/);
});

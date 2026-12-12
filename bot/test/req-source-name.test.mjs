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
  // Nguồn có chữ đầu tiên (tệp có chữ, không công suất) thắng chữ web cũng không công suất.
  const fileText = P.histConfigOf("Xuất xứ: Mỹ; hãng sản xuất: Cummins", "tệp HSMT: b.pdf");
  assert.equal(P.histPickConfig([fileText, known]), fileText);
  assert.equal(P.histPickConfig([empty, null]), null);
  assert.equal(P.histPickConfig(null), null);
});

test("histConfigKeep: config mới rỗng chữ không đè config đang có chữ", () => {
  const old = { text: "Xuất xứ G7", kvas: [] }, empty = { text: "  ", kvas: [], src: "không có tệp HSMT" };
  assert.equal(P.histConfigKeep(old, empty), old);
  assert.equal(P.histConfigKeep(null, empty), empty);
  const neu = { text: "mới", kvas: [] };
  assert.equal(P.histConfigKeep(old, neu), neu);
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
  assert.match(body("historyConfigRound"), /config: histConfigKeep\(cur\.config, cfg\)/);
});

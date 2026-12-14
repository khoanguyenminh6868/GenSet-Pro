// goi-y-8-cau-hinh PR 4: chip loại cấu hình trên web (`cfgKind` của web/index.html, bản sao vì web không import config-bot) phải khớp
// `wholeSupplier` của config-bot.mjs: "NCC chào trọn bộ" ⇔ wholeSupplier đúng; S6 (soát #1372): cấu hình internet không là trọn bộ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { wholeSupplier, cfgKindOf } from "./config-bot.mjs";

const HTML = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "web", "index.html"), "utf8");
// Nguyên văn khai báo trong index.html: hàm tới dòng "}", const một dòng.
function decl(head) {
  const lines = HTML.split("\n"), i = lines.findIndex((l) => l.startsWith(head));
  assert.ok(i >= 0, `không thấy "${head}" trong index.html`);
  if (!head.startsWith("function")) return lines[i];
  return lines.slice(i, lines.findIndex((l, k) => k > i && l === "}") + 1).join("\n");
}
const ctx = {};
vm.runInNewContext(`${["const CFG_PARTS3", "function cfgKind"].map(decl).join("\n")}\nthis.cfgKind = cfgKind;`, ctx);

const SRC = { catalog: { kind: "catalog", supplierId: "a" }, controller: { kind: "controller", supplierId: "a" }, maker: { kind: "maker", supplierId: "dse", n: 1 },
  internet: { kind: "internet", url: "https://x.example/a", file: "web/1.txt" }, none: undefined };
// Mọi tổ hợp: mỗi bộ phận vắng / không model / có model với từng loại nguồn (± fromMaker), tổ máy có / không / internet, composed có / không.
function* cases() {
  const opts = [null, { model: "" }, ...Object.values(SRC).flatMap((src) => [{ model: "M", src }, { model: "M", src, fromMaker: true }]), { model: "M", src: SRC.catalog, altFill: { kind: "catalog" } }, { model: "M", src: SRC.maker, altFill: { kind: "maker" } },
    // ten-bdk-dung-may: bộ điều khiển lấy từ câu NCC không cho máy này (`used`).
    { model: "M", src: SRC.controller, used: { by: "a", kind: "general" } }];
  const gs = [null, { model: "G", src: SRC.catalog }, { model: "G", src: SRC.internet }];
  for (const engine of opts.filter((o) => !o?.fromMaker)) for (const alternator of opts) for (const controller of opts) for (const genset of gs) for (const composed of [false, true]) {
    const c = {};
    if (engine) c.engine = engine; if (alternator) c.alternator = alternator; if (controller) c.controller = controller; if (genset) c.genset = genset; if (composed) c.composed = true;
    yield c;
  }
}

test("cfgKind (web) 'whole' ⇔ wholeSupplier (config-bot) trên mọi tổ hợp bộ phận / nguồn", () => {
  let n = 0, whole = 0;
  for (const c of cases()) {
    n++;
    const w = wholeSupplier(c);
    if (w) whole++;
    assert.equal(ctx.cfgKind(c) === "whole", w, JSON.stringify(c));
  }
  assert.ok(n > 1000 && whole > 0, `${n} ca, ${whole} trọn bộ`);
});

// ghep-dau-phat-bo-trong (điều phối 14/12/2026): web và wholeNotes (cfgKindOf) cùng MỘT loại trên mọi tổ hợp, kẻo ghi chú "Danh sách N cấu
// hình: … ghép … thiếu" đếm khác chip (IB2600626251: ghi chú 5 ghép / 3 thiếu, chip 7 "Cấu hình ghép").
test("cfgKind (web) = cfgKindOf (config-bot) trên mọi tổ hợp bộ phận / nguồn", () => {
  const seen = new Set();
  for (const c of cases()) { const k = cfgKindOf(c); seen.add(k); assert.equal(ctx.cfgKind(c), k, JSON.stringify(c)); }
  assert.deepEqual([...seen].sort(), ["composed", "internet", "lack", "whole"]);
});

test("cfgKind: thiếu bộ phận → thiếu (không 'Cấu hình ghép'); đủ: ghép trước internet trước trọn bộ", () => {
  const p = (model, src = SRC.catalog) => ({ model, src });
  assert.equal(ctx.cfgKind({ engine: p("E"), alternator: p("A"), controller: p("C") }), "whole");
  // Cấu hình ghép code dựng mà chưa có BĐK, cấu hình NCC có BĐK theo tài liệu hãng mà chưa có đầu phát (IB2600626251 #7): thiếu.
  assert.equal(ctx.cfgKind({ composed: true, engine: p("E"), alternator: p("A") }), "lack");
  assert.equal(ctx.cfgKind({ engine: p("E"), controller: { ...p("C", SRC.maker), fromMaker: true } }), "lack");
  // BĐK NCC có dùng, chưa rõ cho máy này (`used`), không đầu phát (IB2600626251 #6): thiếu.
  assert.equal(ctx.cfgKind({ engine: p("E"), controller: { ...p("C", SRC.controller), used: { by: "a", kind: "other" } } }), "lack");
  assert.equal(ctx.cfgKind({ composed: true, engine: p("E"), alternator: p("A"), controller: p("C") }), "composed");
  assert.equal(ctx.cfgKind({ engine: p("E"), alternator: { ...p("A"), altFill: { kind: "catalog" } }, controller: p("C") }), "composed");
  assert.equal(ctx.cfgKind({ engine: p("E", SRC.internet), alternator: { ...p("A", SRC.maker), fromMaker: true }, controller: p("C") }), "composed");
  assert.equal(ctx.cfgKind({ engine: p("E", SRC.internet), alternator: p("A", SRC.internet) }), "internet");
  assert.equal(ctx.cfgKind({ engine: p("E", SRC.internet), alternator: { ...p("A", SRC.maker), fromMaker: true } }), "internet");
  assert.equal(ctx.cfgKind({ engine: p("E"), controller: p("C") }), "lack");
});

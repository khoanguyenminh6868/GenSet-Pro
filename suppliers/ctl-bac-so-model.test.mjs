// Xếp bậc BĐK theo số model (nghiem-thu/bdk-bac-theo-so-model.md, việc 2 của sổ điều phối 11/12/2026). Khoa 11/12/2026 "giữ cả ba":
// (1) bộ hoà đồng bộ (DSE5510) đứng sau mọi bộ không hoà của hãng, trừ khi HSMT đòi hoà; (2) bộ chưa đọc được loại thì bỏ qua và
// thử bộ kế; (3) cùng bậc thì đời mới trước (DSE4520 MKII trước DSE4520 đời cũ). Khoa hỏi tiếp cùng ngày: tờ chung DSE4310/20 bị
// tách cột nên DSE4320 chưa đọc được loại → CM.ctlKinds luật (d) đọc cột trái, DSE4320 ra AMF.
// Dòng lấy nguyên văn từ cn/ (agg-fuzhou, voltgent, deep-sea-electronics). Khoá cờ GENBID_COMPOSED TẮT để bản thấp thành cấu hình.
process.env.GENBID_COMPOSED = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as CB from "./config-bot.mjs";
import * as CM from "./ctl-module.mjs";
import { ctlRank, ctlStep, SYNC_UP } from "./ctl-module.mjs";

const rec = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const suppliers = ["agg-fuzhou", "voltgent", "deep-sea-electronics"].map(rec);
const LINE = "| B825E5 | 825/660 | 750/600 | 6M31G825/5";
const v = rec("voltgent").controllers.find((x) => x.model === "DSE7420");
const run = (hsmtText, port, sups = suppliers) => {
  const b = {
    requirements: [{ item: "Truyền thông", requirement: port, part: "controller", level: "core", code: "ctl_comm", parts: [{ item: port }] }],
    configs: [{
      rank: 1,
      engine: { make: "Baudouin", model: "6M31G825/5", src: { kind: "catalog", supplierId: "agg-fuzhou", n: 107, line: LINE } },
      controller: { make: "Deep Sea", model: "DSE7420", src: { kind: "controller", supplierId: "voltgent", n: v.src?.[0], line: v.line } },
      suppliers: [{ supplierId: "agg-fuzhou", n: 107, line: LINE }],
      checks: [{ item: "Truyền thông", status: "unclear", part: "controller", parts: [{ item: port, status: "unclear" }] }],
    }],
  };
  const o = CB.check(b, { hsmtText, suppliers: sups, readWeb: () => null, sized: false });
  CB.rankConfigs(o.result);
  return o.result.configs.map((c) => c.controller.model);
};

test("ctlRank: bộ hoà đứng sau bộ không hoà, trừ khi HSMT đòi hoà", () => {
  assert.equal(ctlStep("DSE5510"), 55);
  assert.ok(ctlRank("DSE5510", "sync") > ctlRank("DSE7320 MKII", "amf"));
  assert.equal(ctlRank("DSE5510", "sync"), SYNC_UP + 55);
  assert.ok(ctlRank("DSE5510", "sync", "sync") < ctlRank("DSE7510", "sync", "sync"));
});

test("ctlRank: cùng bậc thì đời mới trước", () => {
  assert.ok(ctlRank("DSE4520 MKII", "amf") < ctlRank("DSE4520", "amf"));
  assert.ok(ctlRank("DSE4520", "amf") < ctlRank("DSE6020", "amf"));
  assert.equal(ctlRank("không phải số model"), null);
});

test("HSMT không đòi hoà: bản thấp hơn không là DSE5510 (bộ hoà)", () => {
  const m = run("Bộ điều khiển máy phát. Truyền thông: RS485.", "RS485");
  assert.equal(m[0], "DSE7420");
  assert.ok(!m.includes("DSE5510"), m.join(", "));
});

test("HSMT đòi hoà: DSE5510 vẫn được chọn là bộ hoà thấp nhất đủ", () => {
  assert.deepEqual(run("Bộ điều khiển máy phát có chức năng hoà đồng bộ (synchronising) các máy phát. Truyền thông: RS485.", "RS485"), ["DSE7420", "DSE5510"]);
});

const AMF_USB = "Bộ điều khiển máy phát có chức năng tự động khởi động khi mất điện lưới (AMF). Truyền thông: USB.";

test("loại BĐK đọc từ cột trái của tờ hai cột (luật d): DSE4320 / 4420 / 6020 AMF, DSE8810 / 8910 hoà, bản xx10 vẫn chỉ khởi động", () => {
  const k = CM.ctlKinds(suppliers, { modelsIn: CB.ctlModelsIn });
  assert.deepEqual(["DSE4310", "DSE4320", "DSE4410", "DSE4420", "DSE6010", "DSE6020", "DSE8810", "DSE8910"].map((m) => CM.kindOf(k, m)),
    ["start", "amf", "start", "amf", "start", "amf", "sync", "sync"]);
});

test("HSMT đòi AMF + USB: DSE4320 đọc được AMF nên là bản thấp nhất đủ", () => {
  assert.deepEqual(run(AMF_USB, "USB"), ["DSE7420", "DSE4320"]);
});

// Luật 2 khi một bộ vẫn chưa đọc được loại: bỏ câu nêu loại của DSE4320 khỏi tờ chung (n 1050) thì DSE4320 thành "chưa rõ loại",
// bị bỏ qua, và bản kế trên đọc được AMF là DSE4420 (tờ riêng của nó, luật d).
test("HSMT đòi AMF: bỏ qua bộ chưa đọc được loại, ra bộ kế trên đã đọc được AMF", () => {
  const dse = structuredClone(rec("deep-sea-electronics")), t = dse.specTables.find((x) => x.n === 1050);
  t.rows = t.rows.filter((l) => !/DSE4320 Auto/.test(l));
  const sups = [rec("agg-fuzhou"), rec("voltgent"), dse];
  assert.equal(CM.kindOf(CM.ctlKinds(sups, { modelsIn: CB.ctlModelsIn }), "DSE4320"), null);
  assert.deepEqual(run(AMF_USB, "USB", sups), ["DSE7420", "DSE4420"]);
});

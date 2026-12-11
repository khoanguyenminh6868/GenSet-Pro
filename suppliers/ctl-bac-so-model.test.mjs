// Xếp bậc BĐK theo số model (nghiem-thu/bdk-bac-theo-so-model.md, việc 2 của sổ điều phối 11/12/2026). Khoa 11/12/2026 "giữ cả ba":
// (1) bộ hoà đồng bộ (DSE5510) đứng sau mọi bộ không hoà của hãng, trừ khi HSMT đòi hoà; (2) bộ chưa đọc được loại (DSE4320,
// tờ chung xx10/20) thì bỏ qua và thử bộ kế; (3) cùng bậc thì đời mới trước (DSE4520 MKII trước DSE4520 đời cũ).
// Dòng lấy nguyên văn từ cn/ (agg-fuzhou, voltgent, deep-sea-electronics). Khoá cờ GENBID_COMPOSED TẮT để bản thấp thành cấu hình.
process.env.GENBID_COMPOSED = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as CB from "./config-bot.mjs";
import { ctlRank, ctlStep, SYNC_UP } from "./ctl-module.mjs";

const rec = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const suppliers = ["agg-fuzhou", "voltgent", "deep-sea-electronics"].map(rec);
const LINE = "| B825E5 | 825/660 | 750/600 | 6M31G825/5";
const v = rec("voltgent").controllers.find((x) => x.model === "DSE7420");
const run = (hsmtText, port) => {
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
  const o = CB.check(b, { hsmtText, suppliers, readWeb: () => null, sized: false });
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

test("HSMT đòi AMF: bỏ qua DSE4320 chưa đọc được loại, ra DSE4520 MKII (không phải DSE4520 đời cũ)", () => {
  assert.deepEqual(run("Bộ điều khiển máy phát có chức năng tự động khởi động khi mất điện lưới (AMF). Truyền thông: USB.", "USB"), ["DSE7420", "DSE4520 MKII"]);
});

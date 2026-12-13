// Ca thử riêng: keepFound (Gợi ý lại giữ cấu hình Tìm NCC) khi cấu hình giữ lại nay trượt yêu cầu bắt buộc.
process.env.GENBID_COMPOSED = "0";
process.env.GENBID_INGEST_TOKEN_FILE = "/tmp/claude-0/s/338348916811/scratchpad/tok";
import test from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { check, keepFound, rankConfigs } = await import(pathToFileURL(`${process.env.WT}/suppliers/config-bot.mjs`).href);
const hsmtOf = (kva) => `Chương V. Yêu cầu kỹ thuật\nCông suất liên tục (Prime): ≥ ${kva} kVA\nĐầu phát: Stamford hoặc tương đương\nTần số 50Hz`;
const L1 = "| SQP500 | 400/500 | 360/450 | 2506C-E15TAG1 | HCI544C | UK", L2 = "| SQP600 | 480/600 | 440/550 | 2806C-E18TAG1 | HCI634 | UK";
const HEAD = ["| Model | Standby kW/kVA | Prime kW/kVA | Engine | Alternator"];
const S = (id, country, ...rows) => ({ id, country, specTables: [{ n: 101, title: "Perkins gensets", header: HEAD, rows }] });
const suppliers = () => [S("uk", "GB", L1), S("uk3", "GB", L2)];
const src = (id, line) => ({ kind: "catalog", supplierId: id, n: 101, line });
const cfg = (rank, line, model, alt, sid, extra = {}) => ({ rank, engine: { model, make: "Perkins", src: src(sid, line) }, alternator: { model: alt, src: src(sid, line) }, genset: { model: "SQP", src: src(sid, line) },
  checks: [], suppliers: [{ supplierId: sid, n: 101, line }], ...extra });
const reqs = (kva) => [{ item: "Công suất", requirement: `≥ ${kva} kVA prime`, quote: `Công suất liên tục (Prime): ≥ ${kva} kVA`, part: "genset", level: "core" }];
test("cấu hình giữ từ Tìm NCC mà lượt này trượt công suất bắt buộc bị bỏ (không miễn)", () => {
  // lượt trước (HSMT ≥ 450): cấu hình 2806C 550 kVA do Tìm NCC thêm. Lượt này HSMT ≥ 560: 550 trượt.
  const prevC = cfg(2, L2, "2806C-E18TAG1", "HCI634", "uk3", { fromFind: true }); prevC.suppliers[0].fromFind = true;
  const prev = check({ requirements: reqs(450), configs: [cfg(1, L1, "2506C-E15TAG1", "HCI544C", "uk"), prevC] }, { hsmtText: hsmtOf(450), suppliers: suppliers(), readWeb: () => null, origin: "g7" }).result;
  prev.configs.find((c) => c.engine.model === "2806C-E18TAG1").fromFind = true;
  const r = check({ requirements: reqs(700), configs: [] }, { hsmtText: hsmtOf(700), suppliers: suppliers(), readWeb: () => null, origin: "g7" }).result;
  const k = keepFound(r, prev, { suppliers: suppliers(), origin: "g7", hsmtText: hsmtOf(700), readWeb: () => null });
  console.log("keepFound:", JSON.stringify(k), "configs:", r.configs.map((c) => [c.engine.model, c.keptFind, c.checks.map((x) => x.status).join()]), "dropped:", (r.dropped || []).map((d) => d.name + " :: " + d.fails.map((f) => f.item)));
  for (const c of r.configs) assert.ok(!c.checks.some((x) => x.status === "not_met" && x.level !== "option"), "còn not_met bắt buộc: " + c.engine.model);
});

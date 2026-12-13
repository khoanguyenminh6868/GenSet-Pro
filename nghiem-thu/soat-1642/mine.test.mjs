// Soát #1642: ca thử tự viết cho ba luật (WT = worktree của PR). Không sao chép từ test của tác giả.
import test from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
process.env.GENBID_INGEST_TOKEN_FILE = "/tmp/claude-0/s/300615490295/scratchpad/tok";
const M = await import(pathToFileURL(`${process.env.WT}/suppliers/config-bot.mjs`).href);
const { rankConfigs, NO_CONTROLLER, govChecks, altModelChecks, check } = M;

const ctlReq = (level = "core") => ({ item: "Bảo vệ", part: "controller", level, requirement: "Bảo vệ quá tải" });
const base = (m, extra = {}) => ({ engine: { model: m, make: "Perkins" }, alternator: { model: "ALT-1", make: "Stamford" }, suppliers: [{ supplierId: "s", n: 1 }], checks: [], ...extra });
const nc = (c) => c.checks.find((x) => x.item === NO_CONTROLLER);
const run = (reqs, ...cfgs) => { const r = { requirements: reqs, configs: cfgs }; rankConfigs(r); return r; };

// ---- Ca 1 ----
test("1a có tên mà chưa nguồn → giữ (chưa rõ)", () => {
  const r = run([ctlReq()], base("E1", { controller: { model: "DSE7320", make: "Deep Sea", unverified: true } }));
  assert.equal(r.configs.length, 1); assert.equal(nc(r.configs[0]).status, "unclear");
});
test("1b chỉ hãng → giữ", () => {
  const r = run([ctlReq()], base("E1", { controller: { make: "ComAp" } }));
  assert.equal(r.configs.length, 1);
});
test("1c KHÔNG gì về BĐK → vẫn bị bỏ (đủ dạng rỗng)", () => {
  for (const ctl of [undefined, null, {}, { model: "", make: "" }, { unverified: true }, { model: null, make: undefined, unverified: true }]) {
    const c = base("E1"); if (ctl !== undefined) c.controller = ctl;
    const r = run([ctlReq()], c);
    assert.equal(r.configs.length, 0, JSON.stringify(ctl));
    assert.equal(r.dropped?.length, 1);
  }
});
test("1d HSMT không đòi BĐK (option / không có yêu cầu) → không check", () => {
  for (const reqs of [[ctlReq("option")], []]) {
    const r = run(reqs, base("E1"));
    assert.equal(r.configs.length, 1); assert.ok(!nc(r.configs[0]));
  }
});
test("1e BĐK có tên nhưng một check chức năng BĐK not_met thật → vẫn bỏ", () => {
  const c = base("E1", { controller: { model: "X1", make: "Y", unverified: true }, checks: [{ item: "Bảo vệ", part: "controller", level: "core", status: "not_met", offered: "thiếu" }] });
  const r = run([ctlReq()], c);
  assert.equal(r.configs.length, 0);
});
test("1f chữ giữ chỗ làm tên (\"Không có\", \"N/A\", \"-\") — ghi lại kết quả", () => {
  const out = {};
  for (const m of ["Không có", "N/A", "-", "chưa rõ", "không"]) { const r = run([ctlReq()], base("E1", { controller: { model: m, unverified: true } })); out[m] = r.configs.length ? "giữ" : "bỏ"; }
  console.log("1f", JSON.stringify(out));
});
test("1g lũy đẳng + không đổi hạng/chữ ở lần hai", () => {
  const r = run([ctlReq()], base("E1", { controller: { make: "ComAp" } }));
  const s1 = JSON.stringify(r); rankConfigs(r); assert.equal(JSON.stringify(r), s1);
});

// ---- Ca 2 ----
const gReq = { item: "Bộ điều tốc", code: "governor", part: "engine", level: "core", requirement: "Điều tốc điện tử", quote: "Điều tốc điện tử" };
const gf = (v, id, n) => ({ key: "gov", value: v, supplierId: id, n, line: v });
const gc = (extra = {}) => base("E2", { checks: [{ item: "Bộ điều tốc", part: "engine", level: "core", status: "not_met", offered: "cơ", ...extra }] });
test("2a lẫn cơ + điện tử → chưa rõ", () => { const c = gc(); govChecks(c, [gReq], [gf("Mechanical", "a", 1), gf("Electronic", "b", 2)]); assert.equal(c.checks[0].status, "unclear"); });
test("2b mọi nguồn cùng cơ → vẫn not_met", () => { const c = gc(); govChecks(c, [gReq], [gf("Mechanical", "a", 1), gf("Mechanical", "b", 2)]); assert.equal(c.checks[0].status, "not_met"); });
test("2c mọi nguồn cùng điện tử mà check not_met (agent sai) → không đụng", () => { const c = gc(); govChecks(c, [gReq], [gf("Electronic", "a", 1), gf("Electronic", "b", 2)]); assert.equal(c.checks[0].status, "not_met"); });
test("2d HSMT đòi cơ khí, nguồn lẫn → chưa rõ (đối xứng)", () => {
  const c = gc(); govChecks(c, [{ ...gReq, requirement: "Điều tốc cơ khí", quote: "cơ khí" }], [gf("Mechanical", "a", 1), gf("Electronic", "b", 2)]); assert.equal(c.checks[0].status, "unclear"); });
test("2e nguồn khác loại (govKind null) không tính", () => { const c = gc(); govChecks(c, [gReq], [gf("Mechanical", "a", 1), gf("Mechanical / Electronic", "b", 2), gf("", "c", 3)]); assert.equal(c.checks[0].status, "not_met"); });
test("2f check theo parts / version / to-hang không đụng", () => {
  for (const ex of [{ parts: [{ item: "x", status: "not_met" }] }, { version: "G3" }, { rule: "to-hang" }]) { const c = gc(ex); govChecks(c, [gReq], [gf("Mechanical", "a", 1), gf("Electronic", "b", 2)]); assert.equal(c.checks[0].status, "not_met", JSON.stringify(ex)); } });
test("2g đi qua rankConfigs: lẫn → giữ; cùng cơ → bỏ", () => {
  const a = gc(), b = gc(); govChecks(a, [gReq], [gf("Mechanical", "a", 1), gf("Electronic", "b", 2)]); govChecks(b, [gReq], [gf("Mechanical", "a", 1)]);
  assert.equal(run([gReq], a).configs.length, 1); assert.equal(run([gReq], b).configs.length, 0); });

// ---- Ca 3 ----
const aReq = { item: "Model đầu phát", code: "alt_model", part: "alternator", level: "core", requirement: "Model: TAL-A44-J", quote: "Model: TAL-A44-J" };
const ac = (x = {}) => ({ item: "Model đầu phát", part: "alternator", level: "core", status: "not_met", offered: "UCI", ...x });
test("3a model khác → chưa rõ", () => { const c = base("E3", { alternator: { model: "UC274F" }, checks: [ac()] }); altModelChecks(c, [aReq]); assert.equal(c.checks[0].status, "unclear"); });
test("3b đúng model → không đổi", () => { const c = base("E3", { alternator: { model: "TAL-A44-J" }, checks: [ac()] }); altModelChecks(c, [aReq]); assert.equal(c.checks[0].status, "not_met"); });
test("3c hãng / xuất xứ / thông số đầu phát vẫn not_met", () => {
  const reqs = [aReq, { item: "Hãng đầu phát", code: "alt_make", part: "alternator", level: "core", requirement: "Leroy Somer" }, { item: "Xuất xứ đầu phát", code: "alt_origin", part: "alternator", level: "core", requirement: "G7" }, { item: "Công suất đầu phát", code: "alt_power", part: "alternator", level: "core", requirement: "≥ 40 kVA" }];
  const c = base("E3", { alternator: { model: "UC274F" }, controller: { model: "D" }, checks: reqs.map((q) => ({ item: q.item, part: "alternator", level: "core", status: "not_met", offered: "x" })) });
  altModelChecks(c, reqs); assert.deepEqual(c.checks.map((x) => x.status), ["unclear", "not_met", "not_met", "not_met"]);
  const r = run(reqs, c); assert.equal(r.configs.length, 0); });
test("3d cấu hình không có đầu phát → không đổi", () => { const c = base("E3", { alternator: {}, checks: [ac()] }); altModelChecks(c, [aReq]); assert.equal(c.checks[0].status, "not_met"); });
test("3e HSMT nêu nhiều model, cấu hình dùng một trong số đó → không đổi", () => {
  const q = { ...aReq, requirement: "Model: TAL-A44-J hoặc UCI274F", quote: "Model: TAL-A44-J hoặc UCI274F" };
  const c = base("E3", { alternator: { model: "UCI274F" }, checks: [ac()] }); altModelChecks(c, [q]); assert.equal(c.checks[0].status, "not_met"); });
test("3f yêu cầu alt_model nhưng không phải đầu phát (part engine) → không đụng", () => {
  const q = { ...aReq, part: "engine" }; const c = base("E3", { alternator: { model: "UC274F" }, checks: [ac()] }); altModelChecks(c, [q]); assert.equal(c.checks[0].status, "not_met"); });
test("3g check đã có parts → không đụng; check met → không đụng", () => {
  const c = base("E3", { alternator: { model: "UC274F" }, checks: [ac({ parts: [{ item: "a", status: "not_met" }] })] }); altModelChecks(c, [aReq]); assert.equal(c.checks[0].status, "not_met");
  const d = base("E3", { alternator: { model: "UC274F" }, checks: [ac({ status: "met" })] }); altModelChecks(d, [aReq]); assert.equal(d.checks[0].status, "met"); });
test("3h lũy đẳng qua rankConfigs", () => {
  const c = base("E3", { alternator: { model: "UC274F" }, controller: { model: "D" }, checks: [ac()] }); altModelChecks(c, [aReq]); const s = JSON.stringify(c); altModelChecks(c, [aReq]); assert.equal(JSON.stringify(c), s); });

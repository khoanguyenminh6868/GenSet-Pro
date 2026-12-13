// "Yêu cầu khác" nêu model đầu phát (Khoa 13/12/2026): người dùng gõ → model khác KHÔNG ĐẠT (cấu hình bị bỏ); chỉ yêu cầu từ
// HSMT mới là chưa rõ; cả hai cùng nêu thì theo "Yêu cầu khác". Và soát #1642 L2: BĐK ghi chữ giữ chỗ không tính là có tên.
import test from "node:test";
import assert from "node:assert/strict";
import { rankConfigs, altModelChecks, ALT_EQUIV_NOTE, NO_CONTROLLER, ctlName } from "./config-bot.mjs";

const hsmtReq = { item: "Model đầu phát", code: "alt_model", part: "alternator", level: "core", requirement: "TAL-A44-J", quote: "Model:TAL-A44-J" };
const userReq = { item: "Model đầu phát", code: "alt_model", part: "alternator", level: "core", requirement: "UCI274", quote: "", from: "user" };
const altCheck = (extra = {}) => ({ item: "Model đầu phát", part: "alternator", level: "core", status: "not_met", offered: "UC274F", note: "Khác model HSMT nêu", ...extra });
const cfg = (alt, checks, extra = {}) => ({ engine: { model: "6BTAA5.9-G12", make: "Cummins" }, alternator: { model: alt }, controller: { model: "DSE6120 MKIII" }, suppliers: [{ supplierId: "x", n: 1 }], checks, ...extra });

test("Yêu cầu khác nêu model đầu phát, cấu hình dùng model khác → vẫn không đạt, bị bỏ", () => {
  const c = cfg("UC274F", [altCheck({ requirement: "UCI274" })]);
  altModelChecks(c, [userReq]);
  assert.equal(c.checks[0].status, "not_met");
  assert.ok(!c.checks[0].note.includes(ALT_EQUIV_NOTE));
  const r = { requirements: [userReq], configs: [c] };
  rankConfigs(r);
  assert.equal(r.configs.length, 0);
  assert.equal(r.dropped[0].fails[0].item, "Model đầu phát");
});

test("chỉ HSMT nêu → chưa rõ (như #1642)", () => {
  const c = cfg("UC274F", [altCheck()]);
  altModelChecks(c, [hsmtReq]);
  assert.equal(c.checks[0].status, "unclear");
  assert.ok(c.checks[0].note.includes(ALT_EQUIV_NOTE));
});

test("HSMT và Yêu cầu khác cùng nêu → theo Yêu cầu khác; check đã hạ ở lượt trước trở lại không đạt", () => {
  const c = cfg("UC274F", [altCheck()]);
  altModelChecks(c, [hsmtReq, userReq]);
  assert.equal(c.checks[0].status, "not_met");
  // Lượt trước chỉ có yêu cầu HSMT (đã hạ chưa rõ); nay người dùng gõ thêm: về lại not_met, gỡ câu của code.
  const d = cfg("UC274F", [altCheck()]);
  altModelChecks(d, [hsmtReq]);
  assert.equal(d.checks[0].status, "unclear");
  altModelChecks(d, [hsmtReq, userReq]);
  assert.equal(d.checks[0].status, "not_met");
  assert.equal(d.checks[0].altEquiv, undefined);
  assert.equal(d.checks[0].note, "Khác model HSMT nêu");
  // Lũy đẳng.
  altModelChecks(d, [hsmtReq, userReq]);
  assert.equal(d.checks[0].status, "not_met");
  assert.equal(d.checks[0].note, "Khác model HSMT nêu");
});

test("cấu hình dùng đúng model Yêu cầu khác nêu: không đổi gì, kể cả khi HSMT nêu model khác", () => {
  const c = cfg("UCI274", [altCheck({ status: "met", offered: "UCI274" })]);
  altModelChecks(c, [hsmtReq, userReq]);
  assert.equal(c.checks[0].status, "met");
  const u = cfg("UCI274", [altCheck({ status: "unclear", altEquiv: true, offered: "UCI274" })]);
  altModelChecks(u, [hsmtReq, userReq]);
  assert.equal(u.checks[0].status, "unclear", "không bị đưa về not_met vì model HSMT");
});

test("soát #1651: HSMT (TAL-A44-J) và Yêu cầu khác (UCI274) ở HAI mục khác nhau → cấu hình UCI274 giữ, TAL-A44-J và UC274F bỏ", () => {
  const h = { ...hsmtReq };
  const u = { ...userReq, item: "Model đầu phát (Yêu cầu khác)" };
  const mk = (alt, hs, us) => cfg(alt, [
    { item: h.item, part: "alternator", level: "core", status: hs, offered: alt, note: "agent" },
    { item: u.item, part: "alternator", level: "core", status: us, offered: alt, note: "agent" },
  ]);
  const run = (configs, reqs) => { for (const c of configs) altModelChecks(c, reqs); const r = { requirements: reqs, configs }; rankConfigs(r); return r; };
  const configs = [mk("UCI274", "not_met", "met"), mk("TAL-A44-J", "met", "not_met"), mk("UC274F", "not_met", "not_met")];
  const r = run(configs, [h, u]);
  assert.deepEqual(r.configs.map((c) => c.alternator.model), ["UCI274"]);
  assert.deepEqual(r.dropped.map((d) => d.name).sort(), ["Cummins 6BTAA5.9-G12", "Cummins 6BTAA5.9-G12"]);
  const kept = r.configs[0], hx = kept.checks.find((x) => x.item === h.item), ux = kept.checks.find((x) => x.item === u.item);
  assert.equal(hx.status, "unclear");
  assert.equal(hx.altUser, true);
  assert.match(hx.note, /đúng model "Yêu cầu khác" nêu: chưa rõ, theo "Yêu cầu khác"/);
  assert.equal(ux.status, "met", "check của chính người dùng không đụng");
  // Lũy đẳng: lượt hai y lượt một.
  const once = JSON.stringify(kept.checks);
  run([kept], [h, u]);
  assert.equal(JSON.stringify(kept.checks), once);
  // Lượt sau người dùng bỏ "Yêu cầu khác": check HSMT theo luật HSMT (chưa rõ + NCC chứng minh tương đương), không còn câu "theo Yêu cầu khác".
  const later = kept.checks.filter((x) => x.item !== u.item);
  const c2 = { ...kept, checks: later };
  const r2 = run([c2], [h]);
  assert.equal(r2.configs.length, 1);
  const hx2 = c2.checks.find((x) => x.item === h.item);
  assert.equal(hx2.status, "unclear");
  assert.equal(hx2.altUser, undefined);
  assert.equal(hx2.altEquiv, true);
  assert.ok(!hx2.note.includes("Yêu cầu khác"));
  assert.ok(hx2.note.includes(ALT_EQUIV_NOTE));
  assert.equal(hx2.note, "agent " + hx2.note.slice(6));
  // Lượt sau người dùng đổi sang model khác (không phải UCI274): check HSMT về lại không đạt, cấu hình bị bỏ.
  const c3 = cfg("UCI274", [{ ...hx }, { item: u.item, part: "alternator", level: "core", status: "not_met", offered: "UCI274" }]);
  const r3 = run([c3], [h, { ...u, requirement: "HCI444" }]);
  assert.equal(r3.configs.length, 0);
  assert.equal(c3.checks[0].status, "not_met");
  assert.equal(c3.checks[0].note, "agent");
});

test("soát #1642 L2: BĐK ghi chữ giữ chỗ không tính là có tên → vẫn không đạt", () => {
  const ctlReq = { item: "Chức năng bảo vệ", part: "controller", level: "core", requirement: "Bảo vệ quá tốc" };
  for (const v of ["Không có", "không", "N/A", "n/a", "-", "—", "chưa rõ", "Chưa có", "   ", "?", "none", "Unknown"]) {
    for (const controller of [{ model: v, unverified: true }, { model: v }, { model: null, make: v }, { model: v, make: v }]) {
      const r = { requirements: [ctlReq], configs: [cfg("UC274F", [], { controller })] };
      rankConfigs(r);
      assert.equal(r.configs.length, 0, `${JSON.stringify(controller)} phải bị bỏ`);
      assert.equal(r.dropped[0].fails[0].item, NO_CONTROLLER);
    }
  }
  // Tên thật vẫn như #1642: có tên chưa nguồn → chưa rõ; có nguồn → không có check.
  const a = { requirements: [ctlReq], configs: [cfg("UC274F", [], { controller: { model: "DSE8610", unverified: true } })] };
  rankConfigs(a);
  assert.equal(a.configs[0].checks.find((x) => x.item === NO_CONTROLLER).status, "unclear");
  const b = { requirements: [ctlReq], configs: [cfg("UC274F", [], { controller: { model: "N/A", make: "Deep Sea" } })] };
  rankConfigs(b);
  assert.match(b.configs[0].checks.find((x) => x.item === NO_CONTROLLER).offered, /hãng Deep Sea/);
  assert.equal(ctlName(" DSE7320 "), "DSE7320");
  assert.equal(ctlName("HGM6120N"), "HGM6120N");
  assert.equal(ctlName("Không"), "");
});

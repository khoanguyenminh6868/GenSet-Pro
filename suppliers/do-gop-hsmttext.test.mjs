// do-gop đo bằng chữ HSMT bot thật đọc (do-gop-hsmttext, 16/12/2026; hsmt-run-text.mjs): chữ = `hsmtTextOf` của cây code đo trên kho
// hsmt / hsmttext / notice / configmatch tải sẵn; "Yêu cầu khác" = configmatch.result.extra; `--text bidhist` = kiểu cũ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as HT from "./hsmt-run-text.mjs";
import * as B from "./config-bot.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

test("botTextOf gọi đúng hsmtTextOf của bot: chunk theo textSet, rồi Thông báo mời thầu", async () => {
  const store = {
    hsmt: { K1: { textChunks: 2, textSet: "s2" } },
    hsmttext: { K1_s2_0: { text: "Chương V. Yêu cầu kỹ thuật\nTổ máy phát điện chuyên dùng cho tàu thuỷ\n" }, K1_s2_1: { text: "Công suất 100 kVA" }, K1_0: { text: "bộ chữ cũ, không đọc" } },
    notice: { K1: { info: "Tên gói: máy phát", chapters: [{ name: "Chương V", text: "Động cơ 4 kỳ" }] } },
  };
  const r = await HT.botTextOf(B, "K1", store);
  assert.equal(r.text, "Chương V. Yêu cầu kỹ thuật\nTổ máy phát điện chuyên dùng cho tàu thuỷ\nCông suất 100 kVA\n\n--- Thông báo mời thầu ---\nTên gói: máy phát\n\n### Chương V\nĐộng cơ 4 kỳ");
  // Y như bot đọc qua `doc()` trên web (cùng hàm, cùng `read` dạng (coll, id) → data).
  assert.equal(r.text, (await B.hsmtTextOf("K1", HT.storeReader(store))).text);
  // Không textSet: id cũ <TBMT>_<i>.
  assert.equal((await HT.botTextOf(B, "K2", { hsmt: { K2: { textChunks: 1 } }, hsmttext: { K2_0: { text: "abc" } } })).text, "abc");
  // Không chữ tệp lẫn thông báo: bot dừng ("chưa có văn bản HSMT").
  const none = await HT.botTextOf(B, "K3", {});
  assert.equal(none.text, null);
  assert.match(none.why, /chưa có văn bản HSMT/);
  await assert.rejects(HT.botTextOf({}, "K1", store), /--text bidhist/);
});

test("runTextOf: kiểu cũ, kiểu bot, gói không có chữ bot lấy lại chữ bidhist", () => {
  const d = { config: { text: "chữ bidhist" } };
  assert.deepEqual(HT.runTextOf("bidhist", d, { text: "x" }, "yc"), { text: "chữ bidhist", extra: "", src: "bidhist" });
  assert.deepEqual(HT.runTextOf("bot", d, { text: "chữ hsmttext" }, "yc"), { text: "chữ hsmttext", extra: "yc", src: "hsmttext" });
  assert.deepEqual(HT.runTextOf("bot", d, { text: null, why: "lý do" }, ""), { text: "chữ bidhist", extra: "", src: "bidhist-thay", why: "lý do" });
  assert.equal(HT.runTextOf("bot", d, { text: "  \n" }).src, "bidhist-thay");
});

test("extraOfStore: configmatch.result.extra, cắt như extraOf của bot", () => {
  assert.equal(HT.extraOfStore({ configmatch: { K: { result: { extra: "  Động cơ Cummins \n" } } } }, "K"), "Động cơ Cummins");
  assert.equal(HT.extraOfStore({ configmatch: { K: { result: { extra: "a".repeat(2500) } } } }, "K").length, 2000);
  assert.equal(HT.extraOfStore({}, "K"), "");
});

test("fetchHsmtStore: chỉ doc của gói cần đo, chunk theo stamps (TBMT có dấu _), thiếu doc thì lỗi", async () => {
  const web = {
    hsmt: { A: { textChunks: 1 }, "B_1": { textChunks: 2, textSet: "t" }, C: { textChunks: 1 } },
    hsmttext: { A_0: { text: "a" }, "B_1_t_0": { text: "b0" }, "B_1_t_1": { text: "b1" }, C_0: { text: "c" }, AB_0: { text: "khác gói" } },
    notice: { A: { info: "i" } }, configmatch: {},
  };
  const asked = [];
  const get = async (q) => {
    asked.push(q);
    const p = new URLSearchParams(q), coll = p.get("coll");
    if (p.get("kind") === "stamps") return Object.keys(web[coll]).map((id) => ({ id }));
    return p.get("ids").split(",").map(decodeURIComponent).filter((id) => web[coll][id]).map((id) => ({ id, data: web[coll][id] }));
  };
  const s = await HT.fetchHsmtStore(get, ["A", "B_1"]);
  assert.deepEqual(Object.keys(s.hsmt).sort(), ["A", "B_1"]);
  assert.deepEqual(Object.keys(s.hsmttext).sort(), ["A_0", "B_1_t_0", "B_1_t_1"]);
  assert.deepEqual(Object.keys(s.notice), ["A"]);
  assert.equal((await HT.botTextOf(B, "B_1", s)).text, "b0b1");
  // Doc trong danh sách mà đọc theo id không về → lỗi, không đo trên kho thiếu.
  const lossy = async (q) => (new URLSearchParams(q).get("coll") === "hsmttext" && q.includes("kind=docs") ? [] : get(q));
  await assert.rejects(HT.fetchHsmtStore(lossy, ["A"]), /hsmttext: thiếu 1 doc/);
});

// do-gop thật với config-bot giả: hintsOf ghi lại chữ + "Yêu cầu khác" mà lượt nhận, candidates trả dòng mang chữ đó.
const STUB = `
globalThis.GenbidCatalog = { build: () => ({ engines: [] }), keyOf: (x) => String(x) };
globalThis.GenbidBidprice = { isGensetName: () => true, bidKind: () => "supply", brandSyncOf: () => null };
export const MAX_SIZES = 5;
export const cnSuppliers = () => ({});
export const groupSuppliers = () => null;
export const byOrigin = (e) => e;
export const modelFacts = () => ({});
export const sizesOf = (_a, _n, ctx) => { if (!String(ctx).startsWith("BH:")) throw new Error("ngữ cảnh sizesOf phải là chữ bidhist"); return [{ cap: 100 }]; };
export const capacity = () => 100;
export const hintsOf = (text, extra) => ({ t: text, x: extra });
export const originOfHsmt = () => null;
export const partsOnlyOf = () => false;
export async function hsmtTextOf(key, read) {
  const h = await read("hsmt", key), parts = [];
  for (let i = 0; i < (h?.textChunks || 0); i++) parts.push((await read("hsmttext", key + "_" + i))?.text || "");
  if (!parts.join("").trim()) throw new Error("Gói này chưa có văn bản HSMT để đọc yêu cầu kỹ thuật.");
  return { text: parts.join("") };
}
export const candidates = (_cat, cap, h) => ({ top: [{ u: { supplierId: "s", line: h.t + "|" + h.x }, e: { key: "E" }, a: null, score: 1 }], all: [], dropped: [] });
`;
function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dogop-ht-"));
  const wt = path.join(dir, "wt"), cn = path.join(dir, "cn");
  fs.mkdirSync(path.join(wt, "suppliers"), { recursive: true }); fs.mkdirSync(cn);
  fs.writeFileSync(path.join(wt, "suppliers", "config-bot.mjs"), STUB);
  fs.writeFileSync(path.join(cn, "a.json"), JSON.stringify({ id: "a" }));
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-C", wt, ...a], { encoding: "utf8" });
  git("init", "-q"); git("add", "-A"); git("commit", "-qm", "một");
  const docs = {};
  for (const k of ["N1", "N2", "N3"]) docs[k] = { d: { bidName: "máy phát", notifyNo: k, config: { text: "BH:" + k, kvas: [{ v: 100, u: "kVA" }] } } };
  const hist = path.join(dir, "bidhist.json"), hsmt = path.join(dir, "hsmt.json");
  fs.writeFileSync(hist, JSON.stringify({ fetchedAt: "2026-12-16T00:00:00.000Z", docs }));
  const store = { hsmt: { N1: { textChunks: 2 }, N2: { textChunks: 1 } }, hsmttext: { N1_0: { text: "HT:N1a" }, N1_1: { text: "b" }, N2_0: { text: " " } }, notice: {}, configmatch: { N1: { result: { extra: "Động cơ G7" } } } };
  fs.writeFileSync(hsmt, JSON.stringify({ fetchedAt: "2026-12-16T01:00:00.000Z", docs: store }));
  return { dir, wt, cn, hist, hsmt, out: (n) => path.join(dir, n) };
}
const run = (s, out, extra) => {
  // Cỡ máy kiểu cũ (`--size bidhist`): test này chỉ đo chữ HSMT; cỡ máy kiểu bot ở do-gop-co-may.test.mjs.
  const r = spawnSync(process.execPath, [path.join(HERE, "do-gop.mjs"), s.wt, s.cn, out, "--bidhist", s.hist, "--size", "bidhist", ...extra], { encoding: "utf8" });
  return { code: r.status, err: r.stderr, out: fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : null, meta: fs.existsSync(out + ".meta.json") ? JSON.parse(fs.readFileSync(out + ".meta.json", "utf8")) : null };
};

test("do-gop --text bot: lượt đọc chữ hsmttext + Yêu cầu khác; gói không có chữ bot lấy chữ bidhist (meta ghi)", () => {
  const s = setup(), r = run(s, s.out("bot.json"), ["--hsmt", s.hsmt]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(r.out["N1#0"].top, ["s|E||HT:N1ab|Động cơ G7"]);
  assert.deepEqual(r.out["N2#0"].top, ["s|E||BH:N2|"]);
  assert.deepEqual(r.out["N3#0"].top, ["s|E||BH:N3|"]);
  assert.deepEqual(r.meta.chu, { kieu: "bot", hsmtFetchedAt: "2026-12-16T01:00:00.000Z", hsmttext: 1, bidhistThay: 2, goiThay: ["N2", "N3"], yeuCauKhac: ["N1"] });
  // Mặc định là kiểu bot.
  const d = run(s, s.out("mac-dinh.json"), ["--hsmt", s.hsmt]);
  assert.deepEqual(d.out, r.out);
});

test("do-gop --text bidhist: y kiểu cũ (chữ bidhist, không Yêu cầu khác, meta không có chu, không cần kho)", () => {
  const s = setup(), r = run(s, s.out("cu.json"), ["--text", "bidhist"]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(r.out["N1#0"].top, ["s|E||BH:N1|"]);
  assert.equal(r.meta.chu, undefined);
  assert.deepEqual(Object.keys(r.meta), ["commit", "bidhistFetchedAt", "goi", "ncc", "luot", "luotLoi", "giay"]);
  assert.equal(run(s, s.out("x.json"), ["--text", "khac"]).code, 2);
});

test("do-gop chạy tiếp: đổi kho chữ HSMT hay kiểu chữ thì bỏ tệp phần", () => {
  const s = setup(), o = s.out("p.json");
  // Tệp phần giả của một lần chạy kiểu bot trên kho khác: phải bị bỏ.
  const first = run(s, o, ["--hsmt", s.hsmt]);
  assert.equal(first.code, 0, first.err);
  const head = (extra) => { const r = spawnSync(process.execPath, [path.join(HERE, "do-gop.mjs"), s.wt, s.cn, o, "--bidhist", s.hist, "--size", "bidhist", ...extra], { encoding: "utf8", env: { ...process.env } }); return r; };
  fs.writeFileSync(o + ".part.jsonl", JSON.stringify({ fp: { v: 1, text: "bot", hsmt: "khác" } }) + "\n");
  assert.match(head(["--hsmt", s.hsmt]).stderr, /bỏ tệp phần .*kho chữ HSMT/);
  fs.writeFileSync(o + ".part.jsonl", JSON.stringify({ fp: { v: 1, text: "bot", hsmt: "khác" } }) + "\n");
  assert.match(head(["--text", "bidhist"]).stderr, /bỏ tệp phần .*kiểu chữ HSMT/);
});

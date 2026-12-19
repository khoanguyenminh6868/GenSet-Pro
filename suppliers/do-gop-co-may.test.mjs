// do-gop dựng cỡ máy như bot thật (do-gop-co-may, 16/12/2026; hsmt-run-text.mjs botSizesOf): `sizesFor` (Phân tích generatorCapacity,
// không có thì tên gói) + `partSizesOf` theo chữ lượt; một cỡ: cap = `prepCapOf` (tên, Phân tích, hsmt.capacity, dòng công suất).
// `--size bidhist` = kiểu cũ (`sizesOf` của bidhist kvas + ngữ cảnh chữ bidhist).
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
const labels = (runs) => runs.map((r) => `${r.cap?.value} ${r.cap?.unit}${r.sizing ? ` (${r.sizing.sizes.length} cỡ)` : ""}`);

test("botSizesOf: nhiều cỡ từ Phân tích, y sizesFor + runsOf của bot", async () => {
  const d = { notifyNo: "K1", bidName: "Mua sắm máy phát điện", config: { text: "x", kvas: [{ v: 999, u: "kVA" }] } };
  const store = { analysis: { K1: { result: { keyInfo: { generatorCapacity: "2 x 250 kVA và 1 x 500 kVA" } } } }, hsmt: {} };
  const S = await HT.botSizesOf(B, d, store, "chữ HSMT");
  assert.deepEqual(labels(S.runs), ["250 kVA (2 cỡ)", "500 kVA (2 cỡ)"]);
  assert.equal(S.src, "phan-tich");
  assert.equal(S.noPower, false);
  // Cùng kết quả bot: sizesFor đọc qua doc() (read giả cùng dữ liệu).
  const found = await B.sizesFor("K1", d.bidName, async (c, id) => store[c]?.[id] ?? null);
  assert.deepEqual(S.found, found);
});

test("botSizesOf: Phân tích bọc dạng tài liệu web được gỡ như doc() (IB2600601829)", async () => {
  const d = { notifyNo: "K2", bidName: "Mua máy phát", config: { text: "" } };
  const wrapped = { result: { status: "done", result: { keyInfo: { generatorCapacity: "01 máy 80 kVA; 01 máy 30 kVA" } } } };
  const S = await HT.botSizesOf(B, d, { analysis: { K2: wrapped }, hsmt: {} }, "");
  assert.deepEqual(labels(S.runs), ["30 kVA (2 cỡ)", "80 kVA (2 cỡ)"]);
});

test("botSizesOf: một cỡ thì cap = prepCapOf (tên, Phân tích, hsmt.capacity, dòng công suất), không phải kvas bidhist", async () => {
  const d = { notifyNo: "K3", bidName: "Mua sắm máy phát điện dự phòng", config: { text: "", kvas: [{ v: 1132, u: "kVA" }] } };
  const store = { analysis: { K3: { result: { keyInfo: {}, technicalSpecs: [{ item: "Công suất liên tục", requirement: "≥ 200 kVA" }] } } }, hsmt: { K3: { capacity: "" } } };
  const S = await HT.botSizesOf(B, d, store, "");
  assert.deepEqual(labels(S.runs), ["200 kVA"]);
  assert.equal(S.src, "ten");
  assert.deepEqual(S.runs[0].cap, B.prepCapOf(d.bidName, store.analysis.K3.result, store.hsmt.K3));
  // Không Phân tích: cỡ theo tên gói, hsmt.capacity là nguồn kế tiếp.
  const S2 = await HT.botSizesOf(B, { notifyNo: "K4", bidName: "Máy phát điện", config: {} }, { analysis: {}, hsmt: { K4: { capacity: "150 kVA" } } }, "");
  assert.deepEqual(labels(S2.runs), ["150 kVA"]);
  assert.equal(S2.noPower, true);
  // Cây code không có sizesFor: báo dùng --size bidhist.
  await assert.rejects(HT.botSizesOf({}, d, store, ""), /--size bidhist/);
});

test("prep dùng prepCapOf (một biểu thức cho bot và do-gop)", () => {
  const src = fs.readFileSync(path.join(HERE, "config-bot.mjs"), "utf8");
  assert.match(src, /const cap = multi \? multi\.size\.cap : prepCapOf\(reqData\.bidName, a, hsmt\);/);
  assert.match(src, /found = partSizesOf\(await sizesFor\(key, req\.bidName\)/);
});

// do-gop thật với config-bot giả: candidates ghi lại cap của lượt.
const STUB = `
globalThis.GenbidCatalog = { build: () => ({ engines: [] }), keyOf: (x) => String(x) };
globalThis.GenbidBidprice = { isGensetName: () => true, bidKind: () => "supply", brandSyncOf: () => null, kvaOf: (t) => (/\\d+\\s*kva/i.test(String(t || "")) ? 1 : null) };
export const MAX_SIZES = 4;
export const cnSuppliers = () => ({});
export const groupSuppliers = () => null;
export const byOrigin = (e) => e;
export const modelFacts = () => ({});
export const sizesOf = (texts) => { const m = String(texts[0] || "").match(/\\d+/g) || []; return m.map((v) => ({ cap: "C" + v })); };
export const capacity = (texts) => { for (const t of texts) { const m = String(t || "").match(/(\\d+)\\s*kVA/); if (m) return "C" + m[1]; } return null; };
export const prepCapOf = (n, a, h) => capacity([n, a?.keyInfo?.generatorCapacity, h?.capacity]);
export async function sizesFor(key, bidName, read) { const a = (await read("analysis", key))?.result; return sizesOf([a?.keyInfo?.generatorCapacity, bidName], bidName); }
export const unwrapAnalysisDoc = (d) => d;
export const runsOf = (found, text, capOf) => (found.length > 1 ? found.map((s) => ({ cap: s.cap, sizing: { size: s, sizes: found } })) : [{ cap: capOf(), sizing: null }]);
export const hintsOf = () => ({});
export const originOfHsmt = () => null;
export const partsOnlyOf = () => false;
export const candidates = (_cat, cap) => ({ top: [{ u: { supplierId: "s", line: String(cap) }, e: { key: "E" }, a: null, score: 1 }], all: [], dropped: [] });
`;
function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dogop-cm-"));
  const wt = path.join(dir, "wt"), cn = path.join(dir, "cn");
  fs.mkdirSync(path.join(wt, "suppliers"), { recursive: true }); fs.mkdirSync(cn);
  fs.writeFileSync(path.join(wt, "suppliers", "config-bot.mjs"), STUB);
  fs.writeFileSync(path.join(cn, "a.json"), JSON.stringify({ id: "a" }));
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-C", wt, ...a], { encoding: "utf8" });
  git("init", "-q"); git("add", "-A"); git("commit", "-qm", "một");
  const docs = {
    N1: { d: { bidName: "máy phát", notifyNo: "N1", config: { text: "BH", kvas: [{ v: 100, u: "kVA" }] } } },
    N2: { d: { bidName: "máy phát 60 kVA", notifyNo: "N2", config: { text: "BH", kvas: [{ v: 70, u: "kVA" }] } } },
    N3: { d: { bidName: "máy phát", notifyNo: "N3", config: { text: "BH", kvas: [{ v: 40, u: "kVA" }] } } },
  };
  const hist = path.join(dir, "bidhist.json"), hsmt = path.join(dir, "hsmt.json"), old = path.join(dir, "hsmt-cu.json");
  fs.writeFileSync(hist, JSON.stringify({ fetchedAt: "2026-12-16T00:00:00.000Z", docs }));
  // N2: có doc Phân tích nhưng không ghi công suất → theo tên; N3: không có doc Phân tích → lấy lại cỡ bidhist (hsmt.capacity không dùng).
  const store = { analysis: { N1: { result: { keyInfo: { generatorCapacity: "250 kVA, 500 kVA" } } }, N2: { result: { keyInfo: {} } } }, hsmt: { N3: { capacity: "45 kVA" } } };
  fs.writeFileSync(hsmt, JSON.stringify({ fetchedAt: "2026-12-16T02:00:00.000Z", docs: store }));
  fs.writeFileSync(old, JSON.stringify({ fetchedAt: "2026-12-16T01:00:00.000Z", docs: { hsmt: {}, hsmttext: {}, notice: {}, configmatch: {} } }));
  return { dir, wt, cn, hist, hsmt, old, out: (n) => path.join(dir, n) };
}
const run = (s, out, extra) => {
  const r = spawnSync(process.execPath, [path.join(HERE, "do-gop.mjs"), s.wt, s.cn, out, "--bidhist", s.hist, "--text", "bidhist", ...extra], { encoding: "utf8" });
  return { code: r.status, err: r.stderr, out: fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : null, meta: fs.existsSync(out + ".meta.json") ? JSON.parse(fs.readFileSync(out + ".meta.json", "utf8")) : null };
};
const caps = (out) => Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.top[0].split("|")[3]]));

test("do-gop --size bot (mặc định): cỡ từ Phân tích, không ghi thì tên gói; không có doc Phân tích thì cỡ bidhist; meta coMay", () => {
  const s = setup(), r = run(s, s.out("bot.json"), ["--hsmt", s.hsmt]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(caps(r.out), { "N1#0": "C250", "N1#1": "C500", "N2#0": "C60", "N3#0": "C40" });
  assert.deepEqual(r.meta.coMay, { kieu: "bot", hsmtFetchedAt: "2026-12-16T02:00:00.000Z", phanTich: 1, theoTen: 1, bidhistThay: 1, goiThay: ["N3"], goiTheoTen: ["N2"], khongCongSuat: [], nhieuLuot: ["N1"] });
  // Gói không có doc Phân tích ra y kiểu cũ.
  assert.deepEqual(run(s, s.out("cu2.json"), ["--size", "bidhist"]).out["N3#0"], r.out["N3#0"]);
  assert.equal(r.meta.chu, undefined);
  assert.deepEqual(run(s, s.out("md.json"), ["--hsmt", s.hsmt, "--size", "bot"]).out, r.out);
});

test("do-gop --size bidhist: y kiểu cũ (kvas bidhist), meta không có coMay, không cần kho", () => {
  const s = setup(), r = run(s, s.out("cu.json"), ["--size", "bidhist"]);
  assert.equal(r.code, 0, r.err);
  // Một cỡ kiểu cũ: cap = capacity([tên, kvas]) → tên gói trước (N2 60).
  assert.deepEqual(caps(r.out), { "N1#0": "C100", "N2#0": "C60", "N3#0": "C40" });
  assert.deepEqual(Object.keys(r.meta), ["commit", "bidhistFetchedAt", "goi", "ncc", "luot", "luotLoi", "giay"]);
  assert.equal(run(s, s.out("x.json"), ["--size", "khac"]).code, 2);
});

test("do-gop --size bot với kho cũ không có analysis: dừng, báo tải lại", () => {
  const s = setup(), r = run(s, s.out("k.json"), ["--hsmt", s.old]);
  assert.equal(r.code, 2);
  assert.match(r.err, /thiếu analysis/);
});

test("do-gop chạy tiếp: đổi kiểu cỡ máy thì bỏ tệp phần", () => {
  const s = setup(), o = s.out("p.json");
  assert.equal(run(s, o, ["--size", "bidhist"]).code, 0);
  fs.writeFileSync(o + ".part.jsonl", JSON.stringify({ fp: { v: 1, size: "bot" } }) + "\n");
  const r = spawnSync(process.execPath, [path.join(HERE, "do-gop.mjs"), s.wt, s.cn, o, "--bidhist", s.hist, "--text", "bidhist", "--size", "bidhist"], { encoding: "utf8" });
  assert.match(r.stderr, /bỏ tệp phần .*kiểu cỡ máy/);
});

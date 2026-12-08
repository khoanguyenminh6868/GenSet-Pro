// node --test suppliers/*.test.mjs — H1 (13/11/2026): các hàm của config-bot.mjs đan với tệp và tiến trình ngoài, nay tiêm
// được phụ thuộc qua tham số có mặc định như cũ: pdfToText (exec), prep / findPrep (io: doc, allDocs, supDir, local,
// memoDir, today), specPrep (thư mục lượt), specPost (io của addToCatalog: git, post, gh, merge).
// Không mạng (fetch bị chặn), không git / gh thật, không agent; chỉ ghi vào thư mục tạm.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "cover-prep-"));
process.env.GENBID_INGEST_TOKEN_FILE = path.join(TMP, "token");
fs.writeFileSync(process.env.GENBID_INGEST_TOKEN_FILE, "tok-test\n");
process.env.GENBID_WEB = "http://stub.invalid";
process.env.GENBID_DOC_CACHE = path.join(TMP, "doc-cache");
process.env.GENBID_WEB_MEMO = path.join(TMP, "web-memo");
delete process.env.GENBID_LOCAL_SUPPLIERS;
delete process.env.GENBID_CATALOG_DRY;
// Cờ bản chuẩn MẶC ĐỊNH BẬT (Khoa 07/12/2026): test prep đường cũ đặt "0" tường minh (không đặt = bật = đọc dấu qua web).
const STD_OFF = () => { process.env.GENBID_STD_ENGINE = "0"; };
STD_OFF();
process.env.GENBID_STD_CTL = "0"; // cờ BĐK mặc định BẬT từ 08/12/2026: test không đụng mạng thì tắt tường minh
const C = await import("./config-bot.mjs");
const realFetch = globalThis.fetch;
globalThis.fetch = async (url) => { throw new Error(`test gọi mạng: ${url}`); };
test.after(() => { globalThis.fetch = realFetch; fs.rmSync(TMP, { recursive: true, force: true }); });

let seq = 0;
const tmpDir = (name) => path.join(TMP, `${name}-${++seq}`);
const read = (dir, f) => fs.readFileSync(path.join(dir, f), "utf8");
const readJ = (dir, f) => JSON.parse(read(dir, f));

// ---------- kho NCC nhỏ giả ----------
const H = "| Model | Prime kVA | Prime kW | Engine |";
const sup = (id, rows, o = {}) => ({ id, country: "CN", role: "genset_oem", status: "partial", confidence: "medium", names: { en: id.toUpperCase() },
  website: null, sources: [], specTables: [{ n: 101, title: "Cummins gensets 50Hz", header: [H], rows }], ...o });
// 400 kVA: dải Tìm NCC / danh mục là 99,5 % – 120 % (bandOf, Khoa 12/11) = 398 – 480 kVA.
const BAND = sup("cn-band", ["| A-398 | 398 | 318.4 | 6LTAA8.9-G2 |", "| A-480 | 480 | 384 | NTA855-G4 |", "| A-481 | 481 | 384.8 | KTA19-G2 |", "| A-390 | 390 | 312 | QSL9-G2 |"]);
const DE = sup("de-maker", ["| B-420 | 420 | 336 | TAD1641GE |"], { country: "DE" });
const SMALL = sup("cn-small", ["| S-30 | 30 | 24 | 4B3.9-G2 |"]);

const HSMT = "Chương V. Yêu cầu về kỹ thuật\n1. Máy phát điện diesel công suất liên tục 400 kVA, 50 Hz, 3 pha.\n";
// doc(coll, id) giả: phân tích + HSMT một khối chữ của gói.
const fakeDoc = ({ capText = "400 kVA", bidName = "Mua sắm máy phát điện 400 kVA", text = HSMT, specs = [] } = {}) => async (coll, id) => {
  if (coll === "analysis") return { result: { keyInfo: { generatorCapacity: capText, bidName }, technicalSpecs: specs } };
  if (coll === "hsmt") return text ? { textChunks: 1 } : null;
  if (coll === "hsmttext") return { text };
  return undefined; // notice
};
const io0 = (o = {}) => ({ doc: fakeDoc(o), allDocs: async () => { throw new Error("allDocs không được gọi"); }, memoDir: path.join(TMP, "no-memo"), today: "2026-11-13", ...o.io });
// The "## Ứng viên" part of catalog.md (before the supplier list).
const candidatesPart = (dir) => read(dir, "catalog.md").split("\n\n# Nhà cung cấp trong hệ thống")[0];
const systemPart = (dir) => read(dir, "catalog.md").split("\n\n# Nhà cung cấp trong hệ thống")[1] || "";

// ---------- pdfToText ----------
const fakeExec = (answers) => {
  const calls = [];
  const exec = (cmd, args, opts) => {
    calls.push({ cmd, args, opts });
    const a = answers[args[0]];
    if (a instanceof Error) throw a;
    return Buffer.from(a ?? "", "utf8");
  };
  return { exec, calls };
};
test("pdfToText: gọi pdftotext -table -enc UTF-8 <tệp> - (xpdf giữ một model một dòng), đọc chữ tiếng Việt / Trung đúng mã UTF-8", () => {
  const { exec, calls } = fakeExec({ "-table": "Tổ máy 400 kVA — 机组型号 | NTA855-G4\n" });
  assert.equal(C.pdfToText("C:/x/1.pdf", exec), "Tổ máy 400 kVA — 机组型号 | NTA855-G4\n");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].cmd, "pdftotext");
  assert.deepEqual(calls[0].args, ["-table", "-enc", "UTF-8", "C:/x/1.pdf", "-"]); // Git Bash pdftotext cần -enc UTF-8 (suppliers/CLAUDE.md)
  assert.ok(calls[0].opts.maxBuffer >= 64 << 20, "PDF catalog lớn: bộ đệm ≥ 64 MB");
});
test("pdfToText: pdftotext của poppler không có -table → chạy lại bằng -layout, vẫn -enc UTF-8", () => {
  const { exec, calls } = fakeExec({ "-table": Object.assign(new Error("Unknown option -table"), { status: 99 }), "-layout": "| SP-400 | 400 | 320 |" });
  assert.equal(C.pdfToText("a.pdf", exec), "| SP-400 | 400 | 320 |");
  assert.deepEqual(calls.map((c) => c.args[0]), ["-table", "-layout"]);
  assert.deepEqual(calls[1].args.slice(1), ["-enc", "UTF-8", "a.pdf", "-"]);
});
test("pdfToText: máy không cài pdftotext (ENOENT cả hai lần) → ném lỗi, không trả chữ rỗng giả như trang trắng", () => {
  const enoent = Object.assign(new Error("spawnSync pdftotext ENOENT"), { code: "ENOENT" });
  const { exec, calls } = fakeExec({ "-table": enoent, "-layout": enoent });
  assert.throws(() => C.pdfToText("a.pdf", exec), /ENOENT/);
  assert.equal(calls.length, 2);
});
test("pdfToText: PDF scan (không lớp chữ) → pdftotext chạy được, trả chuỗi rỗng; không thử -layout (khoá hành vi: save ghi trang rỗng, agent tự thấy)", () => {
  const { exec, calls } = fakeExec({ "-table": "", "-layout": "không được gọi" });
  assert.equal(C.pdfToText("scan.pdf", exec), "");
  assert.equal(calls.length, 1);
});

// ---------- findPrep: cỡ máy, cấu hình target ----------
const TWO = "Tổ 400kVA: Prime Power 400KVA/320KW; Tổ 30kVA: Prime Power 30KVA/24KW";
test("findPrep gói một cỡ: cap là công suất gói, meta.json ghi origin + cap, prompt.md là find-prompt.md, input.md mở đầu bằng lệnh find-check", async () => {
  const dir = tmpDir("find1");
  const info = await C.findPrep("IB0000000001", dir, { origin: "all" }, [BAND, DE], io0());
  assert.deepEqual(info.cap, { value: 400, unit: "kVA" });
  assert.deepEqual(readJ(dir, "meta.json"), { origin: "all", cap: { value: 400, unit: "kVA" } });
  assert.equal(read(dir, "prompt.md"), fs.readFileSync(path.join(HERE, "find-prompt.md"), "utf8"));
  const input = read(dir, "input.md");
  assert.match(input, /^# Tìm NCC cho gói IB0000000001\n/);
  assert.match(input, /find-check --dir \./);
  assert.doesNotMatch(input, /Tìm nhà cung cấp cho MỘT cấu hình/);
  assert.doesNotMatch(input, /Gói có nhiều cỡ máy/);
});
test("findPrep dải công suất bandOf (Khoa 12/11): ứng viên 398 kVA (99,5 %) và 480 kVA (120 %) vào, 390 và 481 kVA không", async () => {
  const dir = tmpDir("band");
  await C.findPrep("IB0000000002", dir, { origin: "all" }, [BAND], io0());
  const cand = candidatesPart(dir);
  assert.match(cand, /tổ máy 400 kVA, từ 100% đến 120%/, "tiêu đề danh mục nêu dải (100 % là 99,5 % sau làm tròn)");
  assert.match(cand, /## Ứng viên \(2 dòng tổ máy/);
  assert.match(cand, /A-398/); assert.match(cand, /A-480/);
  assert.doesNotMatch(cand, /A-481/); assert.doesNotMatch(cand, /A-390/);
});
test("findPrep máy ≤ 30 kVA: dải tới 140 % (NEAR_HIGH_SMALL) — 42 kVA còn vào, 43 kVA không", async () => {
  const dir = tmpDir("small");
  const s = sup("cn-30", ["| T-42 | 42 | 33.6 | 4BT3.9-G2 |", "| T-43 | 43 | 34.4 | 4BTA3.9-G2 |"]);
  await C.findPrep("IB0000000003", dir, { origin: "all" }, [s], io0({ capText: "30 kVA", bidName: "Máy phát điện 30 kVA", text: "Chương V. Yêu cầu về kỹ thuật\nMáy phát 30 kVA, 50 Hz\n" }));
  const cand = candidatesPart(dir);
  assert.match(cand, /T-42/);
  assert.doesNotMatch(cand, /T-43/);
});
test("findPrep, HSMT không đòi G7/G20: ứng viên chỉ của NCC đặt tại Trung Quốc (Khoa 10/11), nhưng danh sách 'NCC trong hệ thống' có MỌI NCC để agent không gợi ý lại", async () => {
  const dir = tmpDir("grp");
  await C.findPrep("IB0000000004", dir, { origin: "all" }, [BAND, DE], io0());
  assert.doesNotMatch(candidatesPart(dir), /de-maker/);
  assert.match(systemPart(dir), /de-maker/);
  assert.match(systemPart(dir), /cn-band/);
});
test("findPrep gói nhiều cỡ, không target: tìm cho MỌI cỡ — cap là danh sách cỡ, input.md nêu đủ các cỡ", async () => {
  const dir = tmpDir("multi");
  const info = await C.findPrep("IB0000000005", dir, { origin: "all" }, [BAND, SMALL], io0({ capText: TWO, bidName: "Máy phát điện 400kVA và 30kVA" }));
  assert.deepEqual(info.cap, [{ value: 30, unit: "kVA" }, { value: 400, unit: "kVA" }]);
  assert.deepEqual(readJ(dir, "meta.json").cap, info.cap);
  const input = read(dir, "input.md");
  assert.match(input, /## Gói có nhiều cỡ máy: 30 kVA; 400 kVA/);
  assert.match(input, /Tìm nhà cung cấp cho mọi cỡ máy này/);
});
const TARGET = { size: "400 kVA", rank: 2, engine: { model: "NTA855-G4", make: "Cummins" }, alternator: { model: "HCI544D" }, controller: { model: "DSE7320" } };
test("findPrep có target (Tìm NCC cho MỘT cấu hình đã gợi ý): chỉ cỡ máy của cấu hình đó, chỉ ĐÚNG động cơ đó", async () => {
  const dir = tmpDir("target");
  const info = await C.findPrep("IB0000000006", dir, { origin: "all", target: TARGET }, [BAND, SMALL], io0({ capText: TWO, bidName: "Máy phát điện 400kVA và 30kVA" }));
  assert.deepEqual(info.cap, { value: 400, unit: "kVA" }, "cap là MỘT cỡ, không phải danh sách");
  assert.deepEqual(readJ(dir, "meta.json").cap, { value: 400, unit: "kVA" });
  const input = read(dir, "input.md");
  assert.match(input, /## Tìm nhà cung cấp cho MỘT cấu hình đã gợi ý: #2 máy 400 kVA/);
  assert.match(input, /ĐÚNG động cơ NTA855-G4/);
  assert.match(input, /cùng đầu phát HCI544D/);
  assert.match(input, /bộ điều khiển DSE7320/);
  assert.match(input, /Lượt Tìm NCC này CHỈ tìm cho máy 400 kVA/);
  assert.match(candidatesPart(dir), /A-480/); // danh mục xếp cho 400 kVA, không phải cỡ đầu (30 kVA)
  assert.doesNotMatch(candidatesPart(dir), /S-30/);
});
test("findPrep target ghi cỡ không có trong gói → tìm cho mọi cỡ (khoá hành vi), vẫn nêu cấu hình cần tìm", async () => {
  const dir = tmpDir("target-miss");
  const info = await C.findPrep("IB0000000007", dir, { origin: "all", target: { ...TARGET, size: "250 kVA" } }, [BAND, SMALL], io0({ capText: TWO, bidName: "x" }));
  assert.ok(Array.isArray(info.cap));
  assert.match(read(dir, "input.md"), /ĐÚNG động cơ NTA855-G4/);
});
test("findPrep target không có model động cơ → coi như không có target (không phần 'MỘT cấu hình')", async () => {
  const dir = tmpDir("target-noeng");
  await C.findPrep("IB0000000008", dir, { origin: "all", target: { size: "400 kVA", rank: 1, engine: {} } }, [BAND], io0());
  assert.doesNotMatch(read(dir, "input.md"), /MỘT cấu hình/);
});
test("findPrep xoá các phần cắt cho Gợi ý (read-order.json, catalog-N.md...) để agent không đọc bản cũ", async () => {
  const dir = tmpDir("cut");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "catalog-1.md"), "cũ"); fs.writeFileSync(path.join(dir, "input-2.md"), "cũ");
  await C.findPrep("IB0000000009", dir, { origin: "all" }, [BAND], io0());
  for (const f of ["read-order.json", "catalog-1.md", "input-2.md"]) assert.ok(!fs.existsSync(path.join(dir, f)), f);
  for (const f of ["catalog.md", "input.md", "suppliers.json", "hsmt.txt", "meta.json", "prompt.md"]) assert.ok(fs.existsSync(path.join(dir, f)), f);
});
test("findPrep gói chưa có chữ HSMT → lỗi 'cần tải hồ sơ', không chuẩn bị lượt", async () => {
  await assert.rejects(C.findPrep("IB0000000010", tmpDir("nohsmt"), { origin: "all" }, [BAND], io0({ text: "" })), /chưa có văn bản HSMT/);
});

// ---------- prep / findPrep với kho NCC tệp (GENBID_LOCAL_SUPPLIERS): bỏ NCC loại trừ / xoá mềm ----------
const localStore = () => {
  const d = tmpDir("cn");
  fs.mkdirSync(d, { recursive: true });
  for (const r of [BAND, sup("cn-excl", ["| X-400 | 400 | 320 | NTA855-G4 |"]), sup("cn-back", ["| Y-400 | 400 | 320 | NTA855-G4 |"]), sup("cn-del", ["| D-400 | 400 | 320 | NTA855-G4 |"]), sup("cn-inc", ["| I-400 | 400 | 320 | NTA855-G4 |"], { status: "incomplete" })])
    fs.writeFileSync(path.join(d, `${r.id}.json`), JSON.stringify(r));
  fs.writeFileSync(path.join(d, "README.txt"), "không phải bản ghi");
  return d;
};
const skipDocs = async (coll) => (coll === "supexcl" ? [{ id: "cn-excl", data: { on: true } }, { id: "cn-back", data: { on: false } }] : coll === "supdeleted" ? [{ id: "cn-del", data: {} }] : []);
test("findPrep với kho tệp: bỏ NCC Loại trừ (on:true) và xoá mềm, giữ NCC đã bỏ loại trừ (Khoa 11/11), bỏ bản ghi incomplete; danh sách truyền vào bị bỏ qua", async () => {
  const dir = tmpDir("local");
  await C.findPrep("IB0000000011", dir, { origin: "all" }, [DE], io0({ io: { local: true, supDir: localStore(), allDocs: skipDocs } }));
  assert.deepEqual(readJ(dir, "suppliers.json").map((s) => s.id).sort(), ["cn-back", "cn-band"]);
  for (const id of ["cn-excl", "cn-del", "cn-inc", "de-maker"]) assert.doesNotMatch(read(dir, "catalog.md"), new RegExp(id), id);
});
test("prep với kho tệp mà không đọc được danh sách loại trừ: cảnh báo 'chưa lọc NCC loại trừ', không bỏ ai (đường thử), vẫn bỏ incomplete", async () => {
  const dir = tmpDir("local-unf"), errs = [], err0 = console.error;
  console.error = (...a) => errs.push(a.join(" "));
  try { await C.prep("IB0000000012", dir, { origin: "all" }, null, null, io0({ io: { local: true, supDir: localStore(), allDocs: async () => { throw new Error("mạng"); } } })); }
  finally { console.error = err0; }
  assert.ok(errs.some((e) => /chưa lọc NCC loại trừ/.test(e)), errs.join("\n"));
  assert.deepEqual(readJ(dir, "suppliers.json").map((s) => s.id).sort(), ["cn-back", "cn-band", "cn-del", "cn-excl"]);
});

// ---------- prep: các tệp của lượt Gợi ý ----------
test("prep: ghi hsmt.txt đúng chữ HSMT, specs.json từ phân tích, read-order.json liệt kê input.md rồi catalog.md, prompt.md là config-prompt.md + công thức", async () => {
  const dir = tmpDir("prep");
  const specs = [{ item: "Công suất", requirement: "400 kVA", reference: "Mục 1" }];
  const info = await C.prep("IB0000000013", dir, { origin: "cn", bidName: "Máy phát điện 400 kVA" }, [BAND, DE], null, io0({ specs }));
  assert.equal(read(dir, "hsmt.txt"), HSMT);
  assert.deepEqual(readJ(dir, "specs.json"), [{ item: "Công suất", requirement: "400 kVA" }]);
  assert.deepEqual(readJ(dir, "read-order.json"), ["input.md", "catalog.md"]);
  assert.ok(read(dir, "prompt.md").startsWith(fs.readFileSync(path.join(HERE, "config-prompt.md"), "utf8")));
  assert.equal(info.origin, "cn"); // Trung Quốc chọn trên web thì giữ (Khoa 04/11)
  assert.deepEqual(readJ(dir, "meta.json"), { origin: "cn", cap: { value: 400, unit: "kVA" } });
  assert.equal(info.reused, false);
  assert.match(read(dir, "input.md"), /## Xuất xứ động cơ: Trung Quốc/);
});
// ---------- prep + bản chuẩn (cờ GENBID_STD_ENGINE, mặc định BẬT từ 07/12/2026, "0" = tắt; buoc-5-goi-y-doc-chuan) ----------
test("prep cờ TẮT (GENBID_STD_ENGINE=0): không đọc dấu / bản chuẩn (io.std không được gọi), meta.json như cũ", async () => {
  STD_OFF();
  const dir = tmpDir("std-off");
  const boom = async () => { throw new Error("không được gọi khi cờ tắt"); };
  await C.prep("IB0000000016", dir, { origin: "cn" }, [BAND], null, io0({ io: { std: { stamp: boom, head: boom, stamps: boom, readers: boom, load: boom } } }));
  assert.deepEqual(readJ(dir, "meta.json"), { origin: "cn", cap: { value: 400, unit: "kVA" } });
});
test("prep cờ BẬT (KHÔNG ĐẶT biến = mặc định bật, 07/12/2026): dấu khớp → meta.std; bản chuẩn đang ghi dở quá 20 phút → đường cũ, câu ghi rõ ở meta.stdNote (lượt không dừng)", async () => {
  delete process.env.GENBID_STD_ENGINE;
  try {
    const R = { "web/catalog.js": "r" }, ST = { v: 1, state: "done", at: "s", readers: R, suppliers: { "cn-band": { u: "2026-12-01T00:00:00Z" } }, ahead: [] };
    let t = 0;
    // S5: vòng chờ không dừng (đột biến M3) → ném lỗi (test đỏ), không treo.
    const base = { now: () => t, sleep: async (ms) => { t += ms; if (t > 3 * 60 * 60 * 1000) throw new Error("đồng hồ ảo quá 3 giờ: vòng chờ không dừng"); }, stamp: async () => ST, head: async () => ({ state: "done", at: "s" }), stamps: async () => [{ id: "cn-band", updated_at: "2026-12-01T00:00:00Z" }], readers: async () => R, load: async () => new Map() };
    const ok = tmpDir("std-on");
    await C.prep("IB0000000017", ok, { origin: "cn" }, [BAND], null, io0({ io: { std: base } }));
    assert.deepEqual(readJ(ok, "meta.json"), { origin: "cn", cap: { value: 400, unit: "kVA" }, std: true });
    const old = tmpDir("std-writing");
    await C.prep("IB0000000018", old, { origin: "cn" }, [BAND], null, io0({ io: { std: { ...base, stamp: async () => ({ ...ST, state: "writing" }) } } }));
    const m = readJ(old, "meta.json");
    assert.equal(m.std, undefined);
    assert.match(m.stdNote, /^Không dùng được bản chuẩn, lượt này chạy đường cũ: bản chuẩn đang được đăng lại/);
    assert.ok(t >= 20 * 60 * 1000 - 60 * 1000, "đã chờ tới hạn 20 phút (đồng hồ giả)");
    assert.ok(fs.existsSync(path.join(old, "catalog.md")), "lượt vẫn chạy (đường cũ)");
  } finally { STD_OFF(); }
});

// ---------- Một gói, MỘT quyết định bản chuẩn (buoc-5-truoc-khi-bat mục 2) ----------
const BOOM_STD = (() => { const boom = async () => { throw new Error("prep không được tự quyết khi gói đã quyết"); }; return { stamp: boom, head: boom, stamps: boom, readers: boom, load: boom }; })();
test("prep cờ BẬT nhận quyết định của gói (io.stdRun): mọi cỡ máy cùng quyết định, prep không tự đọc dấu / bản chuẩn", async () => {
  process.env.GENBID_STD_ENGINE = "1";
  try {
    const sizes = C.sizesOf([TWO, ""], "");
    for (const stdRun of [{ std: new Map(), suppliers: [BAND, SMALL], note: "" }, { std: null, suppliers: [BAND, SMALL], note: "Không dùng được bản chuẩn, lượt này chạy đường cũ: chưa có bản chuẩn" }]) {
      const metas = [];
      for (const size of sizes) {
        const dir = tmpDir("pkg");
        await C.prep("IB0000000019", dir, { origin: "cn" }, [BAND, SMALL], { size, sizes }, io0({ capText: TWO, io: { std: BOOM_STD, stdRun } }));
        const m = readJ(dir, "meta.json");
        metas.push([m.std ?? null, m.stdNote ?? null]);
      }
      assert.equal(metas.length, 2);
      assert.deepEqual(metas[0], metas[1], "hai cỡ máy của một gói cùng một quyết định");
      assert.deepEqual(metas[0], stdRun.std ? [true, null] : [null, stdRun.note]);
    }
  } finally { STD_OFF(); }
});
test("prep cờ TẮT bỏ qua io.stdRun (y main): meta.json không có std / stdNote", async () => {
  STD_OFF();
  const dir = tmpDir("pkg-off");
  await C.prep("IB0000000020", dir, { origin: "cn" }, [BAND], null, io0({ io: { std: BOOM_STD, stdRun: { std: new Map(), note: "x" } } }));
  assert.deepEqual(readJ(dir, "meta.json"), { origin: "cn", cap: { value: 400, unit: "kVA" } });
});
test("stdRunOf: cờ tắt → null, không gọi mạng (y main)", async () => {
  STD_OFF();
  assert.equal(await C.stdRunOf([BAND]), null);
});

test("checkNewConfigs (Tìm NCC → đối chiếu cấu hình mới) dùng CÙNG quyết định bản chuẩn của lượt; cờ tắt / đường cũ không truyền std", async () => {
  const result = { requirements: [{ item: "Công suất", requirement: "400 kVA" }], configs: [{ rank: 1, engine: { model: "NTA855-G4" } }] };
  const STD = new Map([["x", { cyl: null, compr: null, disp: null }]]);
  const seen = [];
  const io = (stdRun) => ({ stdRun, hsmtTextOf: async () => ({ text: HSMT }), catalogMd: (cat, cap, hints, opts) => { seen.push(opts.std ?? null); throw new Error("dừng sau catalogMd"); } });
  process.env.GENBID_STD_ENGINE = "1";
  try {
    await assert.rejects(C.checkNewConfigs("IB0000000021", result, [1], [BAND], { value: 400, unit: "kVA" }, null, io({ std: STD, note: "" })), /dừng sau catalogMd/);
    await assert.rejects(C.checkNewConfigs("IB0000000021", result, [1], [BAND], { value: 400, unit: "kVA" }, null, io({ std: null, note: "Không dùng được…" })), /dừng/);
    await assert.rejects(C.checkNewConfigs("IB0000000021", result, [1], [BAND], { value: 400, unit: "kVA" }, null, io(null)), /dừng/);
  } finally { STD_OFF(); }
  await assert.rejects(C.checkNewConfigs("IB0000000021", result, [1], [BAND], { value: 400, unit: "kVA" }, null, io({ std: STD, note: "" })), /dừng/);
  assert.deepEqual(seen, [STD, null, null, null], "cờ bật + bản chuẩn dùng được → std; đường cũ / không quyết định / cờ tắt → không std");
});

test("mọi đường gọi prep / findPrep / checkNewConfigs của lượt bot truyền quyết định chung (dò mã config-bot.mjs)", () => {
  const src = fs.readFileSync(path.join(HERE, "config-bot.mjs"), "utf8");
  const body = (name) => { const i = src.indexOf(`async function ${name}(`); assert.ok(i >= 0, name); return src.slice(i, src.indexOf("\n}\n", i)); };
  // answer: quyết MỘT lần trước Promise.all của các cỡ máy, rồi truyền cho prep.
  const a = body("answer");
  assert.ok(a.indexOf("await stdRunOf(suppliers)") >= 0 && a.indexOf("await stdRunOf(suppliers)") < a.indexOf("Promise.all(sizes.map"), "answer quyết trước khi chạy các cỡ");
  assert.match(a, /await prep\([^;]*\{ stdRun, ctlRun \}\)/);
  assert.equal((a.match(/stdRunOf\(/g) || []).length, 1);
  // Bản chuẩn BĐK (việc C bước 2, cờ GENBID_STD_CTL): cũng MỘT quyết định cho cả gói, trước các cỡ máy.
  assert.equal((a.match(/ctlRunOf\(/g) || []).length, 1);
  assert.ok(a.indexOf("await ctlRunOf(suppliers)") >= 0 && a.indexOf("await ctlRunOf(suppliers)") < a.indexOf("Promise.all(sizes.map"));
  // find: một lần cho mọi máy tìm (findPrep). Đối chiếu cấu hình mới (mergeFindIntoConfig → checkNewConfigs) KHÔNG nhận quyết định
  // đó: quyết LẠI một lần trên danh sách đã có NCC vừa thêm (A2, soát #1299).
  const f = body("find");
  assert.equal((f.match(/stdRunOf\(/g) || []).length, 1);
  assert.ok(f.indexOf("stdRunOf(") < f.indexOf("for (const engine of FIND_ENGINES)"));
  assert.match(f, /findPrep\(key, dir, req, suppliers, \{ stdRun \}\)/);
  assert.doesNotMatch(f, /mergeFindIntoConfig\([^)]*stdRun/);
  assert.doesNotMatch(src, /mergeFindIntoConfig\([^)]*stdRun/, "không đường gọi nào truyền quyết định cũ (cả lệnh merge-find)");
  const m = body("mergeFindIntoConfig");
  assert.equal((m.match(/stdRunOf\(/g) || []).length, 1);
  assert.match(m, /stdRunOf\(all\)/);
  assert.match(m, /all = withFound\(suppliers, records\)/);
  assert.ok(m.indexOf("stdRunOf(all)") < m.indexOf("checkNewConfigs("), "quyết trước khi đối chiếu");
  assert.match(m, /checkNewConfigs\([^;]*, all, [^;]*\{ stdRun, ctlRun \}\)/, "cùng danh sách NCC cho bản chuẩn và đối chiếu");
  assert.match(m, /ctlRunOf\(all\)/);
  assert.ok(m.indexOf("ctlRunOf(all)") < m.indexOf("checkNewConfigs("));
  // N5 (soát #1305): đường cũ của quyết định lại → câu ghi chú vào result.notes của cỡ máy, trước khi đối chiếu.
  // S4: câu cũ của cổng được gỡ (SE.withGateNote, hành vi thật được test ở std-engine.test.mjs).
  assert.match(m, /if \(stdRun\) result\.notes = SE\.withGateNote\(result\.notes, stdRun\.note\);/);
  assert.ok(m.indexOf("SE.withGateNote(") > m.indexOf("stdRunOf(all)") && m.indexOf("SE.withGateNote(") < m.indexOf("checkNewConfigs("));
  // Không còn chỗ gọi catalogMd ngoài prep / checkNewConfigs (đường nào thêm thì phải nhận quyết định chung).
  const calls = [...src.matchAll(/[^.\w]catalogMd\(|catalogOf\(/g)].length;
  assert.equal(calls, 3, "định nghĩa catalogMd + prep + checkNewConfigs (catalogOf)");
});
test("prep: Gợi ý lại khi HSMT + Yêu cầu khác không đổi (cùng reqHash) → dùng lại requirements đã đọc (Khoa 02/11), bỏ dòng byCode", async () => {
  const dir = tmpDir("reuse");
  const req = { code: "power_prime", item: "Công suất", requirement: "400 kVA", quote: "400 kVA", part: "genset", level: "must" };
  const prevResult = { reqHash: C.reqHashOf(HSMT, ""), requirements: [req, { ...req, code: "freq", byCode: true }] };
  const info = await C.prep("IB0000000014", dir, { origin: "cn", prevResult }, [BAND], null, io0());
  assert.equal(info.reused, true);
  assert.deepEqual(readJ(dir, "requirements.json"), [req]);
  assert.match(read(dir, "input.md"), /Yêu cầu đã đọc lần trước: requirements.json/);
  // HSMT đổi (hash khác) → đọc lại.
  const dir2 = tmpDir("reuse2");
  const info2 = await C.prep("IB0000000014", dir2, { origin: "cn", prevResult: { ...prevResult, reqHash: "khác" } }, [BAND], null, io0());
  assert.equal(info2.reused, false);
  assert.ok(!fs.existsSync(path.join(dir2, "requirements.json")));
});
test("prep một cỡ của gói nhiều cỡ: meta.json sized, input.md 'CHỈ gợi ý cấu hình cho máy 30 kVA', cap là cỡ đó", async () => {
  const dir = tmpDir("sized");
  const sizes = C.sizesOf([TWO, ""], "");
  const info = await C.prep("IB0000000015", dir, { origin: "cn" }, [BAND, SMALL], { size: sizes[0], sizes }, io0({ capText: TWO }));
  assert.deepEqual(info.cap, { value: 30, unit: "kVA" });
  assert.equal(readJ(dir, "meta.json").sized, true);
  assert.match(read(dir, "input.md"), /CHỈ gợi ý cấu hình cho máy 30 kVA/);
});

// ---------- specPrep ----------
const SPEC_SKILL = fs.readFileSync(path.join(HERE, "..", "bot", "claude", "skills", "tim-thong-so-ncc", "SKILL.md"), "utf8");
test("specPrep: thư mục lượt có supplier.json, suppliers.json, meta.json {mode:spec}, prompt.md = skill tim-thong-so-ncc bỏ phần frontmatter", async () => {
  const dir = tmpDir("spec");
  const s = sup("cn-web", ["| W-400 | 400 | 320 | NTA855-G4 |"], { website: "https://www.cn-web.com" });
  await C.specPrep("cn-web", dir, [s, BAND]);
  assert.deepEqual(readJ(dir, "supplier.json"), s);
  assert.deepEqual(readJ(dir, "suppliers.json").map((x) => x.id), ["cn-web", "cn-band"]);
  assert.deepEqual(readJ(dir, "meta.json"), { mode: "spec", id: "cn-web" });
  const prompt = read(dir, "prompt.md");
  assert.ok(!prompt.startsWith("---"));
  assert.ok(SPEC_SKILL.endsWith(prompt), "phần thân của SKILL.md, nguyên văn");
  assert.match(prompt, /made-in-china\.com.*KHÔNG được đưa vào danh mục/); // tier C (Khoa 12/11) có trong chỉ dẫn agent
  assert.ok(fs.statSync(path.join(dir, "web")).isDirectory());
  const input = read(dir, "input.md");
  assert.match(input, /- Website: https:\/\/www\.cn-web\.com/);
  assert.match(input, /spec-check --dir \./);
});
test("specPrep NCC không có website: dừng trước khi dựng thư mục lượt và chạy agent (Khoa 13/11 'chặn đi')", async () => {
  const dir = tmpDir("spec-noweb");
  fs.rmSync(dir, { recursive: true, force: true });
  for (const website of [null, undefined, "", "   "]) {
    await assert.rejects(C.specPrep("cn-band", dir, [{ ...BAND, website }]), /chưa có website/, JSON.stringify(website));
    assert.equal(fs.existsSync(dir), false, "không tạo thư mục lượt");
  }
  assert.equal(C.specSkip({ website: "https://www.cn-web.com" }), "");
  assert.match(C.specSkip({ website: null }), /Thêm website/);
  assert.match(C.specSkip(undefined), /chưa có website/);
});
test("specPrep NCC đã có bảng: liệt kê 'Bảng thông số đã có (đừng thêm lại)' và động cơ đọc được; > 80 bảng thì cắt, chỉ chỗ xem tiếp (khoá hành vi: không dừng sớm)", async () => {
  const dir = tmpDir("spec-full");
  const tables = Array.from({ length: 85 }, (_, i) => ({ n: 101 + i, title: `Bảng ${i + 1}`, header: [H], rows: [`| M-${i} | 400 | 320 | NTA855-G4 |`] }));
  await C.specPrep("cn-full", dir, [sup("cn-full", [], { specTables: tables, website: "https://www.cn-full.com" })]);
  const input = read(dir, "input.md");
  const part = input.split("## Bảng thông số đã có (đừng thêm lại)\n")[1].split("\n\n")[0].split("\n");
  assert.equal(part.length, 81);
  assert.equal(part[80], "- … và 5 mục nữa (xem supplier.json)");
  assert.match(input, /### Động cơ\n- NTA855-G4/);
});
test("specPrep NCC chưa có bảng nào: '(chưa có)' ở bảng, động cơ, đầu phát, bộ điều khiển", async () => {
  const dir = tmpDir("spec-empty");
  await C.specPrep("cn-none", dir, [{ id: "cn-none", country: "CN", role: "genset_oem", names: { en: "None" }, website: "https://www.cn-none.com", sources: [] }]);
  const input = read(dir, "input.md");
  assert.equal(input.match(/\(chưa có\)/g).length, 4);
});
test("specPrep id không có trong kho → lỗi, KHÔNG xoá thư mục cũ", async () => {
  const dir = tmpDir("spec-miss");
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "giu.txt"), "x");
  await assert.rejects(C.specPrep("khong-co", dir, [BAND]), /không có nhà cung cấp khong-co/);
  assert.ok(fs.existsSync(path.join(dir, "giu.txt")));
});

// ---------- specPost ----------
const SP = { id: "cn-sp", country: "CN", role: "genset_oem", status: "partial", confidence: "low", names: { en: "CN SP Power" }, website: "https://www.cnsp-power.com", sources: [] };
const ROW_A = "| SP-400 | 400 | 320 | NTA855-G4 |", ROW_C = "| SP-500 | 500 | 400 | KTA19-G3 |";
const page = (url, ...lines) => `URL: ${url}\nAccessed: 2026-11-13T00:00:00Z\n\nCummins gensets 50Hz\n${H}\n${lines.join("\n")}\n`;
// A Tìm Thông Số run folder as specPrep + the agent leave it.
function specRun({ entries, pages = {}, spec = { summary: "Bổ sung bảng SP", skipped: [], notes: [] } }) {
  const dir = tmpDir("specpost");
  fs.mkdirSync(path.join(dir, "web"), { recursive: true });
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ mode: "spec", id: "cn-sp" }));
  if (entries) fs.writeFileSync(path.join(dir, "newCatalog.json"), JSON.stringify(entries));
  if (spec) fs.writeFileSync(path.join(dir, "spec.json"), JSON.stringify(spec));
  for (const [f, t] of Object.entries(pages)) fs.writeFileSync(path.join(dir, f), t);
  return dir;
}
// addToCatalog's world, faked: git (a worktree with this checkout's verify.mjs), post to the web, gh, the merge watcher.
function fakeRepo() {
  const calls = { git: [], post: [], gh: [], merge: [] };
  const git = (cwd, ...a) => {
    calls.git.push(a.join(" "));
    if (a[0] === "worktree" && a[1] === "add") {
      const wt = a[5];
      fs.mkdirSync(path.join(wt, "suppliers", "cn"), { recursive: true });
      fs.copyFileSync(path.join(HERE, "verify.mjs"), path.join(wt, "suppliers", "verify.mjs"));
    }
    if (a[0] === "worktree" && a[1] === "remove") fs.rmSync(a[3], { recursive: true, force: true });
    return "";
  };
  return { calls, io: { git, repo: path.join(TMP, "repo"), post: async (rows) => { calls.post.push(rows); return "ok"; }, gh: (args) => { calls.gh.push(args); return "https://github.com/x/y/pull/9"; }, merge: (pr) => calls.merge.push(pr) } };
}
const A_SRC = { n: 1, file: "web/1.txt", tier: "A", quote: [ROW_A] }, A_TAB = { n: 1, title: "Cummins gensets 50Hz", header: [H], rows: [ROW_A] };
const C_SRC = { n: 2, file: "web/2.txt", tier: "C", quote: [ROW_C] }, C_TAB = { n: 2, title: "Cummins gensets 50Hz", header: [H], rows: [ROW_C] };
const PAGES = { "web/1.txt": page("https://www.cnsp-power.com/products/gensets", ROW_A), "web/2.txt": page("https://cnsp.en.made-in-china.com/product/sp-500.html", ROW_C) };

test("specPost: phần mới qua verify, trang của chính NCC → đăng supplier/<id> lên web một lần, mở PR nhánh specs/<id>, trả động cơ đọc được", async () => {
  const dir = specRun({ entries: [{ id: "cn-sp", sources: [A_SRC], specTables: [A_TAB] }], pages: PAGES });
  const { calls, io } = fakeRepo();
  const r = await C.specPost(dir, [SP], { by: "khoa" }, io);
  assert.equal(r.error, undefined, r.error);
  assert.equal(calls.post.length, 1);
  const [row] = calls.post[0];
  assert.equal(row.coll, "supplier"); assert.equal(row.id, "cn-sp");
  assert.deepEqual(row.data.sources.map((s) => [s.n, s.url, s.official]), [[2001, "https://www.cnsp-power.com/products/gensets", true]]); // trang Tìm NCC / Tìm thông số đánh số từ 2001
  assert.deepEqual(row.data.specTables.map((t) => t.rows), [[ROW_A]]);
  assert.ok(calls.git.some((g) => g.startsWith("worktree add -f -B specs/cn-sp ")));
  assert.ok(calls.git.some((g) => g.startsWith("push -q -f -u origin specs/cn-sp")));
  assert.deepEqual(calls.gh[0].slice(0, 4), ["pr", "create", "--head", "specs/cn-sp"]);
  assert.deepEqual(calls.merge, ["https://github.com/x/y/pull/9"]);
  assert.equal(r.added[0].pr, "https://github.com/x/y/pull/9");
  assert.deepEqual(r.found.engines.map((e) => e.model), ["NTA855-G4"]);
  assert.equal(r.summary, "Bổ sung bảng SP");
  assert.ok(!calls.git.some((g) => g.startsWith("worktree add")) || calls.git.some((g) => g.startsWith("worktree remove")), "worktree tạm được gỡ");
});
test("specPost: trang bên bán (tier C, ngoài tên miền NCC; Khoa 12/11) KHÔNG lên danh mục — nguồn và bảng chỉ dựa trên nó bị bỏ, ghi lý do", async () => {
  const dir = specRun({ entries: [{ id: "cn-sp", sources: [A_SRC, C_SRC], specTables: [A_TAB, C_TAB] }], pages: PAGES });
  const { calls, io } = fakeRepo();
  const r = await C.specPost(dir, [SP], {}, io);
  assert.equal(calls.post.length, 1);
  const data = calls.post[0][0].data;
  assert.ok(!data.sources.some((s) => /made-in-china/.test(s.url)));
  assert.ok(!JSON.stringify(data.specTables).includes("SP-500"));
  assert.deepEqual(r.added[0].skippedSources.map((s) => s.url), ["https://cnsp.en.made-in-china.com/product/sp-500.html"]);
  assert.match(r.added[0].skippedSources[0].why, /trang bên bán/);
  assert.deepEqual(r.found.engines.map((e) => e.model), ["NTA855-G4"]); // KTA19-G3 chỉ ở trang bên bán
});
test("specPost: mọi nguồn là trang bên bán → không đăng, không git, lỗi nêu trang bên bán", async () => {
  const dir = specRun({ entries: [{ id: "cn-sp", sources: [C_SRC], specTables: [C_TAB] }], pages: PAGES });
  const { calls, io } = fakeRepo();
  const r = await C.specPost(dir, [SP], {}, io);
  assert.deepEqual(r.added, []);
  assert.match(r.error, /trang bên bán/);
  assert.equal(calls.post.length + calls.git.length + calls.gh.length, 0);
});
test("specPost: tier C nhưng trên chính tên miền của NCC (trang hãng tự giới thiệu) vẫn được đưa vào", async () => {
  const own = { "web/1.txt": PAGES["web/1.txt"] };
  const dir = specRun({ entries: [{ id: "cn-sp", sources: [{ ...A_SRC, tier: "C" }], specTables: [A_TAB] }], pages: own });
  const { calls, io } = fakeRepo();
  const r = await C.specPost(dir, [SP], {}, io);
  assert.equal(r.error, undefined, r.error);
  assert.equal(calls.post.length, 1);
});
test("specPost: verify không đạt (dòng bảng không có nguyên văn trong trang đã lưu) → không đăng, lỗi verify.mjs", async () => {
  const dir = specRun({ entries: [{ id: "cn-sp", sources: [A_SRC], specTables: [{ ...A_TAB, rows: ["| SP-400 | 410 | 328 | NTA855-G4 |"] }] }], pages: PAGES });
  const { calls, io } = fakeRepo();
  const r = await C.specPost(dir, [SP], {}, io);
  assert.match(r.error, /cn-sp: specTables\[0\]: không tìm thấy dòng/);
  assert.equal(calls.post.length + calls.git.length, 0);
});
test("specPost: nguồn trỏ tới trang chưa lưu → không đăng", async () => {
  const dir = specRun({ entries: [{ id: "cn-sp", sources: [{ ...A_SRC, file: "web/7.txt" }], specTables: [A_TAB] }], pages: PAGES });
  const { calls, io } = fakeRepo();
  const r = await C.specPost(dir, [SP], {}, io);
  assert.match(r.error, /không có trang đã lưu web\/7\.txt/);
  assert.equal(calls.post.length, 0);
});
test("specPost: newCatalog ghi id NCC khác → không đăng, lỗi 'id khác nhà cung cấp cần tìm'", async () => {
  const other = { id: "cn-other", country: "CN", role: "genset_oem", names: { en: "Other" }, confidence: "low", sources: [A_SRC], specTables: [A_TAB] };
  const dir = specRun({ entries: [other], pages: PAGES });
  const { calls, io } = fakeRepo();
  const r = await C.specPost(dir, [SP], {}, io);
  assert.match(r.error, /id khác nhà cung cấp cần tìm \(cn-sp\)/);
  assert.equal(calls.post.length, 0);
});
test("specPost: không có gì mới ([] hoặc mục rỗng) hoặc agent không ghi newCatalog.json → không đăng, báo không bổ sung được", async () => {
  for (const [entries, re] of [[[], /không bổ sung được gì mới/], [[{ id: "cn-sp", sources: [] }], /cn-sp: không có gì mới/], [null, /không bổ sung được gì mới/]]) {
    const dir = specRun({ entries, pages: PAGES, spec: null });
    const { calls, io } = fakeRepo();
    const r = await C.specPost(dir, [SP], {}, io);
    assert.match(r.error, re, JSON.stringify(entries));
    assert.deepEqual(r.added, []); assert.equal(r.summary, ""); // spec.json thiếu → tóm tắt rỗng
    assert.equal(calls.post.length, 0);
  }
});
test("specPost: newCatalog có thêm mục của NCC khác → chỉ mục của NCC cần tìm được đăng", async () => {
  const other = { id: "cn-other", country: "CN", role: "genset_oem", names: { en: "Other" }, confidence: "low", sources: [A_SRC], specTables: [A_TAB] };
  const dir = specRun({ entries: [other, { id: "cn-sp", sources: [A_SRC], specTables: [A_TAB] }], pages: PAGES });
  const { calls, io } = fakeRepo();
  await C.specPost(dir, [SP], {}, io);
  assert.deepEqual(calls.post.flat().map((r) => r.id), ["cn-sp"]);
  assert.deepEqual(readJ(dir, "newCatalog.json").map((e) => e.id), ["cn-sp"]);
});
test("specPost: đăng web được nhưng git / gh lỗi → kết quả vẫn có NCC, ghi prError 'chưa mở được PR'", async () => {
  const dir = specRun({ entries: [{ id: "cn-sp", sources: [A_SRC], specTables: [A_TAB] }], pages: PAGES });
  const { calls, io } = fakeRepo();
  io.gh = () => { throw Object.assign(new Error("gh: not logged in"), { stderr: "gh: not logged in" }); };
  const r = await C.specPost(dir, [SP], {}, io);
  assert.equal(calls.post.length, 1);
  assert.match(r.added[0].prError, /Đã đăng lên web nhưng chưa mở được PR vào repo: gh: not logged in/);
  assert.equal(calls.merge.length, 0);
});

// ---------- prep + bản chuẩn BĐK (việc C bước 2; cờ GENBID_STD_CTL, mặc định BẬT từ 08/12/2026, "0" tắt) ----------
test("prep bản chuẩn BĐK: cờ tắt → không ctl-std.json, meta như cũ, io.ctl không được gọi; bật + quyết định của gói → tệp + meta.ctlStd; bật mà cổng lệch → không tệp + meta.ctlNote", async () => {
  STD_OFF();
  const was = process.env.GENBID_STD_CTL;
  const boom = async () => { throw new Error("không được gọi khi cờ tắt"); };
  const BOOM = { stamp: boom, head: boom, stamps: boom, readers: boom, load: boom };
  const DOC = { protections: [{ value: "Low Oil Pressure", raw: "| 3 | Low Oil Pressure |", src: { supplierId: "smartgen", n: 1001, row: 1 }, origin: "ctl-sheet", suppliers: 1 }] };
  try {
    process.env.GENBID_STD_CTL = "0";
    const off = tmpDir("ctl-off");
    fs.mkdirSync(off, { recursive: true }); fs.writeFileSync(path.join(off, "ctl-std.json"), "[]"); // tệp cũ của lượt trước bị xoá
    await C.prep("IB0000000031", off, { origin: "cn" }, [BAND], null, io0({ io: { ctl: BOOM } }));
    assert.equal(fs.existsSync(path.join(off, "ctl-std.json")), false);
    assert.deepEqual(readJ(off, "meta.json"), { origin: "cn", cap: { value: 400, unit: "kVA" } });
    process.env.GENBID_STD_CTL = "1";
    const on = tmpDir("ctl-on");
    await C.prep("IB0000000032", on, { origin: "cn" }, [BAND], null, io0({ io: { ctl: BOOM, ctlRun: { std: new Map([["HGM6120N", DOC]]), note: "" } } }));
    assert.deepEqual(readJ(on, "ctl-std.json"), [{ key: "HGM6120N", fields: DOC }]);
    assert.deepEqual(readJ(on, "meta.json"), { origin: "cn", cap: { value: 400, unit: "kVA" }, ctlStd: true });
    const R = { "web/catalog.js": "r" }, U = "2026-12-01T00:00:00Z";
    const lech = { now: () => 0, sleep: async () => {}, stamp: async () => ({ v: 1, state: "done", at: "s", readers: { "web/catalog.js": "khác" }, suppliers: { "cn-band": { u: U } }, ahead: [] }), head: async () => ({ state: "done", at: "s" }),
      stamps: async () => [{ id: "cn-band", updated_at: U }], readers: async () => R, load: async () => new Map([["HGM6120N", DOC]]) };
    const bad = tmpDir("ctl-lech");
    await C.prep("IB0000000033", bad, { origin: "cn" }, [BAND], null, io0({ io: { ctl: lech } }));
    assert.equal(fs.existsSync(path.join(bad, "ctl-std.json")), false);
    const m = readJ(bad, "meta.json");
    assert.equal(m.ctlStd, undefined);
    assert.match(m.ctlNote, /^Yêu cầu bộ điều khiển chấm như cũ \(không theo bản chuẩn BĐK\): máy bot và bản chuẩn khác phiên bản mã/);
  } finally { process.env.GENBID_STD_CTL = was ?? "0"; }
});

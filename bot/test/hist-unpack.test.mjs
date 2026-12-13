// histUnpack / histFileText (genbid-sync.js): nạp nguyên văn thân hàm vào `vm`, chạy trên tệp thật trong thư mục tạm.
// .rar đi qua UnRAR (tar.exe bỏ qua mục tên tiếng Việt), tệp .doc trong gói nén được nhận, đường dẫn thoát bị từ chối, lỗi có dòng lý do.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import cp from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const P = require("../genbid-hsmt/sync-pure.js"), PLAT = require("../genbid-hsmt/platform.js");
const SRC = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8");
const fnSrc = (name) => { const m = SRC.match(new RegExp(`^(?:async )?function ${name}\\(`, "m")); assert.ok(m, name); return SRC.slice(m.index, SRC.indexOf("\n}\n", m.index) + 3); };
const line = (re) => { const m = SRC.match(re); assert.ok(m, String(re)); return m[0]; };

function env({ UNRAR = "unrar", TAR = "tar", spawn = null, more = {} } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "histunpack-"));
  const notes = [], runs = [], read = [];
  const sandbox = {
    ...P, path, fs, UNRAR, TAR, console, histTmpN: 0, log: () => {},
    readNote: (name, why) => notes.push(`${name}: ${why}`),
    cp: { spawnSync: (exe, args, o) => { runs.push([exe, ...args]); return spawn ? spawn(exe, args) : cp.spawnSync(exe, args, o); } },
    PLAT, os, process, IMG_EXT: [".jpg", ".png"],
    fileText: (f, _find, name) => (read.push(name), fs.readFileSync(f, "utf8")),
    ...more,
  };
  vm.createContext(sandbox);
  vm.runInContext([fnSrc("bcdgText"), ...(more.unzipPlain ? [] : [fnSrc("unzipPlain")]), fnSrc("archiveTooBig"), line(/^const plainFiles = .*$/m), line(/^const HIST_DOC_RE = .*$/m), fnSrc("histUnpack"), fnSrc("histFileText")].join("\n"), sandbox);
  const src = path.join(root, "f0.rar");
  fs.writeFileSync(src, "x");
  return { root, src, notes, runs, read, call: (fn, ...a) => Array.from(sandbox[fn] ? [].concat(sandbox[fn](...a) ?? [null]) : []), end: () => fs.rmSync(root, { recursive: true, force: true }) };
}
// UnRAR giả: `lt` liệt kê entries, `x` ghi files vào thư mục đích.
const fakeUnrar = (files, { status = 0, list = Object.keys(files) } = {}) => (_exe, args) => {
  if (args[0] === "lt") return { status: 0, stdout: list.map((n) => `        Name: ${n}\n        Type: File\n        Size: 5\n`).join("\n"), stderr: "" };
  const out = args[args.length - 1];
  for (const [n, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(out, n)), { recursive: true }); fs.writeFileSync(path.join(out, n), t); }
  return { status, stdout: "", stderr: "" };
};

test(".rar đi qua UnRAR: tệp tên tiếng Việt và .doc / .rtf đều được nhận, ảnh thì không", () => {
  const e = env({ spawn: fakeUnrar({ "Chương V. Yêu cầu kỹ thuật.pdf": "a", "Bản vẽ/Chương V.720.doc": "b", "Phụ lục.RTF": "c", "ảnh.jpg": "d" }) });
  const got = e.call("histUnpack", e.src, e.root).map((x) => path.basename(x)).sort();
  assert.deepEqual(got, ["Chương V. Yêu cầu kỹ thuật.pdf", "Chương V.720.doc", "Phụ lục.RTF"].sort());
  assert.ok(e.runs.every(([exe]) => exe === "unrar"), "không dùng tar");
  assert.deepEqual(e.notes, []);
  e.end();
});

test("histFileText: chữ của tệp .doc trong .rar vào kết quả; dòng lý do nêu tên tệp nén trong HSMT", () => {
  const e = env({ spawn: fakeUnrar({ "Chương V.doc": "máy phát điện 500 kVA" }) });
  const f = path.join(e.root, "Chương V và Bản vẽ.rar"); fs.writeFileSync(f, "x");
  assert.match(e.call("histFileText", f, path.join(e.root, "_x"))[0], /500 kVA/);
  assert.deepEqual(e.read, ["Chương V.doc"], "dòng lý do của tệp bên trong nêu tên thật, không phải f<N>.doc (N4)");
  e.end();
  const bad = env({ spawn: fakeUnrar({}, { status: 11 }) });
  const g = path.join(bad.root, "Chương V.rar"); fs.writeFileSync(g, "x");
  assert.equal(bad.call("histFileText", g, path.join(bad.root, "_x"))[0], "");
  assert.deepEqual(bad.notes, ["Chương V.rar: có mật khẩu"]);
  bad.end();
});

test("không im lặng: thiếu UnRAR, giải nén lỗi một phần, không có tệp văn bản", () => {
  const no = env({ UNRAR: null, spawn: (_e, a) => (a[0] === "-tvf" ? { status: 0, stdout: "", stderr: "" } : fakeUnrar({ "a.pdf": "a" })("", a)) });
  assert.equal(no.call("histUnpack", no.src, no.root, "Chương V.rar").length, 1);
  assert.match(no.notes[0], /^Chương V\.rar: máy không có UnRAR/);
  assert.ok(no.runs.every(([exe]) => exe === "tar"));
  const part = env({ spawn: fakeUnrar({ "a.pdf": "a" }, { status: 3 }) });
  part.call("histUnpack", part.src, part.root, "B.rar");
  assert.deepEqual(part.notes, ["B.rar: tệp nén hỏng (sai CRC), đọc 1 tệp giải nén được"]);
  const img = env({ spawn: fakeUnrar({ "a.dwg": "a", "b.jpg": "b" }) });
  assert.equal(img.call("histUnpack", img.src, img.root, "C.rar").length, 0);
  assert.deepEqual(img.notes, ["C.rar: không có tệp văn bản trong 2 tệp giải nén"]);
  for (const e of [no, part, img]) e.end();
});

test("mục có đường dẫn thoát: từ chối cả tệp nén, không chạy lệnh giải nén", () => {
  for (const bad of ["..\\..\\thoat.pdf", "../thoat.pdf", "C:\\thoat.pdf", "/thoat.pdf"]) {
    const e = env({ spawn: fakeUnrar({}, { list: ["a.pdf", bad] }) });
    assert.deepEqual(e.call("histUnpack", e.src, e.root), [null], bad);
    assert.equal(e.runs.filter((r) => r[1] === "x").length, 0, bad);
    e.end();
  }
});

test("thư mục liên kết ra ngoài trong kết quả giải nén: không theo", (t) => {
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "histunpack-ngoai-"));
  fs.writeFileSync(path.join(outside, "bi-mat.txt"), "x");
  const e = env({ spawn: (x, a) => { const r = fakeUnrar({ "a.pdf": "a" })(x, a); if (a[0] === "x") fs.symlinkSync(outside, path.join(a[a.length - 1], "lk"), "junction"); return r; } });
  assert.deepEqual(e.call("histUnpack", e.src, e.root).map((x) => path.basename(x)), ["a.pdf"]);
  e.end(); fs.rmSync(outside, { recursive: true, force: true });
});

// ---------- RAR5 thật (không nén) dựng tại chỗ, giải bằng UnRAR của máy; máy không có UnRAR (CI) thì bỏ qua ----------
const crc32 = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
const vint = (n) => { const o = []; do { o.push((n & 127) | (n > 127 ? 128 : 0)); n >>>= 7; } while (n); return Buffer.from(o); };
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const block = (body, data = Buffer.alloc(0)) => { const h = Buffer.concat([vint(body.length), body]); return Buffer.concat([u32(crc32(h)), h, data]); };
const rar5 = (files) => Buffer.concat([Buffer.from("526172211a070100", "hex"), block(Buffer.from([1, 0, 0])),
  ...Object.entries(files).map(([n, t]) => { const d = Buffer.from(t), name = Buffer.from(n, "utf8");
    return block(Buffer.concat([vint(2), vint(2), vint(d.length), vint(4), vint(d.length), vint(32), u32(crc32(d)), vint(0), vint(0), vint(name.length), name]), d); }),
  block(Buffer.from([5, 0, 0]))]);

test("RAR5 thật, tên tiếng Việt: UnRAR của máy ra đủ tệp; mục ../ không ghi ra ngoài", { skip: !(PLAT.IS_WIN && PLAT.UNRAR) && "chỉ chạy trên Windows có UnRAR" }, () => {
  const e = env({ UNRAR: PLAT.UNRAR, TAR: PLAT.TAR });
  fs.writeFileSync(e.src, rar5({ "Chương V. Yêu cầu kỹ thuật.txt": "máy phát điện 500 kVA", "Bản vẽ/Thuyết minh.doc": "doc" }));
  assert.deepEqual(e.call("histUnpack", e.src, e.root).map((x) => path.basename(x)).sort(), ["Chương V. Yêu cầu kỹ thuật.txt", "Thuyết minh.doc"].sort());
  assert.deepEqual(e.notes, []);
  fs.writeFileSync(e.src, rar5({ "../thoat.txt": "x", "a.txt": "a" }));
  const got = e.call("histUnpack", e.src, e.root);
  assert.ok(got[0] === null || got.every((x) => x.includes(`${path.sep}x`)), JSON.stringify(got));
  assert.ok(!fs.existsSync(path.join(e.root, "thoat.txt")) && !fs.existsSync(path.join(path.dirname(e.root), "thoat.txt")));
  e.end();
});

// ---------- soát #1556: N1 (không liệt kê được thì không giải nén), N2 (tên dành riêng của Windows), N3 (thư mục tạm) ----------
test("N1: lệnh liệt kê hết giờ / lỗi → từ chối, có lý do, không giải nén; lỗi nhẹ mà có danh sách thì vẫn đọc", () => {
  const lt = (ls, ok = fakeUnrar({ "a.pdf": "a" })) => (x, a) => (a[0] === "lt" || a[0] === "-tvf" ? { stdout: "", stderr: "", ...ls } : ok(x, a));
  const cases = [[{ status: null, error: { code: "ETIMEDOUT" } }, /quá thời gian/], [{ status: null, error: { code: "ENOBUFS" } }, /danh sách quá dài/],
    [{ status: null, error: { code: "ENOENT" } }, /không chạy được lệnh \(ENOENT\)/], [{ status: 3 }, /hỏng/], [{ status: 11 }, /mật khẩu/], [{ status: 1 }, /hỏng hoặc thiếu/]];
  for (const [ls, re] of cases) {
    const e = env({ spawn: lt(ls) });
    assert.deepEqual(e.call("histUnpack", e.src, e.root, "Chương V.rar"), [null]);
    assert.equal(e.runs.length, 1, "chỉ chạy lệnh liệt kê");
    assert.match(e.notes[0], /^Chương V\.rar: không liệt kê được tệp nén: .*không giải nén$/); assert.match(e.notes[0], re);
    e.end();
  }
  const warn = env({ spawn: lt({ status: 1, stdout: "Name: a.pdf\nType: File\nSize: 1\n" }) });
  assert.equal(warn.call("histUnpack", warn.src, warn.root).length, 1);
  warn.end();
  const z7 = env({ spawn: lt({ status: 1, stderr: "tar: Unrecognized archive format" }) });
  const f = path.join(z7.root, "a.7z"); fs.writeFileSync(f, "x");
  assert.deepEqual(z7.call("histUnpack", f, z7.root), [null]); assert.equal(z7.runs.length, 1);
  z7.end();
});

test("N1: .zip liệt kê ra rỗng đi qua unzipPlain, quá giới hạn của unzipPlain thì ghi lý do", () => {
  const run = (why) => { const e = env({ spawn: () => ({ status: 1, stdout: "", stderr: "tar: Archive entry has empty or unreadable filename ... skipping" }),
    more: { unzipPlain: (_s, out) => { if (!why) fs.writeFileSync(path.join(out, "e0-Chng V.pdf"), "a"); return why; } } });
    const f = path.join(e.root, "a.zip"); fs.writeFileSync(f, "x"); const got = e.call("histUnpack", f, e.root, "HSMT.zip"); e.end(); return { got, notes: e.notes }; };
  assert.equal(run("").got.length, 1); assert.deepEqual(run("").notes, []);
  assert.equal(run("quá giới hạn").got.length, 0); assert.deepEqual(run("quá giới hạn").notes, ["HSMT.zip: quá giới hạn"]);
});

test("N3: bcdgText xoá thư mục tạm genbid-bcdg-<pid> kể cả khi đọc lỗi", () => {
  const dir = path.join(os.tmpdir(), "genbid-bcdg-" + process.pid);
  for (const bad of [false, true]) {
    const e = env({ spawn: fakeUnrar({ "a.txt": "chữ" }), more: bad ? { fileText: () => { throw new Error("hỏng"); } } : {} });
    if (bad) assert.throws(() => e.call("bcdgText", e.src, 1000, "")); else assert.equal(e.call("bcdgText", e.src, 1000, "")[0].text, "chữ");
    assert.ok(!fs.existsSync(dir));
    e.end();
  }
});

test("N2: tên dành riêng / dấu ':' / dấu chấm cuối trong RAR5 thật: không ra ngoài, không treo, thư mục tạm xoá được", { skip: !(PLAT.IS_WIN && PLAT.UNRAR) && "chỉ chạy trên Windows có UnRAR" }, () => {
  const e = env({ UNRAR: PLAT.UNRAR, TAR: PLAT.TAR });
  fs.writeFileSync(e.src, rar5({ "CON.pdf": "a", "NUL": "a", "aux/x.pdf": "a", "COM1.doc": "a", "b.pdf:x.exe": "a", "Gói 1: ABC.pdf": "a", "d.pdf.": "a", "ok.txt": "a" }));
  const got = e.call("histUnpack", e.src, e.root);
  assert.ok(got.some((x) => path.basename(x) === "Gói 1_ ABC.pdf") && got.some((x) => path.basename(x) === "ok.txt"));
  for (const x of got) assert.equal(fs.readFileSync(x, "utf8"), "a");
  assert.deepEqual(fs.readdirSync(e.root).sort(), ["f0.rar", "x0"]);
  e.end(); assert.ok(!fs.existsSync(e.root));
});

test("unzipPlain thật: giải được tệp, quá số mục thì không giải và trả lý do", { skip: !PLAT.IS_WIN && "PowerShell của Windows" }, () => {
  const run = (entries) => {
    const e = env({ TAR: PLAT.TAR, more: { ARCHIVE_LIMITS: { ...P.ARCHIVE_LIMITS, entries } } });
    for (const n of ["a.txt", "b.txt"]) fs.writeFileSync(path.join(e.root, n), n);
    const z = path.join(e.root, "t.zip"), out = path.join(e.root, "o"); fs.mkdirSync(out);
    assert.equal(cp.spawnSync(PLAT.TAR, ["-a", "-cf", z, "-C", e.root, "a.txt", "b.txt"]).status, 0);
    const why = e.call("unzipPlain", z, out)[0], n = fs.readdirSync(out).length; e.end(); return { why, n };
  };
  assert.deepEqual(run(500), { why: "", n: 2 });
  const over = run(1); assert.equal(over.n, 0); assert.match(over.why, /quá giới hạn 1 mục/);
});

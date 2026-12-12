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

function env({ UNRAR = "unrar", TAR = "tar", spawn = null } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "histunpack-"));
  const notes = [], runs = [], read = [];
  const sandbox = {
    ...P, path, fs, UNRAR, TAR, console, histTmpN: 0, log: () => {},
    readNote: (name, why) => notes.push(`${name}: ${why}`),
    cp: { spawnSync: (exe, args, o) => { runs.push([exe, ...args]); return spawn ? spawn(exe, args) : cp.spawnSync(exe, args, o); } },
    unzipPlain: () => {},
    fileText: (f) => (read.push(path.basename(f)), fs.readFileSync(f, "utf8")),
  };
  vm.createContext(sandbox);
  vm.runInContext([fnSrc("archiveTooBig"), line(/^const plainFiles = .*$/m), line(/^const HIST_DOC_RE = .*$/m), fnSrc("histUnpack"), fnSrc("histFileText")].join("\n"), sandbox);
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

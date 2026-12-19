// READERS (web/spec-std.js: tệp mã quyết nội dung bản chuẩn, vào dấu phiên bản) không được thiếu tệp nào (việc C, Khoa
// 30/11/2026). Ba lớp kiểm:
//   1. TĨNH: bao đóng tệp mà suppliers/spec-standard.mjs nhắc tới (import, require, nạp web/*, tệp .json đọc theo tên): mỗi tệp
//      phải ở READERS hoặc ở SKIP kèm lý do. Tệp MỚI lọt vào bao đóng mà chưa xếp loại → đỏ.
//   2. TRANG: mọi tệp script / worker mà web/index.html nạp: ở READERS hoặc PAGE_SKIP kèm lý do.
//   3. CHẠY THẬT: dựng bản chuẩn trên suppliers/cn, mọi tệp của repo có hàm ĐƯỢC GỌI trong lúc dựng phải ở READERS (kể cả
//      tệp đang ở SKIP: bắt đầu được gọi là đỏ).
// Giới hạn: lớp 3 chỉ thấy lời gọi hàm; một tệp ở SKIP chỉ đưa HẰNG SỐ vào đường tính thì không lớp nào thấy. Tên tệp ghép
// bằng biến (x + ".mjs") lớp 1 không thấy (lớp 3 vẫn thấy nếu hàm của nó được gọi). suppliers/cn và suppliers/sources là dữ
// liệu, không thuộc dấu mã.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import inspector from "node:inspector";
import { fileURLToPath } from "node:url";
import { standardOf } from "./spec-standard.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const READERS = globalThis.GenbidSpecStd.READERS;
const posix = (p) => p.split(path.sep).join("/");
const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };

// Tệp trong bao đóng nhưng KHÔNG quyết nội dung bản chuẩn: sửa chúng không đổi dấu. Mỗi tệp một lý do.
const SKIP = {
  "suppliers/spec-wants.mjs": "điểm thông số chuẩn ở bước chọn ứng viên (diem-thong-so-chuan); dựng bản chuẩn không gọi",
  "suppliers/crawl-specs.mjs": "config-bot nạp để đọc trang web của agent (htmlToText); dựng bản chuẩn không gọi",
  "suppliers/reqcodes.mjs": "mã yêu cầu HSMT; chỉ chạy lúc nạp để lập bảng mã, dựng bản chuẩn không gọi",
  "suppliers/api-budget.mjs": "tiền API của lượt agent",
  "suppliers/web-memo.mjs": "kho nhớ trang web đã đọc của agent",
  "suppliers/firecrawl.mjs": "đọc trang web của agent",
  "suppliers/read-guard.mjs": "kiểm agent đã đọc đủ tệp đầu vào",
  "suppliers/named-genset.mjs": "tổ máy HSMT nêu đích danh (lượt Gợi ý)",
  "suppliers/sup-skip.mjs": "nhà cung cấp bị bỏ khỏi lượt agent",
  "suppliers/spec-skip.mjs": "điều kiện bỏ lượt Tìm Thông Số",
  "suppliers/row-flags-lib.mjs": "dòng nghi sai bị loại khỏi Gợi ý; config-bot chỉ đưa hàm cho nó lúc nạp, bản chuẩn không lọc dòng",
  "suppliers/spec-diff.mjs": "công cụ so bản đọc (row-flags-lib nhập)",
  "suppliers/unread-tables.mjs": "công cụ liệt kê bảng chưa đọc (spec-diff nhập)",
  "suppliers/engine-traits.mjs": "từ đặc thù hãng động cơ trong HSMT (lượt Gợi ý)",
  "suppliers/engine-variant.mjs": "gom biến thể động cơ khi xếp cấu hình (lượt Gợi ý)",
  "suppliers/one-source-check.mjs": "bộ kiểm one-source.json; verify.mjs chỉ nạp khi chạy dòng lệnh",
  "suppliers/ctl-offer.mjs": "Gợi ý cấu hình: BĐK của hồ sơ NCC có chào cho đúng máy không (candidates, check, composeConfigs; ten-bdk-dung-may); dựng bản chuẩn không gọi",
  "suppliers/std-ctl.mjs": "Gợi ý cấu hình ĐỌC bản chuẩn BĐK cho check (cờ GENBID_STD_CTL, config-bot nạp; việc C bước 2); dựng bản chuẩn không gọi",
  "suppliers/std-engine.mjs": "Gợi ý cấu hình ĐỌC bản chuẩn (cờ GENBID_STD_ENGINE, config-bot nạp); dựng bản chuẩn không gọi (luật lá phiếu nằm ở web/spec-std.js, đã ở READERS)",
  "suppliers/stamp-gate.mjs": "bot chờ / so dấu phiên bản trước khi đọc bản chuẩn (std-engine nạp); dựng bản chuẩn không gọi",
  "bot/genbid-hsmt/sync-pure.js": "hàm thuần của bot đồng bộ (api-budget nạp)",
  "web/bidprice.js": "tệp tính giá; config-bot nạp để gọi capPick / kvaOf / brandSyncOf… trong lượt Gợi ý. Bản chuẩn KHÔNG gọi hàm nào của nó (familyOf đã tách ra suppliers/supplier-family.mjs, READERS); test chạy thật dưới đây đỏ nếu sau này có hàm của nó được gọi khi dựng bản chuẩn",
};

// Bao đóng: đi theo `from "x"`, `import "x"` và MỌI tên tệp mã viết trên dòng có import( / require( / createRequire( (gồm
// cách nạp `for (const f of [...]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href)`); tên tệp .json nhắc ở
// bất kỳ dòng nào là tệp dữ liệu (lá). Tên tính từ thư mục của tệp đang đọc, tên trơn thêm web/. Bỏ dòng chú thích. Tên tệp
// mã chỉ nhắc trong chuỗi (lệnh gọi tiến trình khác) không phải import.
function closureOf(root, entries) {
  const seen = new Set(), queue = [...entries];
  while (queue.length) {
    const f = queue.shift();
    if (seen.has(f)) continue;
    seen.add(f);
    if (!/\.(m|c)?js$/.test(f)) continue;
    const names = [];
    for (const line of fs.readFileSync(path.join(root, f), "utf8").split("\n")) {
      if (/^\s*(\/\/|\/\*|\*)/.test(line)) continue;
      const loads = /\bimport\s*\(|\b(?:createRequire|require)\s*\(/.test(line);
      for (const m of line.matchAll(/(\bfrom\s*|^\s*import\s+)?["'`]([\w@./-]+\.(?:mjs|cjs|js|json))["'`]/g)) if (m[1] || loads || m[2].endsWith(".json")) names.push(m[2]);
    }
    for (const lit of names) {
      for (const c of [path.posix.join(path.posix.dirname(f), lit), ...(lit.includes("/") ? [] : [path.posix.join("web", lit)])]) {
        if (!c.startsWith("..") && isFile(path.join(root, c))) queue.push(c);
      }
    }
  }
  return [...seen].sort();
}

test("closureOf thấy import tĩnh, import động, require, nạp web/* theo tên trơn và tệp .json", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "readers-"));
  try {
    const w = (f, text) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), text); };
    w("s/a.mjs", 'import {\n  b,\n} from "./b.mjs";\nimport "./side.mjs";\nfor (const f of ["w.js"]) await import(join(R, "..", "web", f));\n// import "./comment.mjs"\n');
    w("s/b.mjs", 'export const b = () => import("./c.mjs");\nconst r = createRequire(import.meta.url)("../bot/d.js"), t = read(join(R, "t.json"));\nspawn(node, [join(R, "spawned.mjs")]);\n');
    for (const f of ["s/c.mjs", "s/side.mjs", "bot/d.js", "web/w.js", "s/t.json", "s/comment.mjs", "s/spawned.mjs"]) w(f, "");
    assert.deepEqual(closureOf(d, ["s/a.mjs"]), ["bot/d.js", "s/a.mjs", "s/b.mjs", "s/c.mjs", "s/side.mjs", "s/t.json", "web/w.js"]);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

// Tệp .json có trong bao đóng nhưng không đi vào bản chuẩn.
const DATA_SKIP = {
  "suppliers/schema.json": "khuôn hồ sơ nhà cung cấp cho verify.mjs kiểm; bản chuẩn chỉ dùng hàm norm của verify.mjs",
  "suppliers/engine-traits.json": "dữ liệu của engine-traits.mjs (không được gọi)",
  "suppliers/discover-watchlist.json": "danh sách công ty theo dõi cho lượt Tìm NCC",
  "suppliers/unread-tables.json": "tệp ra của unread-tables.mjs (bản chụp danh sách bảng chưa đọc)",
  "suppliers/sheet-rows-tecgen.json": "dòng tờ tecgen-fujian (genset_oem) vào modelFacts không mang `sheet` nên makerSheetUses / makerFactUses không đọc; đo 16/12/2026 (tecgen-to-sot) bản chuẩn 0 doc đổi",
};

test("bao đóng của spec-standard.mjs: mỗi tệp ở READERS hoặc ở danh sách bỏ qua có lý do", () => {
  const closure = closureOf(ROOT, ["suppliers/spec-standard.mjs"]), skip = { ...SKIP, ...DATA_SKIP };
  const unknown = closure.filter((f) => !READERS.includes(f) && !Object.hasOwn(skip, f));
  assert.deepEqual(unknown, [], "tệp mới trong bao đóng: trên đường tính bản chuẩn thì thêm vào READERS (web/spec-std.js) và `paths` của supplier-publish.yml; không thì thêm vào SKIP của test này kèm lý do");
  // Danh sách bỏ qua không giữ mục cũ, không trùng READERS, mục nào cũng có lý do.
  for (const [f, why] of Object.entries(skip)) {
    assert.ok(closure.includes(f), `${f}: không còn trong bao đóng, bỏ khỏi SKIP`);
    assert.ok(!READERS.includes(f), `${f}: đã ở READERS`);
    assert.ok(why.length > 10, `${f}: thiếu lý do`);
  }
  // Bộ dò còn thấy những đường nạp đã biết (hỏng bộ dò thì phép kiểm trên thành xanh giả).
  for (const f of ["suppliers/config-bot.mjs", "suppliers/ratings.mjs", "suppliers/spec-fields.json", "suppliers/controllers-features-loai.json", "suppliers/one-source.json",
    "web/catalog.js", "web/spec-norm.js", "web/conversions.js", "web/spec-std.js", "suppliers/supplier-family.mjs", "bot/genbid-hsmt/sync-pure.js"]) assert.ok(closure.includes(f), f);
  assert.ok(closure.includes("web/bidprice.js"), "web/bidprice.js còn trong bao đóng (ở SKIP)");
});

// Tệp trang nạp (đọc bản chuẩn chạy trong cùng trang) mà không quyết nội dung bản chuẩn.
const PAGE_SKIP = {
  "web/busy.js": "vòng xoay chờ",
  "web/shim.js": "đăng nhập, đọc / ghi Supabase; chỉ chuyển dòng của api/specstd.js cho trang",
  "web/catalog-worker.js": "dựng danh mục (đường cũ) ở luồng nền; mã đọc nó chạy là web/catalog.js",
  "web/bidprice.js": "màn Giá gợi ý / giá vốn; bản chuẩn không gọi hàm nào của nó (familyOf đã tách ra suppliers/supplier-family.mjs)",
  "web/to-may.js": "tab Tổ máy (tab-to-may): chỉ vẽ doc tổ máy đã dựng và danh sách từ danh mục; không đổi nội dung bản chuẩn",
  "web/investor.js": "màn Chủ đầu tư (lịch sử thầu); không đọc thông số nhà cung cấp",
  "web/hang-model.js": "mục Model trong tờ thông số của hãng ở hồ sơ hãng (hang-model): chỉ hiển thị, không đổi nội dung bản chuẩn",
  "web/loc-dong-co.js": "bộ lọc tab Động cơ (loc-dong-co): chỉ đọc lại chữ / số danh mục và nhóm bản chuẩn đã tải để lọc; không đổi nội dung bản chuẩn",
};

test("tệp script / worker web/index.html nạp: ở READERS hoặc ở danh sách bỏ qua có lý do", () => {
  const html = fs.readFileSync(path.join(ROOT, "web", "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']\/?([\w./-]+\.js)["']/g)].map((m) => m[1]);
  const workers = [...html.matchAll(/new (?:Shared)?Worker\(\s*["']\/?([\w./-]+\.js)/g)].map((m) => m[1]);
  const loaded = new Set([...scripts, ...workers].filter((f) => !/^https?:/.test(f)).map((f) => `web/${f}`));
  for (const f of [...loaded]) if (isFile(path.join(ROOT, f))) {
    for (const m of fs.readFileSync(path.join(ROOT, f), "utf8").matchAll(/^\s*importScripts\(([^)]*)\)/gm))
      for (const x of m[1].matchAll(/["']\/?([\w./-]+\.js)["']/g)) loaded.add(`web/${x[1]}`);
  }
  for (const f of ["web/spec-std.js", "web/catalog.js", "web/catalog-worker.js"]) assert.ok(loaded.has(f), `bộ dò không thấy ${f}`);
  assert.deepEqual([...loaded].filter((f) => !READERS.includes(f) && !Object.hasOwn(PAGE_SKIP, f)).sort(), [], "tệp trang mới nạp: thêm vào READERS hoặc PAGE_SKIP kèm lý do");
  for (const f of Object.keys(PAGE_SKIP)) assert.ok(loaded.has(f) && !READERS.includes(f), `${f}: không còn được nạp hoặc đã ở READERS, bỏ khỏi PAGE_SKIP`);
});

test("chạy thật: mọi tệp có hàm được gọi khi dựng bản chuẩn đều ở READERS", async () => {
  const dir = path.join(ROOT, "suppliers", "cn");
  const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
  const session = new inspector.Session();
  session.connect();
  const post = (method, params) => new Promise((resolve, reject) => session.post(method, params, (e, r) => (e ? reject(e) : resolve(r))));
  let result;
  try {
    await post("Profiler.enable");
    await post("Profiler.startPreciseCoverage", { callCount: true, detailed: false });
    await post("Profiler.takePreciseCoverage"); // xoá số đếm từ lúc nạp module
    assert.ok(standardOf(list).length > 1000);
    ({ result } = await post("Profiler.takePreciseCoverage"));
  } finally { session.disconnect(); }
  const called = new Set();
  for (const s of result) {
    if (!s.url || !s.functions.some((x) => x.ranges[0].count > 0)) continue;
    let file = s.url;
    if (file.startsWith("file:")) file = fileURLToPath(file);
    if (!path.isAbsolute(file)) continue; // module của Node
    const rel = posix(path.relative(ROOT, file));
    if (rel.startsWith("..") || path.isAbsolute(rel) || rel.endsWith(".test.mjs")) continue;
    called.add(rel);
  }
  // Phép đo còn thấy đường đã biết, kể cả đường qua tệp nhỏ supplier-family.mjs (isEngineMakerOf → supplierFamily → familyOf).
  for (const f of ["suppliers/spec-standard.mjs", "suppliers/config-bot.mjs", "web/catalog.js", "web/spec-norm.js", "suppliers/supplier-family.mjs"]) assert.ok(called.has(f), `không đo được ${f}`);
  assert.deepEqual([...called].filter((f) => !READERS.includes(f)).sort(), [], "tệp trên đường tính bản chuẩn mà thiếu ở READERS");
});

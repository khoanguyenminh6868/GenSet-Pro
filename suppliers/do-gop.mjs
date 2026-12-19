// Đo top 30 "Gợi ý cấu hình" cho mọi gói thầu máy phát trong bidhist (bản đo "gộp" gốc chạy trên máy Khoa, chép sang để chạy được trên cloud).
//   node suppliers/do-gop.mjs <thư mục code> <thư mục cn dữ liệu> <out.json> [--bidhist <tệp>] [--save-bidhist <tệp>] [--text bot|bidhist] [--size bot|bidhist] [--hsmt <tệp>] [--save-hsmt <tệp>] [--fresh]
// Không --bidhist: đọc bidhist qua API của bot (cùng điểm cuối với config-bot.mjs allDocs mà gaps.mjs dùng); --save-bidhist lưu bản vừa tải để gốc và
// nhánh dùng CHUNG một bản. Tệp bidhist là chữ HSMT: KHÔNG commit (repo công khai), lưu ngoài repo.
// Phần tính giữ nguyên bản gốc để so được với kết quả trên máy; chỉ phần nạp dữ liệu đổi. Metadata (commit code, số gói, thời điểm
// tải bidhist) ghi ở stderr và <out>.meta.json, không chèn vào <out.json>.
// Chạy tiếp (25/11/2026: container cloud khởi động lại làm mất trắng 5 lượt chạy): kết quả từng lượt ghi nối vào <out>.part.jsonl (dòng đầu = dấu
// nhận dạng lần đo: commit code + `git diff HEAD` nếu cây làm việc bẩn, băm nội dung cn, băm bidhist; mỗi dòng sau = một lượt; ghi theo lô 10 lượt / 15 s,
// fsync). Chạy lại CÙNG lệnh: dấu nhận dạng khớp thì bỏ qua lượt đã có, không khớp thì bỏ tệp phần, chạy từ đầu và in lý do; --fresh ép chạy từ đầu.
// Dòng cuối ghi dở bị bỏ (từ dòng hỏng đầu tiên trở đi tính lại). <out.json> và <out>.meta.json giống từng byte cách chạy một mạch (trừ `giay`);
// thông tin chạy tiếp ghi ở <out>.resume.json (không đổi meta). Xong thì xoá tệp phần. Nên dùng --bidhist (bidhist tải từ web lần sau có thể đã đổi: khác băm thì chạy lại từ đầu).
// Token: không đọc, in hay ghi ở đây (xem chú thích ở readBidhist và suppliers/CLAUDE.md, mục "Đo top 30 trên cloud").
// Chữ HSMT của lượt (do-gop-hsmttext, 16/12/2026): mặc định `--text bot` = chữ bot thật đọc (`hsmtTextOf` của cây code đo trên kho
// hsmt / hsmttext / notice / configmatch tải một lần: `--hsmt <tệp>` / `--save-hsmt <tệp>`, như bidhist; "Yêu cầu khác" =
// `configmatch.result.extra` vào `hintsOf`); gói không có chữ HSMT nào thì lấy lại chữ bidhist (meta `chu.goiThay`). `--text bidhist` =
// kiểu cũ (chữ `bidhist.config.text`, không tải kho; tệp kết quả + dấu chạy tiếp y như trước). Danh sách gói, `kvas`, ngữ cảnh của
// `sizesOf` vẫn từ bidhist ở cả hai kiểu. Xem suppliers/hsmt-run-text.mjs.
// Cỡ máy của lượt (do-gop-co-may, 16/12/2026): mặc định `--size bot` = như bot thật (`sizesFor` từ Phân tích `generatorCapacity`, không
// có thì tên gói; `partSizesOf` theo chữ lượt; một cỡ: cap = `prepCapOf` = tên, Phân tích, `hsmt.capacity`, dòng công suất Phân tích);
// kho thêm `analysis` (+ `hsmt`). `--size bidhist` = kiểu cũ (`sizesOf` của `config.kvas` + tên, ngữ cảnh chữ bidhist; cap một cỡ = tên +
// kvas): kết quả, meta, dấu chạy tiếp y #1783. Kiểu cỡ máy ghi ở meta `coMay` (chỉ kiểu bot). Kiểu bot: gói KHÔNG có doc Phân tích lấy
// lại cỡ bidhist (Khoa 17/12/2026; `coMay.goiThay`), như chữ HSMT lấy lại chữ bidhist.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import * as HT from "./hsmt-run-text.mjs";
import crypto from "node:crypto";
const BOOL_FLAGS = new Set(["fresh"]);
const flag = (n) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : null; };
const pos = []; for (let i = 2; i < process.argv.length; i++) { if (process.argv[i].startsWith("--")) { if (!BOOL_FLAGS.has(process.argv[i].slice(2))) i++; } else pos.push(process.argv[i]); }
const [WT, CN, OUT] = pos;
const USAGE = "dùng: node suppliers/do-gop.mjs <thư mục code> <thư mục cn> <out.json> [--bidhist <tệp>] [--save-bidhist <tệp>] [--text bot|bidhist] [--size bot|bidhist] [--hsmt <tệp>] [--save-hsmt <tệp>] [--fresh]";
if (!WT || !CN || !OUT) { console.error(USAGE); process.exit(2); }
const BIDHIST = flag("bidhist"), SAVE = flag("save-bidhist"), FRESH = process.argv.includes("--fresh");
const MODE = flag("text") || "bot", HSMT = flag("hsmt"), SAVE_HSMT = flag("save-hsmt");
const SIZE = flag("size") || "bot";
if (!["bot", "bidhist"].includes(MODE) || !["bot", "bidhist"].includes(SIZE)) { console.error(USAGE); process.exit(2); }
const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
process.env.GENBID_SPEC_NORM = "1";
const B = await import(pathToFileURL(path.join(WT, "suppliers", "config-bot.mjs")).href);
const lib = path.join(WT, "suppliers", "row-flags-lib.mjs");
const RF = fs.existsSync(lib) ? await import(pathToFileURL(lib).href) : null;
const CAT = globalThis.GenbidCatalog, BP = globalThis.GenbidBidprice;
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
let commit = "?";
let dirty = "";
try { commit = execFileSync("git", ["-C", WT, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(); } catch {}
try { const df = execFileSync("git", ["-C", WT, "diff", "HEAD"], { encoding: "buffer", maxBuffer: 1 << 28 }); if (df.length) dirty = sha(df); } catch {}
// Đọc bidhist qua /api/requests như config-bot.allDocs, nhưng KHÔNG gửi header Authorization: proxy của môi trường cloud tự gắn
// token cho host này (node phải chạy với NODE_USE_ENV_PROXY=1 để fetch đi qua proxy; thiếu thì web trả 401) (allDocs của bot gửi token đọc từ tệp, tệp không có ở cloud; giá trị giả bị web trả 401). Chỉ ĐỌC.
const WEB = process.env.GENBID_WEB || "https://genset-pro-web.vercel.app";
async function get(q) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(`${WEB}/api/requests?${q}`); if (!r.ok) throw new Error(`${q.slice(0, 60)}: HTTP ${r.status}`); return await r.json(); }
    catch (e) { if (i >= 3) throw e; await new Promise((ok) => setTimeout(ok, 2000 * 2 ** i)); }
  }
}
async function readBidhist() {
  const stamps = await get("kind=stamps&coll=bidhist"), out = {};
  if (!Array.isArray(stamps) || !stamps.length) throw new Error("bidhist: không đọc được danh sách");
  const ids = stamps.map((s) => s.id);
  for (let i = 0; i < ids.length; i += 100) for (const d of await get(`kind=docs&coll=bidhist&ids=${ids.slice(i, i + 100).map(encodeURIComponent).join(",")}`)) out[d.id] = { d: d.data };
  if (ids.some((id) => !out[id])) throw new Error("bidhist: thiếu doc sau khi đọc theo id");
  return out;
}
let docs, fetchedAt;
let bidHash;
if (BIDHIST) { const raw = fs.readFileSync(BIDHIST); bidHash = sha(raw); const bj = JSON.parse(raw.toString("utf8")); docs = bj.docs; fetchedAt = bj.fetchedAt || fs.statSync(BIDHIST).mtime.toISOString(); }
else {
  fetchedAt = new Date().toISOString();
  docs = await readBidhist();
  if (SAVE) fs.writeFileSync(SAVE, JSON.stringify({ fetchedAt, docs }));
  bidHash = sha(JSON.stringify(docs));
}
// Băm cn = tên + nội dung từng tệp .json (đúng tập tệp đọc bên dưới), không chỉ kích thước / mtime.
const cnHasher = crypto.createHash("sha256");
const sups = fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => { const s = fs.readFileSync(path.join(CN, f), "utf8"); cnHasher.update(f + "\0" + s + "\0"); return JSON.parse(s); }).filter((d) => d.status !== "incomplete");
const cnHash = cnHasher.digest("hex");
const t0 = Date.now();
const blocked = RF ? RF.blockedRows(sups, {}) : null;
console.error(`blocked: ${blocked ? blocked.size : "không có"} (${Date.now() - t0} ms)`);
const hist = Object.values(docs).map((x) => x.d).filter((d) => d && BP.isGensetName(d.bidName) && BP.bidKind(d.bidName) === "supply" && d.config?.text);
console.error(`code: ${commit}\nbidhist tải lúc: ${fetchedAt} (${Object.keys(docs).length} doc)\ngói: ${hist.length}, NCC: ${sups.length}`);
// Kho chữ HSMT của kiểu "bot" (chữ và / hoặc cỡ máy; một lần cho mọi cây đo, như bidhist).
let store = null, hsmtHash = null, hsmtAt = null;
const COLLS = [...new Set([...(MODE === "bot" ? HT.HSMT_COLLS : []), ...(SIZE === "bot" ? HT.SIZE_COLLS : [])])];
if (COLLS.length) {
  if (HSMT) { const raw = fs.readFileSync(HSMT); hsmtHash = sha(raw); const hj = JSON.parse(raw.toString("utf8")); store = hj.docs; hsmtAt = hj.fetchedAt || null; }
  else {
    hsmtAt = new Date().toISOString();
    store = await HT.fetchHsmtStore(get, [...new Set(hist.map((d) => d.notifyNo))], COLLS);
    if (SAVE_HSMT) fs.writeFileSync(SAVE_HSMT, JSON.stringify({ fetchedAt: hsmtAt, docs: store }));
    hsmtHash = sha(JSON.stringify(store));
  }
  const miss = COLLS.filter((c) => !store?.[c]);
  if (miss.length) { console.error(`kho ${HSMT} thiếu ${miss.join(", ")}: tải lại bằng --save-hsmt (kho cũ của #1783 không có analysis; hoặc --size bidhist)`); process.exit(2); }
  console.error(`kho tải lúc ${hsmtAt}: ${COLLS.map((c) => `${c} ${Object.keys(store[c] || {}).length}`).join(", ")}`);
}
console.error(MODE === "bot" ? "chữ HSMT: kiểu bot (hsmtTextOf)" : "chữ HSMT: kiểu cũ (bidhist config.text)");
console.error(SIZE === "bot" ? "cỡ máy: kiểu bot (sizesFor từ Phân tích, prepCapOf)" : "cỡ máy: kiểu cũ (bidhist config.kvas)");
const full = CAT.build(sups), cn = B.cnSuppliers(sups), cache = new Map();
// Cờ GENBID_STD_ENGINE (bước 5, buoc-5-goi-y-doc-chuan): candidates đọc 3 nhóm số động cơ từ bản chuẩn DỰNG TẠI CHỖ bằng
// spec-standard.mjs của cùng cây code, trên cùng `sups` (không mạng). Bật / tắt theo `stdEngineOn` của CHÍNH cây code đo (như bot
// của cây đó): từ 07/12/2026 mặc định BẬT, chỉ "0" là tắt (cây cũ hơn: chỉ "1" là bật). Đo đường cũ: GENBID_STD_ENGINE=0.
// Cây không có std-engine.mjs (trước bước 5): đường cũ.
const STDE_FILE = path.join(WT, "suppliers", "std-engine.mjs");
const STDE0 = fs.existsSync(STDE_FILE) ? await import(pathToFileURL(STDE_FILE).href) : null;
const STDE = STDE0 && STDE0.stdEngineOn() ? STDE0 : null;
const stdMap = STDE ? await STDE.localSource(sups) : null;
if (stdMap) console.error(`bản chuẩn dựng tại chỗ: ${stdMap.size} động cơ`);
// gs: the group of the genset's suppliers (gensetOriginOf, Codex R230, as prep); code without it: the origin.
function catFor(origin, sync, partsOnly, brand, gs = origin) {
  const k = [origin, !!sync, partsOnly, brand, gs].join("|");
  if (!cache.has(k)) {
    const grp = B.groupSuppliers(sups, gs, !!sync, partsOnly, brand);
    const cat = { ...full, engines: B.byOrigin(full.engines, origin, cn, grp) };
    const facts = grp ? B.modelFacts({ ...full, engines: B.byOrigin(full.engines, origin, cn) }, sups) : B.modelFacts(cat, sups);
    cache.set(k, { cat, facts });
  }
  return cache.get(k);
}
const rowKey = (r) => `${r.u.supplierId}|${r.e.key}|${r.a?.key || ""}|${CAT.keyOf(r.u.line || (r.u.lines?.rows || []).join(" "))}`;
const out = {};
// ---- lưu tiến độ / chạy tiếp (xem đầu tệp) ----
const PART = `${OUT}.part.jsonl`, FP = { v: 1, commit, dirty, cn: cnHash, bidhist: bidHash, ...(stdMap ? { std: 1 } : {}), ...(MODE === "bot" ? { text: "bot" } : {}), ...(store ? { hsmt: hsmtHash } : {}), ...(SIZE === "bot" ? { size: "bot" } : {}) };
const done = new Map(); let resumes = 0, partReason = "", resumed = false;
function loadPart() {
  if (FRESH) return "--fresh";
  if (!fs.existsSync(PART)) return "";
  const lines = fs.readFileSync(PART, "utf8").split("\n");
  let head = null; try { head = JSON.parse(lines[0]); } catch {}
  if (!head?.fp) return "tệp phần cũ không có dòng nhận dạng hợp lệ";
  // Hợp khoá hai bên: tệp phần kiểu bot (có `text` / `hsmt`) không được nhận cho lần chạy kiểu cũ và ngược lại.
  const diff = [...new Set([...Object.keys(FP), ...Object.keys(head.fp)])].filter((k) => head.fp[k] !== FP[k]);
  if (diff.length) return `khác ${diff.map((k) => ({ commit: "commit code", dirty: "thay đổi chưa commit của code", cn: "thư mục cn", bidhist: "bidhist", v: "phiên bản định dạng", std: "bản chuẩn", text: "kiểu chữ HSMT", hsmt: "kho chữ HSMT", size: "kiểu cỡ máy" })[k]).join(", ")}`;
  let valid = lines[0] + "\n";
  for (const l of lines.slice(1)) {
    if (!l) continue;
    let r; try { r = JSON.parse(l); } catch { break; }   // dòng cuối ghi dở: bỏ từ đây trở đi
    if (r?.resume) resumes++;
    else if (typeof r?.id === "string" && "v" in r) done.set(r.id, r.v);
    else break;
    valid += l + "\n";
  }
  fs.writeFileSync(PART, valid);
  resumed = true;
  return "";
}
partReason = loadPart();
if (!resumed) {
  if (partReason && fs.existsSync(PART)) console.error(`bỏ tệp phần ${PART}: ${partReason}; chạy từ đầu`);
  fs.writeFileSync(PART, JSON.stringify({ fp: FP, goi: hist.length }) + "\n");
} else {
  resumes++;
  fs.appendFileSync(PART, JSON.stringify({ resume: { at: new Date().toISOString(), daCo: done.size } }) + "\n");
  console.error(`chạy tiếp từ ${PART}: ${done.size} lượt đã có (lần chạy tiếp thứ ${resumes})`);
}
const partFd = fs.openSync(PART, "a");
let pending = [], lastFlush = Date.now(), skipped = 0, computed = 0, rssMax = 0, computedG = 0, lastTick = Date.now();
const chuSrc = { hsmttext: 0, "bidhist-thay": 0 }, chuThay = [], chuExtra = [];
const coSrc = { "phan-tich": 0, ten: 0 }, coTen = [], coKhongCs = [], coNhieu = [], coThay = [];
const flush = () => { if (!pending.length) return; fs.writeSync(partFd, pending.join("")); fs.fsyncSync(partFd); pending = []; lastFlush = Date.now(); };
const mb = (b) => Math.round(b / 1048576) + " MB";
const rssNow = () => { const r = process.memoryUsage.rss(); if (r > rssMax) rssMax = r; return r; };
for (let gi = 0; gi < hist.length; gi++) {
  const d = hist[gi];
  const comp0 = computed;
  if (Date.now() - lastTick >= 30000) {
    lastTick = Date.now();
    const el = (lastTick - t0) / 1000, eta = computedG ? Math.round((el / computedG) * (hist.length - gi) / 60) : null;
    console.error(`tiến độ: gói ${gi}/${hist.length} (${Math.round(100 * gi / hist.length)}%), lượt ${Object.keys(out).length} (tính ${computed}, lấy lại ${skipped}), ${Math.round(el / 60)} phút${eta === null ? "" : `, còn ~${eta} phút`}, RSS ${mb(rssNow())}`);
  }
  rssNow();
  const key = d.notifyNo, kvaText = (d.config.kvas || []).map((k) => `${k.v} ${k.u}`).join(", ");
  // Chữ của lượt (kiểu bot / bidhist, đầu tệp) và "Yêu cầu khác"; mọi bộ đọc dưới đây (runsOf, hintsOf, originOfHsmt…) đọc chữ này.
  const T = HT.runTextOf(MODE, d, MODE === "bot" ? await HT.botTextOf(B, key, store) : null, MODE === "bot" ? HT.extraOfStore(store, key) : "");
  const text = T.text;
  if (MODE === "bot") { chuSrc[T.src]++; if (T.extra) chuExtra.push(key); if (T.src !== "hsmttext") chuThay.push(key); }
  // The HSMT text tells what each bare figure of `kvas` is (standby, maximum, engine): sizesOf context. `kvas` là của bản trích bidhist
  // nên ngữ cảnh là chữ bidhist ở cả hai kiểu (cùng tập cỡ máy gốc ↔ nhánh).
  // Kiểu bot (mặc định): cỡ máy như bot thật (hsmt-run-text.mjs botSizesOf). Kiểu cũ: dưới đây. Gói KHÔNG có doc Phân tích (gói cũ
  // chưa phân tích) lấy lại cỡ bidhist như kiểu cũ (Khoa 17/12/2026, cau-hoi/do-gop-co-may.md C1; meta `coMay.goiThay`).
  let runs;
  const bidhistSize = SIZE === "bidhist" || !store?.analysis?.[key];
  if (SIZE === "bot" && bidhistSize) coThay.push(key);
  if (!bidhistSize) {
    const S = await HT.botSizesOf(B, d, store, text);
    runs = S.runs; coSrc[S.src]++;
    if (S.src === "ten") coTen.push(key);
    if (S.noPower) coKhongCs.push(key);
    if (runs.length > 1) coNhieu.push(key);
  } else {
    const found = B.sizesOf([kvaText, d.bidName], d.bidName, d.config.text);
    // Parts of one size that ask differently are runs of their own (runsOf / partSizesOf, Khoa 13/12/2026); a code without it: by size.
    runs = B.runsOf ? B.runsOf(found, text, () => B.capacity([d.bidName, kvaText])) : found.length > 1 ? found.slice(0, B.MAX_SIZES).map((s) => ({ cap: s.cap, sizing: { size: s, sizes: found } })) : [{ cap: B.capacity([d.bidName, kvaText]), sizing: null }];
  }
  runs.forEach((rn, ri) => {
    if (!rn.cap) return;
    const id = `${gi}:${key}#${ri}`;
    if (done.has(id)) { out[`${key}#${ri}`] = done.get(id); skipped++; return; }
    let val;
    try {
      // The group of this run's size, as prep (originOfHsmt `sizing`); a code without the parameter ignores it.
      // Tên gói (tham số thứ 4, may-tau-phan-loai: HSMT ghi máy tàu chỉ ở tên gói); code cũ không có tham số thì bỏ qua, như bot.
      const hints0 = B.hintsOf(text, T.extra, rn.sizing, d.bidName || ""), auto = B.originOfHsmt(text, rn.sizing), origin = auto?.origin || "all", sync = B.syncOfRun ? B.syncOfRun(text, rn.sizing) : BP.brandSyncOf(text);
      const partsOnly = B.partsOnlyOf(origin, text, rn.sizing), brand = auto?.basis === "brand" && !partsOnly;
      const { cat, facts } = catFor(origin, sync, partsOnly, brand, B.gensetOriginOf ? B.gensetOriginOf(origin, text, rn.sizing) : origin);
      const R = B.candidates(cat, rn.cap, hints0, { suppliers: sups, origin, cn, sync, facts, ...(blocked ? { blocked } : {}), ...(stdMap ? { std: stdMap } : {}) });
      val = {
        top: R.top.map(rowKey), topScore: R.top.map((r) => r.score), all: R.all.map((r) => [rowKey(r), r.score]),
        dropped: R.dropped.length, rowflag: R.dropped.filter((x) => x.ruled.includes("rowflag")).map((x) => `${x.u.supplierId}|${x.e.key}|${CAT.keyOf(x.u.line || (x.u.lines?.rows || []).join(" "))}`),
      };
    } catch (e) { val = { error: String(e.message || e) }; }
    out[`${key}#${ri}`] = val; computed++;
    pending.push(JSON.stringify({ id, v: val }) + "\n");
    if (pending.length >= 10 || Date.now() - lastFlush >= 15000) flush();
  });
  if (computed > comp0) computedG++;
}
flush(); fs.closeSync(partFd);
fs.writeFileSync(OUT, JSON.stringify(out));
const secs = Math.round((Date.now() - t0) / 1000), errs = Object.values(out).filter((v) => v.error).length;
// Kiểu bot: nguồn chữ từng gói (gói lấy lại chữ bidhist, gói có "Yêu cầu khác"); kiểu cũ: meta y như trước.
const chu = MODE === "bot" ? { chu: { kieu: "bot", hsmtFetchedAt: hsmtAt, hsmttext: chuSrc.hsmttext, bidhistThay: chuSrc["bidhist-thay"], goiThay: chuThay, yeuCauKhac: chuExtra } } : {};
// Kiểu cỡ máy bot: số gói cỡ từ Phân tích / từ tên gói (có doc Phân tích mà không ghi công suất), gói không có doc Phân tích lấy lại cỡ
// bidhist (`goiThay`), gói tên lẫn Phân tích không nêu công suất (bot bỏ yêu cầu Sync tự động), gói nhiều lượt (kiểu bot).
if (SIZE === "bot") chu.coMay = { kieu: "bot", hsmtFetchedAt: hsmtAt, phanTich: coSrc["phan-tich"], theoTen: coSrc.ten, bidhistThay: coThay.length, goiThay: coThay, goiTheoTen: coTen, khongCongSuat: coKhongCs, nhieuLuot: coNhieu };
fs.writeFileSync(`${OUT}.meta.json`, JSON.stringify({ commit, bidhistFetchedAt: fetchedAt, goi: hist.length, ncc: sups.length, luot: Object.keys(out).length, luotLoi: errs, giay: secs, ...chu }, null, 1));
const peakKB = process.resourceUsage().maxRSS;   // KB trên Linux: đỉnh thật của tiến trình
rssNow();
fs.writeFileSync(`${OUT}.resume.json`, JSON.stringify({ chayTiep: resumes, luotLayLai: skipped, luotTinh: computed, lyDoBoPhanCu: partReason, giayLanNay: secs, rssDinhQuanSatMB: Math.round(rssMax / 1048576), rssDinhMB: Math.round(peakKB / 1024) }, null, 1));
fs.rmSync(PART, { force: true });
console.error("xong", Object.keys(out).length, `${secs} s (tính ${computed}, lấy lại từ phần cũ ${skipped}); RAM đỉnh: ${mb(Math.max(rssMax, peakKB * 1024))} (quan sát RSS ${mb(rssMax)}, maxRSS ${mb(peakKB * 1024)})`);

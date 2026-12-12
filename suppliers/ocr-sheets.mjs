// Đọc tờ thông số PDF LÀ ẢNH của MỘT tổ máy (nhãn | giá trị, khung tờ cố định) bằng Tesseract trên máy (cao-keypower, Khoa
// 12/12/2026: "ưu tiên tờ PDF của NCC"; điều phối: OCR tại chỗ, không gửi ra ngoài, không lưu PDF).
//   import { readSheet, judge, rowsOf } from "./ocr-sheets.mjs"
// Cách đọc (TEMPLATES: mỗi khung tờ một mục; bảng của khung có lưới cố định, vị trí tính theo tỉ lệ khổ trang):
//  1. pdftoppm 300 dpi xám, cắt ô nhãn và ô giá trị của từng dòng theo lưới. Nhãn đọc được phải là một nhãn của khung
//     (lệch tối đa 15 % số chữ); dòng có nhãn khác thì bỏ, không đoán theo vị trí.
//  2. Ô giá trị đọc BỐN lượt (ba cỡ ảnh + một bản đen trắng). Nhận khi ít nhất ba lượt giống nhau, hoặc hai lượt giống nhau
//     mà không lượt nào đọc ra giá trị đúng dạng khác. Còn lại để trống.
//  3. Mỗi ô phải đúng dạng của nhãn (`form`), rồi qua các phép kiểm chéo (judge): so với trang web của chính máy đó
//     (model, kW / kVA, Hz, tiêu hao 100 %, động cơ), kW = 0,8 kVA, bore² × stroke × số xi lanh ↔ dung tích, thứ tự tiêu hao.
// Không sửa số: ô nào không qua thì bỏ và ghi lý do. Phần hãng bộ điều khiển của tờ (danh sách chọn) không đọc.
// CHƯA DÙNG ĐƯỢC CHO DỮ LIỆU (lượt thử 33 tờ 12/12/2026): có tờ vạch chia cột giá trị nằm lệch trái hơn khung (keypower p696,
// p629, p549, p330…) nên ô cắt mất CHỮ SỐ ĐẦU ("20M33" → "0M33", "2027/1800" → "027/1800") và mọi lượt đọc đều giống nhau, bỏ
// phiếu không bắt được. Phải dò vạch chia của từng tờ trước khi nhận số nào.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const run = promisify(execFile);
const TESSERACT = process.env.OCR_TESSERACT || ["C:\\Program Files\\Tesseract-OCR\\tesseract.exe", path.join(process.env.LOCALAPPDATA || "", "Programs", "Tesseract-OCR", "tesseract.exe")].find((p) => fs.existsSync(p)) || "tesseract";
const TESSDATA = process.env.OCR_TESSDATA || path.join(ROOT, "..", "..", ".genbid-tessdata-best");
const DPI = 300;

const N = "\\d+(?:\\.\\d+)?";
const re = (s) => new RegExp(`^(?:${s})$`, "i");
const NUM = re(N), PAIR = re(`${N}\\/${N}|N\\.?A\\.?`), SIZE = re("\\d{3,5}"), LPH = re(`${N}L\\/H`);
// Một nhãn: [khoá, chữ in trên tờ, đơn vị in ở cột riêng ("" = không có), dạng giá trị (đã bỏ dấu cách), tìm nhãn theo chữ].
const L = (key, label, form, unit = "") => ({ key, label, form, unit });
export const TEMPLATES = {
  keypower: {
    pages: [1, 2],
    // page; x = [trái, phải] ô nhãn; cols = các ô giá trị; y = mép trên dòng đầu, pitch = chiều cao dòng, n = số dòng của lưới.
    blocks: [
      { page: 1, x: [0.565, 0.79], cols: [[0.794, 0.956]], y: 0.1162, pitch: 0.0447, n: 1, rows: [L("model", "GENERATOR MODEL", re("[A-Z]{2,5}-?[A-Z]*\\d+[A-Z0-9]*"))] },
      { page: 1, x: [0.565, 0.719], cols: [[0.794, 0.956]], y: 0.1618, pitch: 0.03771, n: 12, rows: [
        L("power", "Power", null, "kW/kVA"),
        L("rpm", "Rated speed", re("1500|1800|3000|3600"), "r.p.m."), L("volt", "Available voltages", re("\\d{3,5}(?:[~\\-\\/]\\d{3,5})*"), "V"),
        L("hz", "Frequency", re("50|60"), "Hz"), L("phase", "Phase", re("[13]-PH")), L("pf", "Power factor", re("0\\.8|1(?:\\.0)?"), "Cosφ"),
        L("fuel", "Fuel cons 100%", NUM, "L/H")] },
      { page: 1, x: [0.578, 0.682], cols: [[0.735, 0.822], [0.838, 0.955]], y: 0.7543, pitch: 0.034, n: 5, rows: [
        L("length", "Length (L)", SIZE, "mm"), L("width", "Width (W)", SIZE, "mm"), L("height", "Height (H)", SIZE, "mm"),
        L("weight", "Dry weight", SIZE, "kg"), L("tank", "Fuel tank", re("\\d{2,5}"), "L")] },
      { page: 2, x: [0.05, 0.278], y: 0.1721, pitch: 0.02489, n: 13, cols: [[0.284, 0.476]], rows: [
        L("engine", "Engine model", re("[A-Z0-9][A-Z0-9\\-\\/().]{2,}")), L("cyl", "Number of cylinders", re("\\d{1,2}")),
        L("layout", "Cylinder arrangement", re("[A-Z°0-9,\\- ]{2,}")), L("cycle", "Cycle", re("(?:[24]|two|four)-?strokes?")), L("asp", "Aspiration", re("[A-Z,\\-\\/& ]{6,}")),
        L("bore", "Bore x Stroke", re(`${N}[*x×]${N}mm`)), L("disp", "Displacement", re(`${N}L`)), L("compr", "Compression ratio", re("\\d{2}(?:\\.\\d+)?:1")),
        L("engPrime", "Prime power/Speed", re(`${N}\\/(?:1500|1800)\\(kW\\/rpm\\)`)), L("engStandby", "Standby power/Speed", re(`${N}\\/(?:1500|1800)\\(kW\\/rpm\\)`)),
        L("gov", "Speed governor", re("[A-Z][A-Z\\-\\/ ]{2,}"))] },
      { page: 2, x: [0.528, 0.755], y: 0.1721, pitch: 0.02489, n: 13, cols: [[0.764, 0.956]], rows: [
        L("oil", "Total lubrication system capacity", re(`${N}L`)), L("coolant", "Coolant capacity (with radiator)", re(`${N}L`)),
        L("start", "Start type", re("[A-Z ]{4,}")), L("fuelEsp", "Consumption @ 100% load ESP", LPH), L("fuel100", "Consumption @ 100% load PRP", LPH),
        L("fuel75", "Consumption @ 75% load PRP", LPH), L("fuel50", "Consumption @ 50% load PRP", LPH)] },
      { page: 2, x: [0.05, 0.278], y: 0.74, pitch: 0.0248, n: 3, cols: [[0.29, 0.476]], rows: [L("excit", "Exciter type", re("[A-Z,\\- ]{6,}"))] },
      { page: 2, x: [0.528, 0.755], y: 0.74, pitch: 0.0248, n: 3, cols: [[0.768, 0.956]], rows: [L("insul", "Insulation grade", re("[BFH]")), L("ip", "Protection grade", re("IP\\d{2}"))] },
    ],
  },
};

// Ảnh PGM xám (P5) ↔ { w, h, d }.
function pgm(buf) {
  let p = 0; const tok = () => { while (/\s/.test(String.fromCharCode(buf[p]))) p++; if (buf[p] === 35) { while (buf[p] !== 10) p++; return tok(); } let s = ""; while (!/\s/.test(String.fromCharCode(buf[p]))) s += String.fromCharCode(buf[p++]); return s; };
  tok(); const w = +tok(), h = +tok(); tok(); p++;
  return { w, h, d: buf.subarray(p, p + w * h) };
}
const pgmFile = (f, im) => fs.writeFileSync(f, Buffer.concat([Buffer.from(`P5\n${im.w} ${im.h}\n255\n`), Buffer.from(im.d.buffer, im.d.byteOffset, im.d.length)]));
// Cắt một ô, phóng `k` lần (nội suy), chữ trắng trên nền tối thì đảo màu, nền kéo về trắng.
function cut(im, [x0, y0, x1, y1], k, how = "", sx = 1) {
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(im.w - 1, Math.round(x1)); y1 = Math.min(im.h - 1, Math.round(y1));
  const w = Math.floor((x1 - x0) * k * sx), h = Math.floor((y1 - y0) * k), d = new Uint8Array(w * h), hist = new Uint32Array(256);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x0 + x / k / sx, fy = y0 + y / k, ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, o = iy * im.w + ix;
    const v = (im.d[o] * (1 - ax) + im.d[o + 1] * ax) * (1 - ay) + (im.d[o + im.w] * (1 - ax) + im.d[o + im.w + 1] * ax) * ay;
    d[y * w + x] = v; hist[v | 0]++;
  }
  let bg = 0; for (let i = 1; i < 256; i++) if (hist[i] > hist[bg]) bg = i;
  const inv = bg < 150;
  for (let i = 0; i < d.length; i++) { const v = inv ? 255 - ((d[i] - bg) * 255) / (255 - bg) : (d[i] * 255) / bg; d[i] = how === "bw" ? (v < 150 ? 0 : 255) : Math.max(0, Math.min(255, v)); }
  if (how !== "bold") return { w, h, d };
  // Nét đậm thêm một điểm ảnh mỗi phía: chữ của tờ mảnh, Tesseract hay thêm / bớt ký tự.
  const e = new Uint8Array(d);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const o = y * w + x; e[o] = Math.min(d[o], d[o - 1], d[o + 1], d[o - w], d[o + w]); }
  return { w, h, d: e };
}
// Sát mực bốn phía (chừa 4 điểm): mọi ô cùng một lề trái, không thì Tesseract bỏ mất chữ đầu của ô thụt vào / lồi ra.
function trim({ w, h, d }) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y * w + x] < 140) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { w: 8, h: 30, d: new Uint8Array(240).fill(255) };
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(w - 1, x1 + 4); y1 = Math.min(h - 1, y1 + 4);
  const W = x1 - x0 + 1, H = y1 - y0 + 1, o = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) o.set(d.subarray((y0 + y) * w + x0, (y0 + y) * w + x0 + W), y * W);
  return { w: W, h: H, d: o };
}
const tess = async (img, psm) => {
  const { stdout } = await run(TESSERACT, [img, "stdout", "-l", "eng", "--oem", "1", "--psm", String(psm), "--dpi", String(DPI), ...(fs.existsSync(TESSDATA) ? ["--tessdata-dir", TESSDATA] : []), "-c", "tessedit_create_tsv=1"], { maxBuffer: 32 << 20, env: { ...process.env, OMP_THREAD_LIMIT: "1" } });
  return stdout.split(/\r?\n/).slice(1).map((l) => l.split("\t")).filter((c) => c[0] === "5" && c[11]?.trim()).map((c) => ({ x: +c[6], y: +c[7], w: +c[8], h: +c[9], line: c.slice(2, 5).join("."), t: c[11].trim() }));
};
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9%]/g, "");
// Khoảng cách sửa chữ (nhãn đọc lệch một hai chữ vẫn là nhãn đó; giá trị thì không bao giờ).
const dist = (a, b) => { let r = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = r[0]; r[0] = i; for (let j = 1; j <= b.length; j++) { const q = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return r[b.length]; };

// Xếp các ô thành một ảnh dọc, đọc một lần, trả chữ của từng ô (ô nhiều dòng nối bằng dấu cách).
async function readCells(cells, [k, how, sx = 1], dir, keep = null) {
  const parts = cells.map((c) => trim(cut(c.im, c.box, k, how, sx))), pad = Math.round(40 * k), w = Math.max(...parts.map((p) => p.w)) + 2 * pad;
  const h = parts.reduce((a, p) => a + p.h + pad, pad), big = { w, h, d: new Uint8Array(w * h).fill(255) };
  let y = pad; const at = parts.map((p) => { for (let r = 0; r < p.h; r++) big.d.set(p.d.subarray(r * p.w, (r + 1) * p.w), (y + r) * w + pad); const s = [y, y + p.h]; y += p.h + pad; return s; });
  const f = path.join(dir, `m${k}${how}${sx}.pgm`); pgmFile(f, big);
  if (keep && k === 1 && !how && sx === 1) fs.copyFileSync(f, path.join(keep, `cells-${cells.length}.pgm`));
  const ws = await tess(f, 6);
  return at.map(([a, b]) => { const ls = new Map(); for (const v of ws) if (v.y + v.h / 2 >= a - pad / 2 && v.y + v.h / 2 < b + pad / 2) (ls.get(v.line) || ls.set(v.line, []).get(v.line)).push(v); return [...ls.values()].sort((p, q) => p[0].y - q[0].y).map((l) => l.map((v) => v.t).join(" ")).join(" ").trim(); });
}
export const PASSES = process.env.OCR_PASSES ? JSON.parse(process.env.OCR_PASSES) : [[1, ""], [1, "", 0.85], [1.5, "", 0.7], [0.7, ""], [1, "bold"], [1.5, "bold"]];
// Các cột giá trị của một nhãn: "Power" của Keypower có hai ô PRP | ESP.
const colsOf = (row, block) => (row.key === "power" ? [[0.794, 0.874], [0.8755, 0.956]] : block.cols);
// Đọc một tờ: { fields: { khoá: [chữ ô | null, …] }, bad: { khoá: lý do }, raw: { khoá: [bốn lượt đọc] } }.
export async function readSheet(pdf, template, keep = null) {
  const T = TEMPLATES[template], dir = fs.mkdtempSync(path.join(os.tmpdir(), "ocr-sheet-"));
  try {
    const ims = {}, labels = [], cells = [], bad = {}, fields = {}, raw = {};
    for (const p of T.pages) {
      await run("pdftoppm", ["-r", String(DPI), "-gray", "-singlefile", "-f", String(p), "-l", String(p), pdf, path.join(dir, `p${p}`)]);
      ims[p] = pgm(fs.readFileSync(path.join(dir, `p${p}.pgm`)));
      // Ảnh cắt từng khối bảng (để nhìn mắt), không cắt nguyên trang.
      if (keep) for (const [j, b] of T.blocks.entries()) if (b.page === p) {
        const im = ims[p], x0 = Math.round((b.x[0] - 0.02) * im.w), y0 = Math.round((b.y - 0.01) * im.h), x1 = Math.round(Math.min(0.99, Math.max(...b.cols.flat()) + 0.02) * im.w), y1 = Math.round((b.y + b.n * b.pitch + 0.01) * im.h);
        await run("pdftoppm", ["-r", String(DPI), "-gray", "-png", "-singlefile", "-f", String(p), "-l", String(p), "-x", String(x0), "-y", String(y0), "-W", String(x1 - x0), "-H", String(y1 - y0), pdf, path.join(keep, `b${j}-p${p}-x${x0}-y${y0}`)]);
      }
    }
    const box = (b, i, [l, r]) => { const im = ims[b.page]; return [l * im.w + 3, (b.y + i * b.pitch) * im.h + 5, r * im.w - 3, (b.y + (i + 1) * b.pitch) * im.h - 4]; };
    for (const b of T.blocks) for (let i = 0; i < b.n; i++) labels.push({ b, i, im: ims[b.page], box: box(b, i, b.x) });
    (await readCells(labels, [1, ""], dir)).forEach((t, j) => { labels[j].t = t; });
    for (const b of T.blocks) for (const row of b.rows) {
      const want = plain(row.label), hit = labels.filter((l) => l.b === b).map((l) => ({ l, d: dist(plain(l.t), want) })).sort((x, y) => x.d - y.d);
      if (hit[0].d > Math.max(1, want.length * 0.15) || (hit[1] && hit[1].d === hit[0].d)) { bad[row.key] = `không thấy nhãn (${hit[0].l.t})`; continue; }
      colsOf(row, b).forEach((c, i) => cells.push({ key: row.key, i, form: row.key === "power" ? PAIR : row.form, im: ims[b.page], box: box(b, hit[0].l.i, c) }));
    }
    if (cells.length) {
      const passes = await Promise.all(PASSES.map((p) => readCells(cells, p, dir, keep))), s = (x) => x.replace(/\s+/g, "");
      cells.forEach((c, j) => {
        const all = passes.map((p) => p[j]), good = all.filter((x) => c.form.test(s(x)) || c.form.test(x)), votes = new Map();
        for (const x of good) votes.set(s(x), [...(votes.get(s(x)) || []), x]);
        const top = [...votes.values()].sort((a, b) => b.length - a.length)[0];
        const ok = top && (top.length >= 3 || (top.length === 2 && votes.size === 1));
        (raw[c.key] ||= [])[c.i] = all;
        (fields[c.key] ||= [])[c.i] = ok ? top[0] : null;
        if (!ok) bad[`${c.key}${c.i ? "#2" : ""}`] = all.every((x) => /^N\.?\/?A\.?$|^TB[DA]$/i.test(s(x))) ? "tờ ghi " + all[0] : `không đủ phiếu: ${[...new Set(all)].map((x) => `"${x}"`).join(" ")}`;
      });
    }
    return { fields, bad, raw };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

const n1 = (s) => { const m = String(s ?? "").match(/\d+(?:\.\d+)?/); return m ? Number(m[0]) : null; };
const same = (a, b) => a != null && b != null && String(a).toUpperCase().replace(/[^A-Z0-9/]/g, "") === String(b).toUpperCase().replace(/[^A-Z0-9/]/g, "");
// "N.A" / "NA" là không có công suất ở mức đó.
const pairOf = (s) => { const t = String(s ?? "").replace(/\s+/g, ""); if (/^N\.?A\.?$/i.test(t)) return "NA"; const m = t.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/); return m ? `${Number(m[1])}/${Number(m[2])}` : null; };
// So tờ với trang web của chính máy đó. ok = mọi trường định danh khớp; `keep` = trường được nhận; `drop` = trường bỏ + lý do.
export function judge(sheet, web) {
  const f = sheet.fields, one = (k) => f[k]?.[0] ?? null, drop = { ...sheet.bad }, off = [];
  const must = [["model", same(one("model"), web.model)], ["prime", pairOf(f.power?.[0]) != null && pairOf(f.power?.[0]) === pairOf(web.prime)], ["standby", pairOf(f.power?.[1]) != null && pairOf(f.power?.[1]) === pairOf(web.standby)],
    ["hz", n1(one("hz")) != null && n1(one("hz")) === n1(web.hz)], ["engine", same(one("engine"), web.engine)], ["fuel", n1(web.fuel) == null || (n1(one("fuel")) != null && n1(one("fuel")) === n1(web.fuel))]];
  const got = { model: one("model"), prime: f.power?.[0], standby: f.power?.[1], hz: one("hz"), engine: one("engine"), fuel: one("fuel") };
  for (const [k, ok] of must) if (!ok) off.push({ key: k, sheet: got[k] ?? null, web: web[k] ?? null, why: got[k] == null ? drop[k] || drop[k === "standby" ? "power#2" : k === "prime" ? "power" : k] || "không đọc được" : "khác trang web" });
  const keep = {}; for (const [k, v] of Object.entries(f)) if (v.some((x) => x != null)) keep[k] = v;
  const no = (k, why) => { if (keep[k]) { delete keep[k]; drop[k] = why; } };
  // Tốc độ phải đúng tần số (4 cực: 50 Hz 1500, 60 Hz 1800; 2 cực gấp đôi).
  const hz = n1(web.hz), rpm = n1(one("rpm")); if (rpm && hz && rpm !== hz * 30 && rpm !== hz * 60) no("rpm", `${rpm} v/p không hợp ${hz} Hz`);
  for (const k of ["engPrime", "engStandby"]) { const m = String(one(k) ?? "").match(/\/\s*(\d{4})/); if (m && rpm && Number(m[1]) !== rpm) no(k, "tốc độ khác dòng Rated speed"); }
  // Công suất động cơ phải lớn hơn công suất điện cùng mức (và không quá 1,6 lần); dự phòng không nhỏ hơn liên tục.
  for (const [k, p] of [["engPrime", web.prime], ["engStandby", web.standby]]) { const e = n1(one(k)), kw = pairOf(p) === "NA" ? null : n1(p); if (e && kw && (e < kw || e > kw * 1.6 + 3)) no(k, `${e} kWm không hợp ${kw} kWe`); }
  if (keep.engPrime && keep.engStandby && n1(one("engStandby")) < n1(one("engPrime"))) { no("engPrime", "lớn hơn công suất dự phòng"); no("engStandby", "nhỏ hơn công suất liên tục"); }
  // Đường kính × hành trình × số xi lanh ↔ dung tích (5 %, như SN.selfCheck): lệch thì bỏ cả ba.
  const b = String(one("bore") ?? "").replace(/\s+/g, "").match(/^(\d+(?:\.\d+)?)\D(\d+(?:\.\d+)?)mm$/i), cyl = n1(one("cyl")), disp = n1(one("disp"));
  const geo = b && cyl && disp ? (Math.PI / 4) * b[1] ** 2 * b[2] * cyl / 1e6 : null;
  if (geo != null && Math.abs(geo / disp - 1) > 0.05) for (const k of ["bore", "cyl", "disp"]) no(k, `xi lanh × đường kính × hành trình = ${geo.toFixed(2)} L, tờ ghi ${disp} L`);
  if (geo == null) for (const k of ["bore", "cyl", "disp"]) no(k, "thiếu một trong ba số nên không kiểm được");
  const cr = n1(one("compr")); if (cr && (cr < 10 || cr > 25)) no("compr", "ngoài 10–25");
  // Tiêu hao: 100 % bằng dòng "Fuel cons 100%"; ESP > 100 % > 75 % > 50 %, tỉ lệ hợp lý.
  const F = n1(web.fuel) ?? n1(one("fuel")), r = (k, lo, hi) => { const v = n1(one(k)); if (v && (!F || v < F * lo || v > F * hi)) no(k, F ? `${v} L/h không hợp ${F} L/h ở 100 %` : "không có số 100 % để kiểm"); };
  r("fuel100", 1, 1); r("fuelEsp", 1, 1.3); r("fuel75", 0.6, 0.95); r("fuel50", 0.35, 0.75);
  if (keep.fuel75 && keep.fuel50 && n1(one("fuel50")) >= n1(one("fuel75"))) { no("fuel75", "không lớn hơn mức 50 %"); no("fuel50", "không nhỏ hơn mức 75 %"); }
  // Kích thước: dài ≥ rộng; bản có vỏ không nhỏ / nhẹ hơn bản trần. Hai cột là một cặp: thiếu một thì bỏ cả dòng.
  for (const k of ["length", "width", "height", "weight", "tank"]) if (keep[k] && keep[k].some((x) => x == null)) no(k, `chỉ đọc được một cột: ${sheet.raw?.[k]?.map((x) => x[1]).join(" | ")}`);
  for (const k of ["length", "width", "height", "weight"]) if (keep[k] && n1(keep[k][1]) < n1(keep[k][0])) no(k, "bản có vỏ nhỏ hơn bản trần");
  if (keep.length && keep.width && keep.length.some((v, i) => n1(v) < n1(keep.width[i]))) { no("length", "dài nhỏ hơn rộng"); no("width", "rộng lớn hơn dài"); }
  return { ok: !off.length, off, keep, drop };
}
// Số trên trang web của chính máy (Keypower: "Model: …", "Prime Power (kW/kVA): 900/1125"…), chỉ phần trước "Related Products".
export function webOf(html) {
  const text = html.split(/Related\s+Products/i)[0].replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<br\s*\/?>|<\/(?:p|div|li|tr|td|h\d)>/gi, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/[​ ]/g, " ");
  const lines = text.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const at = (re) => { for (const l of lines) { const m = l.match(re); if (m) return m[1].trim(); } return null; };
  return {
    model: at(/^Model\s*:\s*(\S+)/i), prime: at(/^Prime Power\s*\(kW\/kVA\)\s*:\s*(.+)$/i), standby: at(/^Standby Power\s*\(kW\/kVA\)\s*:\s*(.+)$/i),
    hz: at(/^Frequency\s*:\s*(\d+)\s*Hz/i), fuel: at(/^Fuel cons(?:umption)? 100\s*%\s*\(L\/H\)\s*:\s*(\S+)/i), engine: at(/^Engine Model\s*:\s*(\S+)/i), ip: at(/^Protection grade\s*:\s*(\S+)/i),
    title: (html.match(/<title>([^<]*)<\/title>/i) || [])[1]?.trim() ?? null,
  };
}
// Các dòng lưu của tờ: nhãn như in trên tờ, đơn vị ở cột riêng như tờ.
export function rowsOf(keep, template) {
  const out = [];
  for (const b of TEMPLATES[template].blocks) for (const r of b.rows) {
    const v = keep[r.key]; if (!v) continue;
    if (r.key === "power") { out.push(`| Prime Power (PRP) (kW/kVA) | ${v[0]}`, `| Standby Power (ESP) (kW/kVA) | ${v[1]}`); continue; }
    out.push(`| ${r.label}${r.unit ? ` | ${r.unit}` : ""} | ${v.join(" | ")}`);
  }
  return out;
}

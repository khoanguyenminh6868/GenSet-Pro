// Đọc tờ thông số PDF LÀ ẢNH của MỘT tổ máy (nhãn | giá trị, khung tờ cố định) bằng Tesseract trên máy (cao-keypower, Khoa
// 12/12/2026: "ưu tiên tờ PDF của NCC"; điều phối: OCR tại chỗ, không gửi ra ngoài, không lưu PDF).
//   import { readSheet, judge, rowsOf } from "./ocr-sheets.mjs"
// Cách đọc (TEMPLATES: mỗi khung tờ một mục; vị trí khối bảng tính theo tỉ lệ khổ trang, chỉ để tìm khối):
//  1. pdftoppm 300 dpi xám. DÒ LƯỚI CỦA TỪNG TỜ (gridOf): bảng Keypower tô nền xám xen kẽ, hàng cách nhau bằng đường trắng
//     ngang, cột cách nhau bằng đường trắng dọc. Dải nền xám = một hàng; đường trắng hẹp chạy suốt các dải = vạch chia cột.
//     Ô giá trị lấy từ vạch chia THẬT gần mép khung nhất (khung chỉ để chọn vạch); khối có lưới mà không thấy vạch thì bỏ cả
//     khối. Lượt thử 12/12 có tờ vạch chia lệch trái tới 2 % khổ trang (p696, p549, p330, p629) làm ô cắt theo khung mất chữ
//     số đầu ("20M33" → "0M33") mà mọi lượt đọc giống nhau.
//  2. Nhãn đọc được phải là một nhãn của khung (lệch tối đa 15 % số chữ); hàng có nhãn khác thì bỏ, không đoán theo vị trí.
//  3. Ô có mực chạm mép (inkTouches: cột / hàng điểm ảnh sát mép ô có mực) là ô bị cắt → để trống, không đọc.
//  4. Ô giá trị đọc SÁU lượt (cỡ ảnh, giãn ngang, nét đậm). Nhận khi ít nhất ba lượt giống nhau, hoặc hai lượt giống nhau mà
//     không lượt nào đọc ra giá trị đúng dạng khác. Còn lại để trống.
//  5. Mỗi ô phải đúng dạng của nhãn (`form`), rồi qua các phép kiểm chéo (judge): so với trang web của chính máy đó
//     (model, kW / kVA, Hz, tiêu hao 100 %, động cơ), bore² × stroke × số xi lanh ↔ dung tích, thứ tự tiêu hao.
// Không sửa số: ô nào không qua thì bỏ và ghi lý do. Phần hãng bộ điều khiển của tờ (danh sách chọn) không đọc.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import zlib from "node:zlib";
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
// Khung tờ theo NCC: suppliers/sheet-templates/<ncc>.json (dùng lại cho NCC khác: khung khối, nhãn, dạng giá trị, cách tìm trang
// máy / link PDF / số web). Dạng giá trị là regex dạng chuỗi; tên trong `forms` dùng lại được; {N} = số.
export function compileTemplate(t) {
  const sub = (s) => s.replace(/\{N\}/g, N), forms = Object.fromEntries(Object.entries(t.forms ?? {}).map(([k, v]) => [k, sub(v)]));
  const form = (f) => re(forms[f] ?? sub(f));
  return { ...t, blocks: t.blocks.map((b) => ({ ...b, rows: b.rows.map((r) => ({ unit: "", ...r, form: form(r.form) })) })) };
}
const TPL_DIR = path.join(ROOT, "sheet-templates");
export const TEMPLATES = Object.fromEntries(fs.readdirSync(TPL_DIR).filter((f) => f.endsWith(".json")).map((f) => [path.basename(f, ".json"), compileTemplate(JSON.parse(fs.readFileSync(path.join(TPL_DIR, f), "utf8")))]));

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
const tess = async (img, psm, only = "") => {
  const { stdout } = await run(TESSERACT, [img, "stdout", "-l", "eng", "--oem", "1", "--psm", String(psm), "--dpi", String(DPI), ...(only ? ["-c", `tessedit_char_whitelist=${only}`] : []), ...(fs.existsSync(TESSDATA) ? ["--tessdata-dir", TESSDATA] : []), "-c", "tessedit_create_tsv=1"], { maxBuffer: 32 << 20, env: { ...process.env, OMP_THREAD_LIMIT: "1" } });
  return stdout.split(/\r?\n/).slice(1).map((l) => l.split("\t")).filter((c) => c[0] === "5" && c[11]?.trim()).map((c) => ({ x: +c[6], y: +c[7], w: +c[8], h: +c[9], line: c.slice(2, 5).join("."), t: c[11].trim() }));
};
export const plain = (s) => s.toLowerCase().replace(/[^a-z0-9%]/g, "");
// Khoảng cách sửa chữ (nhãn đọc lệch một hai chữ vẫn là nhãn đó; giá trị thì không bao giờ).
export const dist = (a, b) => { let r = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = r[0]; r[0] = i; for (let j = 1; j <= b.length; j++) { const q = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return r[b.length]; };

// Xếp các ô thành một ảnh dọc, đọc một lần, trả chữ của từng ô (ô nhiều dòng nối bằng dấu cách).
// Một lượt: [phóng k lần, kiểu ("" | "bw" | "bold"), giãn ngang, chỉ nhận các ký tự (tuỳ chọn)].
async function readCells(cells, [k, how, sx = 1, only = ""], dir) {
  const parts = cells.map((c) => trim(cut(c.im, c.box, k, how, sx))), pad = Math.round(40 * k), w = Math.max(...parts.map((p) => p.w)) + 2 * pad;
  const h = parts.reduce((a, p) => a + p.h + pad, pad), big = { w, h, d: new Uint8Array(w * h).fill(255) };
  let y = pad; const at = parts.map((p) => { for (let r = 0; r < p.h; r++) big.d.set(p.d.subarray(r * p.w, (r + 1) * p.w), (y + r) * w + pad); const s = [y, y + p.h]; y += p.h + pad; return s; });
  const f = path.join(dir, `m${k}${how}${sx}${only ? "w" : ""}.pgm`); pgmFile(f, big);
  const ws = await tess(f, 6, only);
  return at.map(([a, b]) => { const ls = new Map(); for (const v of ws) if (v.y + v.h / 2 >= a - pad / 2 && v.y + v.h / 2 < b + pad / 2) (ls.get(v.line) || ls.set(v.line, []).get(v.line)).push(v); return [...ls.values()].sort((p, q) => p[0].y - q[0].y).map((l) => l.map((v) => v.t).join(" ")).join(" ").trim(); });
}
export const PASSES = process.env.OCR_PASSES ? JSON.parse(process.env.OCR_PASSES) : [[1, ""], [1, "", 0.85], [1.5, "", 0.7], [0.7, ""], [1, "bold"], [1.5, "bold"]];
// Trung vị của các giá trị 0..255 (đếm tần suất).
const median = (vals) => { const h = new Uint32Array(256); let n = 0; for (const v of vals) { h[v]++; n++; } let c = 0; for (let i = 0; i < 256; i++) { c += h[i]; if (c * 2 >= n) return i; } return 255; };
const runsOf = (ok) => { const out = []; ok.forEach((v, i) => { if (!v) return; const r = out[out.length - 1]; if (r && r[1] === i - 1) r[1] = i; else out.push([i, i]); }); return out; };
// Tông của bảng. Sáng (Keypower: nền hàng xám 239 / 221 xen kẽ, đường kẻ trắng ≥ 246, mực đen < 140); tối (hàng tiêu đề
// "GENERATOR MODEL": nền 125, vạch chia 196..233 tuỳ tờ, chữ trắng; hàng điểm ảnh qua nét chữ có trung vị tới ~183).
const TONES = {
  light: { kind: (v) => (v >= 232 && v < 244 ? 1 : v > 200 && v < 232 ? 2 : 0), line: (v) => v >= 246, ink: (v) => v < 140 },
  dark: { kind: (v) => (v > 100 && v < 190 ? 1 : 0), line: (v) => v >= 190, ink: (v) => v > 200 },
};
const toneOf = (b) => TONES[b.dark ? "dark" : "light"];
// Dò lưới của một khối trên ảnh trang: { bands: [[y0, y1]] (dải cùng một nền = một hàng), lines: [[x0, x1]] (vạch chia dọc:
// đường sáng hẹp ≤ 12 điểm ảnh chạy suốt các dải), left, right (mép trái / phải phần nền) } theo điểm ảnh, hoặc null khi không
// thấy dải nào. Vùng dò: khung của khối nới nửa hàng trên / dưới và 3 % hai bên.
export function gridOf(im, b) {
  const t = toneOf(b), X0 = Math.max(0, Math.round((b.x[0] - 0.03) * im.w)), X1 = Math.min(im.w - 1, Math.round((Math.max(...b.cols.flat(), ...(b.rows.flatMap((r) => r.cols?.flat() ?? []))) + 0.03) * im.w));
  const Y0 = Math.max(0, Math.round((b.y - b.pitch / 2) * im.h)), Y1 = Math.min(im.h - 1, Math.round((b.y + (b.n + 0.5) * b.pitch) * im.h));
  const kinds = [];
  for (let y = Y0; y <= Y1; y++) { const v = []; for (let x = X0; x <= X1; x += 2) v.push(im.d[y * im.w + x]); kinds.push(t.kind(median(v))); }
  // Dải = các hàng điểm ảnh liền nhau cùng một loại nền (hai hàng kề nhau khác tông nền hoặc cách nhau bởi đường trắng). Khe
  // ≤ 4 điểm ảnh giữa hai đoạn cùng loại là nét chữ chạy ngang (chữ trắng đậm của hàng tối), không phải đường kẻ: nối lại.
  const bands = [], minH = 0.4 * b.pitch * im.h;
  for (let y = 0; y < kinds.length; y++) { if (!kinds[y]) continue; const r = bands[bands.length - 1]; if (r && r.k === kinds[y] && r[1] >= y - 5) r[1] = y; else bands.push(Object.assign([y, y], { k: kinds[y] })); }
  const ok = bands.filter(([a, c]) => c - a + 1 >= minH).map(([a, c]) => [a + Y0, c + Y0]);
  if (!ok.length) return null;
  const g = { X0, X1, tone: t, bands: ok };
  Object.assign(g, linesIn(im, g, ok));
  return g;
}
// Vạch chia dọc và mép nền trong các dải cho trước (cả khối, hoặc riêng một hàng: vạch chia PRP | ESP chỉ có ở hàng Power).
export function linesIn(im, g, bands) {
  const colMed = [];
  for (let x = g.X0; x <= g.X1; x++) { const v = []; for (const [a, c] of bands) for (let y = a + 2; y <= c - 2; y += 3) v.push(im.d[y * im.w + x]); colMed.push(median(v)); }
  const lines = runsOf(colMed.map(g.tone.line)).filter(([a, c]) => c - a + 1 <= 12).map(([a, c]) => [a + g.X0, c + g.X0]);
  const bg = runsOf(colMed.map((v) => g.tone.kind(v) > 0));
  return { lines, left: bg.length ? bg[0][0] + g.X0 : null, right: bg.length ? bg[bg.length - 1][1] + g.X0 : null };
}
// Cột thật của một ô theo khung [l, r] (tỉ lệ khổ): mép trái là vạch chia gần l nhất (trong 3,5 % bên trái tới 1,2 % bên phải),
// mép phải là vạch chia hoặc mép nền gần r nhất (± 3 %). Khối có lưới mà thiếu vạch → null (không đọc theo khung).
export function colOf(g, w, [l, r], grid = true) {
  const L = l * w, R = r * w, mid = ([a, c]) => (a + c) / 2;
  const lv = g.lines.filter((ln) => mid(ln) >= L - 0.035 * w && mid(ln) <= L + 0.012 * w).sort((p, q) => Math.abs(mid(p) - L) - Math.abs(mid(q) - L))[0];
  const rv = [...g.lines.map((ln) => ({ at: ln[0], m: mid(ln) })), ...(g.right != null ? [{ at: g.right + 1, m: g.right + 1 }] : [])]
    .filter((c) => Math.abs(c.m - R) <= 0.03 * w && c.m > (lv ? lv[1] : L) + 0.02 * w).sort((p, q) => Math.abs(p.m - R) - Math.abs(q.m - R))[0];
  if (grid && (!lv || !rv)) return null;
  return [lv ? lv[1] + 2 : L + 3, rv ? rv.at - 2 : R - 3];
}
// Ô bị cắt: có mực ở hai cột / hai hàng điểm ảnh sát mép ô (chữ chạy qua mép).
export function inkTouches(im, [x0, y0, x1, y1], tone = TONES.light) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const ink = (x, y) => tone.ink(im.d[y * im.w + x]);
  for (let y = y0; y <= y1; y++) for (const x of [x0, x0 + 1, x1 - 1, x1]) if (ink(x, y)) return x <= x0 + 1 ? "trái" : "phải";
  for (let x = x0; x <= x1; x++) for (const y of [y0, y0 + 1, y1 - 1, y1]) if (ink(x, y)) return y <= y0 + 1 ? "trên" : "dưới";
  return null;
}
// Số nét chữ (vùng mực liền nhau, nối 8 hướng, ≥ 3 điểm ảnh) trong ô.
export const glyphs = (im, box, tone = TONES.light) => blobs(im, box, tone).length;
// Các vùng mực (≥ 3 điểm ảnh) của ô: { x0, y0, x1, y1, px: [[x, y]…] } theo toạ độ trong ô, xếp trái → phải.
export function blobs(im, [x0, y0, x1, y1], tone = TONES.light) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, seen = new Uint8Array(w * h), ink = (x, y) => tone.ink(im.d[(y0 + y) * im.w + x0 + x]);
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (seen[y * w + x] || !ink(x, y)) continue;
    const st = [[x, y]], px = []; seen[y * w + x] = 1;
    while (st.length) {
      const [cx, cy] = st.pop(); px.push([cx, cy]);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[ny * w + nx] || !ink(nx, ny)) continue;
        seen[ny * w + nx] = 1; st.push([nx, ny]);
      }
    }
    if (px.length >= 3) out.push({ x0: Math.min(...px.map((p) => p[0])), x1: Math.max(...px.map((p) => p[0])), y0: Math.min(...px.map((p) => p[1])), y1: Math.max(...px.map((p) => p[1])), px });
  }
  return out.sort((a, b) => a.x0 - b.x0);
}
// Ký hiệu đầu ô có gạch dưới (≤ ≥ ±) mà mô hình không có (đọc "<5%", "25%", "<+1.0%"): xác định bằng hình nét trong ảnh.
// Cột ký hiệu = các vùng mực chồng nhau theo chiều ngang; ký hiệu có gạch = đúng hai vùng, vùng dưới là gạch ngang dẹt (cao ≤
// ¼ rộng) nằm dưới hẳn vùng trên. Vùng trên: "<" khi điểm mực trái nhất ở giữa chiều cao, ">" khi ở trên + dưới, "+" khi có
// nét dọc và nét ngang cắt nhau ở giữa (cột giữa và hàng giữa đều có mực suốt ≥ 60 %). Trả chuỗi ký hiệu của các cột đầu
// trước chữ số đầu tiên + số vùng mực còn lại (so với số nét chữ phần sau: "≥" đọc thành "2" thì "25%" thừa một nét), hoặc null
// khi một cột không đúng hình nào.
export function barredSymbols(im, box, tone = TONES.light, n = 2) {
  const bl = blobs(im, box, tone), cols = [];
  for (const b of bl) { const c = cols.find((c) => b.x0 <= c.x1 && b.x1 >= c.x0); if (c) { c.b.push(b); c.x0 = Math.min(c.x0, b.x0); c.x1 = Math.max(c.x1, b.x1); } else cols.push({ x0: b.x0, x1: b.x1, b: [b] }); }
  cols.sort((a, b) => a.x0 - b.x0);
  let s = "";
  for (const c of cols.slice(0, n)) {
    if (c.b.length !== 2) break;
    const [up, bar] = [...c.b].sort((a, b) => a.y0 - b.y0), bw = bar.x1 - bar.x0 + 1, bh = bar.y1 - bar.y0 + 1;
    const H = up.y1 - up.y0 + 1, W = up.x1 - up.x0 + 1;
    // Gạch: nét mảnh (ngang, hoặc xiên như ⩽ ⩾ của phông Keypower), rộng gần bằng vùng trên, xuống thấp hơn vùng trên.
    if (!(bar.y1 > up.y1 + 1 && bw >= 0.6 * W && (bh * 4 <= bw || bar.px.length <= 0.5 * bw * bh))) return null;
    const left = up.px.filter((p) => p[0] <= up.x0 + 1).map((p) => (p[1] - up.y0) / H);
    const midCol = up.px.filter((p) => Math.abs(p[0] - (up.x0 + up.x1) / 2) <= 1), midRow = up.px.filter((p) => Math.abs(p[1] - (up.y0 + up.y1) / 2) <= 1);
    if (new Set(midCol.map((p) => p[1])).size >= 0.6 * H && new Set(midRow.map((p) => p[0])).size >= 0.6 * W) s += "±";
    else if (left.length && left.every((v) => v > 0.3 && v < 0.7)) s += "≤";
    else if (left.length && left.some((v) => v < 0.25) && left.some((v) => v > 0.75)) s += "≥";
    else return null;
  }
  return { s, rest: bl.length - 2 * [...s].length };
}
// Số nét chữ mà chữ đọc ra phải có: mỗi ký tự một nét, trừ i j : ; = " (hai nét) và % (ba nét); dấu cách không tính.
const EXTRA = { i: 2, j: 2, ":": 2, ";": 2, "=": 2, '"': 2, "%": 3, "≤": 2, "≥": 2, "±": 2, "®": 2 };
export const glyphsOf = (s) => [...String(s)].reduce((a, c) => a + (/\s/.test(c) ? 0 : EXTRA[c] ?? 1), 0);
// Ô nhận được mà số nét chữ không hợp số ký tự: nhiều nét hơn = bộ đọc bỏ sót ký tự (lượt 12/12: 5 ô "4.5 L" đọc "45L", mọi
// lượt giống nhau, chỉ phép kiểm này bắt được); ít nét hơn ở chữ ≤ 3 ký tự = đọc thêm ký tự ("V" → "Vv"). Chữ dài ít nét hơn
// là chữ dính nhau (kerning "tr", "ff"), bỏ qua.
export function glyphMismatch(n, text) {
  const e = glyphsOf(text), len = String(text).replace(/\s/g, "").length;
  return n > e || (n < e && len <= 3) ? `ô có ${n} nét chữ, chữ đọc "${text}" cần ${e}` : null;
}
const colsOf = (row, block) => row.cols ?? block.cols;
// Dấu cách giữa hai chữ số ("22,2" đọc thành "22 2", "8.5" thành "8 5": dấu thập phân mờ không thành vùng mực, Tesseract để
// dấu cách; soát #1483 C2): lượt đọc như vậy KHÔNG BAO GIỜ được nhận, nhưng vẫn là một phiếu khác (chặn giá trị kia như mọi
// phiếu lệch). Trước đây khoá phiếu bỏ mọi dấu cách nên "22 2" cùng phiếu với "222". Trừ ô có `spaced` (mã động cơ Scania
// "DC13 071A 02-02": dấu cách là của tờ, mã còn phải trùng web từng ký tự).
export const gapped = (x) => /\d\s+\d/.test(x);
// Phiếu của các lượt đọc một ô: Map khoá → [chữ đọc]. `sym`: chỉ phần sau ký hiệu; `upper`: không phân biệt hoa thường.
// `numVote` (engPrime / engStandby, điều phối 13/12/2026 câu 5): bỏ phiếu theo PHẦN SỐ "kW/rpm" — bỏ khoảng trắng, phần đơn vị
// "(kW/rpm)" không phân biệt hoa thường (OCR đọc lúc "kW" lúc "KW": 282 ô không đủ phiếu lượt 1–13, 144 ô chỉ vì hoa thường);
// lưu chuẩn "N/rpm (kW/rpm)". Phần số vẫn phải khớp từng chữ số; ngưỡng phiếu (`winnerOf`) giữ nguyên.
export const ENG_UNIT = /^(\d+(?:\.\d+)?)\/(\d{4})\(kw\/rpm\)$/i;
export const numVoteKey = (x) => { const m = String(x).replace(/\s+/g, "").match(ENG_UNIT); return m ? `${m[1]}/${m[2]} (kW/rpm)` : null; };
export function votesOf(all, row) {
  const s = (x) => x.replace(/\s+/g, ""), tail = (x) => row.sym ? x.replace(/^[^\d]*/, "") : row.upper ? x.toUpperCase() : x;
  const key = (x) => (row.numVote && numVoteKey(x)) || (!row.spaced && gapped(x) ? x.replace(/\s+/g, " ") : s(x)), votes = new Map();
  for (const x of all.map((x) => tail(x ?? "")).filter((x) => row.form.test(s(x)) || row.form.test(x))) votes.set(key(x), [...(votes.get(key(x)) || []), x]);
  return votes;
}
// Nhận: ≥ 3 lượt giống nhau và không giá trị đúng dạng nào khác có ≥ 2 lượt; hoặc 2 lượt giống nhau, không giá trị khác. Giá trị
// thắng mà có dấu cách giữa hai chữ số thì không nhận.
export function winnerOf(votes, row) {
  const [top, second] = [...votes.values()].sort((a, b) => b.length - a.length);
  const ok = top && ((top.length >= 3 && !(second?.length >= 2)) || (top.length === 2 && votes.size === 1)) && (row.spaced || !gapped(top[0]));
  return ok ? (row.numVote && numVoteKey(top[0])) || top[0] : null;
}
// --revote: bỏ phiếu lại từ `sheet.raw` cho các hàng `numVote`, CHỈ ô đang trống vì "không đủ phiếu" (ô đang có số giữ nguyên chữ).
// Không có ảnh (PDF đã xoá) nên không chạy lại phép đếm nét `glyphMismatch`: ô mới nhận phải soát mắt. Trả về các ô đã thêm.
export function revoteSheet(sheet, template) {
  const T = TEMPLATES[template], added = [];
  for (const b of T.blocks) for (const row of b.rows) {
    if (!row.numVote) continue;
    (sheet.raw?.[row.key] ?? []).forEach((all, i) => {
      const k = `${row.key}${i ? "#2" : ""}`;
      if (!all || sheet.fields?.[row.key]?.[i] != null || !/^không đủ phiếu/.test(sheet.bad?.[k] ?? "")) return;
      const top = winnerOf(votesOf(all, row), row);
      if (top == null) return;
      (sheet.fields[row.key] ||= [])[i] = top; delete sheet.bad[k]; added.push({ key: row.key, col: i + 1, value: top });
    });
  }
  return added;
}
// Đọc một tờ: { fields: { khoá: [chữ ô | null, …] }, bad: { khoá: lý do }, raw: { khoá: [các lượt đọc] }, grid: { khối: lưới } }.
export async function readSheet(pdf, template, keep = null) {
  const T = TEMPLATES[template], dir = fs.mkdtempSync(path.join(os.tmpdir(), "ocr-sheet-"));
  try {
    const ims = {};
    for (const p of T.pages) {
      await run("pdftoppm", ["-r", String(DPI), "-gray", "-singlefile", "-f", String(p), "-l", String(p), pdf, path.join(dir, `p${p}`)]);
      ims[p] = pgm(fs.readFileSync(path.join(dir, `p${p}.pgm`)));
    }
    const sheet = await readImages(ims, template, dir);
    if (keep) keepRows(ims, sheet, T, keep);
    return sheet;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// Cắt lại ảnh hàng (`keepRows`) của một tờ ĐÃ ĐỌC từ PDF tải lại, theo `sheet.boxes` / `sheet.grid` đã lưu, không OCR lại; chỉ
// trang có ô của `only`, cùng cách dựng ảnh trang như `readSheet` (ocr-power-crops.mjs, giai đoạn 2 12/12/2026).
export async function cropRows(pdf, template, sheet, keep, only = null) {
  const T = TEMPLATES[template], dir = fs.mkdtempSync(path.join(os.tmpdir(), "ocr-crop-"));
  try {
    const pages = new Set(Object.entries(sheet.boxes ?? {}).filter(([k]) => !only || only.includes(k)).flatMap(([, bs]) => bs.filter(Boolean).map((b) => b[0]))), ims = {};
    for (const p of pages) {
      await run("pdftoppm", ["-r", String(DPI), "-gray", "-singlefile", "-f", String(p), "-l", String(p), pdf, path.join(dir, `p${p}`)]);
      ims[p] = pgm(fs.readFileSync(path.join(dir, `p${p}.pgm`)));
    }
    if (pages.size) keepRows(ims, sheet, T, keep, only);
    return pages.size;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// Ảnh để soát mắt (soát #1483 N3): MỖI Ô ĐÃ CẮT một ảnh PNG của CẢ HÀNG chứa nó (nhãn + mọi cột, cao bằng ô ± 12 điểm ảnh),
// tên `<khoá>-c<cột>-p<trang>-x<x0>-y<y0>.png` (toạ độ góc ảnh trên trang 300 dpi; `sheet.boxes` cho toạ độ ô). Không ảnh nguyên
// trang, không ảnh khối, không ảnh đoạn chữ. Chốt kiểm (`ocr-sheets-gate.mjs`) xoá ảnh của ô không nằm trong danh sách soát.
// Riêng hàng công suất (`HEAD_ROWS`, giai đoạn 2 12/12/2026): ảnh lấy thêm MỘT hàng phía trên (hàng tiêu đề cột PRP / ESP của khối)
// để soát được thứ tự cột.
export const HEAD_ROWS = ["power"];
export function keepRows(ims, sheet, T, keep, only = null) {
  fs.mkdirSync(keep, { recursive: true });
  const blockOf = Object.fromEntries(T.blocks.flatMap((b) => b.rows.map((r) => [r.key, b])));
  for (const [key, bs] of Object.entries(sheet.boxes)) bs.forEach((bx, i) => {
    if (!bx || (only && !only.includes(key))) return;
    const [p, , y0, , y1] = bx, im = ims[p], b = blockOf[key];
    const g = sheet.grid?.[T.blocks.indexOf(b)], X0 = Math.max(0, Math.round(((g?.left ?? b.x[0]) - 0.01) * im.w)), X1 = Math.min(im.w - 1, Math.round(((g?.right ?? Math.max(...b.cols.flat())) + 0.01) * im.w));
    const head = HEAD_ROWS.includes(key) ? Math.round((b.pitch ?? 0) * im.h) : 0;
    const Y0 = Math.max(0, y0 - 12 - head), Y1 = Math.min(im.h - 1, y1 + 12), w = X1 - X0 + 1, h = Y1 - Y0 + 1, d = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) d.set(im.d.subarray((Y0 + y) * im.w + X0, (Y0 + y) * im.w + X0 + w), y * w);
    fs.writeFileSync(path.join(keep, `${key}-c${i + 1}-p${p}-x${X0}-y${Y0}.png`), pngGray({ w, h, d }));
  });
}
// PNG xám 8 bit (không cần thư viện ngoài).
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const v of buf) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type, "ascii"), data]); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
export function pngGray({ w, h, d }) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 0;
  const rawRows = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) Buffer.from(d.buffer, d.byteOffset + y * w, w).copy(rawRows, y * (w + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(rawRows)), chunk("IEND", Buffer.alloc(0))]);
}
// Đọc từ ảnh trang đã có ({ số trang: { w, h, d } }); `dir` là thư mục tạm cho ảnh gửi Tesseract.
export async function readImages(ims, template, dir) {
  const T = TEMPLATES[template], labels = [], cells = [], bad = {}, fields = {}, raw = {}, grids = {}, boxes = {};
  for (const [j, b] of T.blocks.entries()) {
    const im = ims[b.page], g = gridOf(im, b); grids[j] = g;
    if (!g) { for (const row of b.rows) bad[row.key] = "không thấy lưới bảng"; continue; }
    // Hàng của khối: dải có tâm nằm trong khung khối.
    const top = b.y * im.h, bottom = (b.y + b.n * b.pitch) * im.h, bands = g.bands.filter(([a, c]) => (a + c) / 2 >= top && (a + c) / 2 <= bottom);
    const lc = colOf(g, im.w, b.x, false);
    bands.forEach((band, i) => labels.push({ b, i, band, im, box: [Math.max(lc[0], (g.left ?? 0) + 4), band[0] + 3, lc[1], band[1] - 3] }));
  }
  if (labels.length) (await readCells(labels, [1, ""], dir)).forEach((t, j) => { labels[j].t = t; });
  for (const [j, b] of T.blocks.entries()) for (const row of b.rows) {
    if (!grids[j]) continue;
    const want = plain(row.label), hit = labels.filter((l) => l.b === b).map((l) => ({ l, d: dist(plain(l.t), want) })).sort((x, y) => x.d - y.d);
    if (!hit.length || hit[0].d > Math.max(1, want.length * 0.15) || (hit[1] && hit[1].d === hit[0].d)) { bad[row.key] = `không thấy nhãn (${hit[0]?.l.t ?? "khối không có hàng"})`; continue; }
    const { band, im } = hit[0].l, g = grids[j], own = linesIn(im, g, [band]), gr = { ...g, lines: [...g.lines, ...own.lines] };
    colsOf(row, b).forEach((c, i) => {
      const col = colOf(gr, im.w, c, b.grid !== false), k = `${row.key}${i ? "#2" : ""}`;
      if (!col) { (fields[row.key] ||= [])[i] = null; bad[k] = "không thấy vạch chia cột"; return; }
      const box = [col[0], band[0] + 3, col[1], band[1] - 3], edge = inkTouches(im, box, g.tone);
      (boxes[row.key] ||= [])[i] = [b.page, ...box.map(Math.round)];
      if (edge) { (fields[row.key] ||= [])[i] = null; bad[k] = `mực chạm mép ${edge} của ô (ô bị cắt)`; return; }
      cells.push({ key: row.key, i, row, form: row.form, im, box, tone: g.tone, passes: row.passes ?? PASSES });
    });
  }
  if (cells.length) {
      // Ô cùng bộ lượt đọc thì đọc chung một ảnh xếp dọc mỗi lượt.
      const groups = new Map(); for (const c of cells) (groups.get(c.passes) || groups.set(c.passes, []).get(c.passes)).push(c);
      for (const [ps, cs] of groups) { const rs = await Promise.all(ps.map((p) => readCells(cs, p, dir))); cs.forEach((c, j) => { c.all = rs.map((r) => r[j]); }); }
      const s = (x) => x.replace(/\s+/g, "");
      cells.forEach((c) => {
        // `sym`: ô mở đầu bằng ký hiệu mô hình không có (≤ ≥ ±): bỏ phiếu phần sau ký hiệu, ký hiệu lấy từ hình nét (barredSymbols)
        // và phải đúng `sym` của khung. `upper`: chữ in hoa trên tờ ("24V"), bỏ phiếu không phân biệt hoa thường.
        const all = c.all, votes = votesOf(all, c.row);
        if (c.row.sym && votes.size) {
          const bs = barredSymbols(c.im, c.box, c.tone, [...c.row.sym].length), sy = bs?.s;
          // "≥" đọc thành chữ số ("25%" cho "≥5%"): bỏ dần ký tự đầu tới khi số nét bằng số vùng mực sau ký hiệu.
          if (bs) for (const [k, v] of [...votes]) { let t = k; while (t.length > 1 && glyphsOf(t) > bs.rest) t = t.slice(1); votes.delete(k); if (glyphsOf(t) === bs.rest && c.form.test(s(t))) votes.set(t, [...(votes.get(t) || []), ...v.map(() => t)]); }
          if (sy !== c.row.sym || !votes.size) { (raw[c.key] ||= [])[c.i] = all; (fields[c.key] ||= [])[c.i] = null; bad[`${c.key}${c.i ? "#2" : ""}`] = sy !== c.row.sym ? `ký hiệu đầu ô theo hình nét là "${sy ?? "?"}", khung cần "${c.row.sym}"` : `phần sau ký hiệu có ${bs.rest} nét chữ, chữ đọc: ${[...new Set(all)].map((x) => `"${x}"`).join(" ")}`; return; }
          for (const [k, v] of [...votes]) votes.set(k, v.map((x) => c.row.sym + x));
        }
        const top = winnerOf(votes, c.row);
        let ok = top != null;
        (raw[c.key] ||= [])[c.i] = all;
        const gm = ok && glyphMismatch(glyphs(c.im, c.box, c.tone), top);
        if (gm) ok = false;
        (fields[c.key] ||= [])[c.i] = ok ? top : null;
        if (gm) bad[`${c.key}${c.i ? "#2" : ""}`] = gm;
        else if (!ok) bad[`${c.key}${c.i ? "#2" : ""}`] = all.every((x) => /^N\.?\/?A\.?$|^TB[DA]$/i.test(s(x))) ? "tờ ghi " + all[0] : `không đủ phiếu: ${[...new Set(all)].map((x) => `"${x}"`).join(" ")}`;
      });
  }
  const facts = await readFacts(ims, T, dir);
  const frac = (g, im) => g && { bands: g.bands.length, lines: g.lines.map(([a, c]) => +((a + c) / 2 / im.w).toFixed(4)), left: +(g.left / im.w).toFixed(4), right: +(g.right / im.w).toFixed(4) };
  const labelsOf = (b) => labels.filter((l) => l.b === b).map((l) => l.t);
  // boxes: ô đã cắt của từng trường, [trang, x0, y0, x1, y1] điểm ảnh 300 dpi (để đối chiếu mắt).
  return { fields, bad, raw, boxes, facts, grid: Object.fromEntries(T.blocks.map((b, j) => [j, grids[j] && { ...frac(grids[j], ims[b.page]), labels: labelsOf(b) }])) };
}

// Đoạn chữ cố định của tờ (`texts` của khung): đọc cả vùng SÁU lượt, so chữ đã gộp (chữ thường, bỏ dấu cách) với từng mẫu
// `re`; mẫu khớp ở ≥ 3 lượt thì nhận câu `text` (câu in trên tờ, mẫu đòi đúng từng chữ số). Không khớp → không ghi gì.
export const squash = (s) => String(s).toLowerCase().replace(/\s+/g, "");
export async function readFacts(ims, T, dir) {
  const out = {};
  for (const t of T.texts ?? []) {
    const im = ims[t.page]; if (!im) continue;
    const box = [t.box[0] * im.w, t.box[1] * im.h, t.box[2] * im.w, t.box[3] * im.h];
    const reads = await Promise.all(PASSES.map(([k, how, sx = 1], i) => { const f = path.join(dir, `t${i}.pgm`); pgmFile(f, cut(im, box, k, how, sx)); return tess(f, 6).then((ws) => ws.map((w) => w.t).join(" ")); }));
    for (const fct of t.facts) {
      const rx = new RegExp(fct.re), hits = reads.filter((r) => rx.test(squash(r))).length;
      out[fct.key] = hits >= 3 ? { text: fct.text, hits } : { text: null, hits };
    }
  }
  return out;
}
const n1 = (s) => { const m = String(s ?? "").match(/\d+(?:\.\d+)?/); return m ? Number(m[0]) : null; };
const same = (a, b) => a != null && b != null && String(a).toUpperCase().replace(/[^A-Z0-9/]/g, "") === String(b).toUpperCase().replace(/[^A-Z0-9/]/g, "");
// "N.A" / "NA" là không có công suất ở mức đó.
const pairOf = (s) => { const t = String(s ?? "").replace(/\s+/g, ""); if (/^N\.?A\.?$/i.test(t)) return "NA"; const m = t.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/); return m ? `${Number(m[1])}/${Number(m[2])}` : null; };
// Mã động cơ đọc khác web CHỈ ở các chữ dễ lẫn của phông tờ (6 / 8 / B, G / GB): coi là chưa đọc được (để trống, web của
// chính máy bù), không tính là lệch. Khác kiểu khác (G1 / G2, 2 / e…) vẫn là lệch và được liệt kê.
const confKey = (s) => String(s).toUpperCase().replace(/[^A-Z0-9/]/g, "").replace(/GB/g, "G").replace(/[68B]/g, "8");
export const confusable = (a, b) => a != null && b != null && !same(a, b) && confKey(a) === confKey(b);
// So tờ với trang web của chính máy đó. ok = mọi trường định danh khớp; `keep` = trường được nhận; `drop` = trường bỏ + lý do;
// `off` = trường định danh khác web (công suất khác web: Khoa 12/12/2026 lấy theo PDF, nên vẫn giữ ở `keep`, chỉ liệt kê).
// Mã đọc chỉ khác mã trang ở các chữ dễ lẫn của phông tờ (6 / 8 / B, G / GB, I / 1); dấu câu phải đúng (không bỏ gạch nối).
const looseKey = (s) => String(s).toUpperCase().replace(/\s+/g, "").replace(/GB/g, "G").replace(/[68B]/g, "8").replace(/I/g, "1");
// Số của ô để kiểm khoảng: phần số đầu ô ("110~120" → hai số; "22,2" phẩy thập phân → 22.2) + đơn vị in sau số (chữ thường, ³ → 3).
export function cellNums(v) {
  const t = String(v).replace(/\s+/g, "").replace(/³/g, "3"), head = t.replace(/(\d),(\d)/g, "$1.$2").match(/^[\d.~\-\/]+/)?.[0] ?? "";
  return { nums: [...head.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0])), unit: t.replace(/^[\d.,~\-\/]+/, "").toLowerCase() };
}
// Khoảng hợp lý của ô số không có phép kiểm chéo (soát #1483 C2; khung: `ranges`): giá trị đổi về đơn vị gốc phải nằm trong
// [lo · kW^b, hi · kW^b] với kW = công suất PRP điện của tờ (ESP khi tờ không có PRP). Khoảng đặt từ các ô đã soát mắt của 48 tờ
// (nghiem-thu/keypower-ocr-sua-c1-c2.md). Trường chưa đủ 5 tờ để đặt khoảng, đơn vị lạ, không có công suất → không kiểm được → trống.
export function rangeWhy(v, r, col, kW) {
  if (!col?.b && col?.b !== 0) return `chưa đủ dữ liệu đặt khoảng hợp lý (${col?.n ?? 0} tờ đã soát có ô này, cần ≥ 5): để trống`;
  if (!kW) return "không có công suất của tờ để kiểm khoảng hợp lý: để trống";
  const { nums, unit } = cellNums(v), m = r.units[unit];
  if (m == null) return `đơn vị "${unit}" chưa có khoảng hợp lý: để trống`;
  if (!nums.length) return "không đọc được số để kiểm khoảng hợp lý: để trống";
  const lo = col.lo * kW ** col.b, hi = col.hi * kW ** col.b, g = (x) => +x.toPrecision(3);
  const out = nums.find((n) => n * m < lo || n * m > hi);
  return out == null ? null : `"${v}" ngoài khoảng hợp lý ${g(lo)}–${g(hi)} ${r.base} ở ${kW} kW (soát #1483 C2): để trống, không sửa số`;
}
// Mã động cơ trong tiêu đề trang máy Keypower ("KP-I25P 50Hz 20kW 25kVA ISUZU Engine JE493DB-02 Diesel Generator …").
export const titleEngine = (title) => String(title ?? "").match(/Engine\s+(.+?)\s+(?:Diesel|Gas|Generator)\b/i)?.[1] ?? null;
// Lý do bỏ ô công suất do phép chéo (chốt kiểm dò chữ này để đưa ô vào danh sách soát mắt).
export const POWER_RATIO_WHY = "kW / kVA lệch hệ số 0,8 quá 2 %", POWER_ORDER_WHY = "công suất PRP lớn hơn ESP";
const rowsOfTemplate = (template) => Object.fromEntries((TEMPLATES[template]?.blocks ?? []).flatMap((b) => b.rows.map((r) => [r.key, r])));
export function judge(sheet, web, template = "keypower") {
  // Model in trên tờ phải đúng model của trang (điều phối 12/12/2026: p762 tờ KPX-I20P cho trang KPX-I25P → không nhận tờ).
  // Tờ khác model, hoặc không đọc được model để đối chiếu: không nhận trường nào, chỉ liệt kê.
  // Chữ I mảnh của phông tờ hay đọc thành 1 (p310 "KP-I25P" → "KP-125P", như ô IP): model chỉ khác web ở I / 1 là CHƯA đọc
  // được, không phải lệch. Model chưa đọc được thì nhận tờ khi công suất PRP và ESP và tần số đọc được đều khớp trang VÀ thêm
  // một dấu hiệu của chính máy (soát #1483 C1: tờ của máy KHÁC cùng công suất sẽ khớp công suất + Hz, như p762): mã động cơ
  // khớp trang (chỉ cho khác ở chữ dễ lẫn `looseKey`) hoặc tiêu hao 100 % khớp trang. Không có thì không nhận tờ.
  const iKey = (x) => String(x).toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/I/g, "1");
  let sm = sheet.fields.model?.[0] ?? null;
  if (sm != null && !same(sm, web.model) && web.model != null && iKey(sm) === iKey(web.model)) sm = null;
  const idOk = pairOf(sheet.fields.power?.[0]) != null && pairOf(sheet.fields.power?.[0]) === pairOf(web.prime) && pairOf(sheet.fields.power?.[1]) === pairOf(web.standby) && n1(sheet.fields.hz?.[0]) === n1(web.hz) && n1(web.hz) != null;
  // Mã động cơ của trang: ô "Engine Model" và mã trong tiêu đề trang ("… ISUZU Engine JE493DB-02 Diesel Generator"); p310 ô ghi
  // "JJE493DB-02" (trang gõ sai), tiêu đề và tờ đều "JE493DB-02".
  const se = sheet.fields.engine?.[0] ?? null, pageEng = [web.engine, titleEngine(web.title)].filter(Boolean);
  const engOk = se != null && pageEng.some((e) => looseKey(se) === looseKey(e));
  const fuelOk = n1(web.fuel) != null && n1(sheet.fields.fuel?.[0]) === n1(web.fuel), also = [engOk && `mã động cơ "${se}"`, fuelOk && `tiêu hao 100 % ${sheet.fields.fuel[0]} L/h`].filter(Boolean);
  // Soát #1494: tiêu hao 100 % của máy khác có thể trùng tình cờ → model chưa đọc được mà mã động cơ ĐỌC ĐƯỢC và khác trang
  // (không chỉ ở chữ dễ lẫn) thì không nhận tờ, dù tiêu hao khớp.
  if (sm == null && idOk && se != null && pageEng.length && !engOk) return { ok: false, reject: `không đọc được model trên tờ; mã động cơ tờ "${se}" khác trang "${pageEng.join('" / "')}"`, off: [{ key: "model", sheet: null, web: web.model ?? null }, { key: "engine", sheet: se, web: web.engine ?? null }], keep: {}, drop: { ...sheet.bad }, eye: [], facts: {}, fromWeb: {} };
  if (sm == null && idOk && also.length) sheet = { ...sheet, fields: { ...sheet.fields, model: [null] }, bad: { ...sheet.bad, model: `${sheet.bad?.model ?? `chữ I / 1 dễ lẫn: tờ đọc "${sheet.fields.model?.[0]}", trang "${web.model}"`}; nhận tờ vì công suất + Hz + ${also.join(" + ")} khớp trang` } };
  else if (!same(sm, web.model)) return { ok: false, reject: sm == null ? (idOk ? "không đọc được model trên tờ; công suất + Hz khớp trang nhưng mã động cơ và tiêu hao 100 % đều không khớp / không đọc được" : "không đọc được model trên tờ để đối chiếu") : `tờ ghi model "${sm}", trang là "${web.model}"`, off: [{ key: "model", sheet: sm, web: web.model ?? null }], keep: {}, drop: { ...sheet.bad }, eye: [], facts: {}, fromWeb: {} };
  const f = sheet.fields, one = (k) => f[k]?.[0] ?? null, drop = { ...sheet.bad }, off = [], engConf = confusable(one("engine"), web.engine);
  const must = [["model", one("model") == null || same(one("model"), web.model)], ["prime", pairOf(f.power?.[0]) != null && pairOf(f.power?.[0]) === pairOf(web.prime)], ["standby", pairOf(f.power?.[1]) != null && pairOf(f.power?.[1]) === pairOf(web.standby)],
    ["hz", n1(one("hz")) != null && n1(one("hz")) === n1(web.hz)], ["engine", engConf || same(one("engine"), web.engine)], ["fuel", n1(web.fuel) == null || (n1(one("fuel")) != null && n1(one("fuel")) === n1(web.fuel))]];
  const got = { model: one("model"), prime: f.power?.[0], standby: f.power?.[1], hz: one("hz"), engine: one("engine"), fuel: one("fuel") };
  for (const [k, ok] of must) if (!ok) off.push({ key: k, sheet: got[k] ?? null, web: web[k] ?? null, why: got[k] == null ? drop[k] || drop[k === "standby" ? "power#2" : k === "prime" ? "power" : k] || "không đọc được" : "khác trang web" });
  const keep = {}; for (const [k, v] of Object.entries(f)) if (v.some((x) => x != null)) keep[k] = [...v];
  const no = (k, why) => { if (keep[k]) { delete keep[k]; drop[k] = why; } };
  const noCol = (k, i, why) => { if (!keep[k]) return; keep[k][i] = null; drop[`${k}${i ? "#2" : ""}`] = why; if (keep[k].every((x) => x == null)) delete keep[k]; };
  // Bỏ phiếu lại từ các lượt đã lưu theo luật dấu cách giữa hai chữ số (`votesOf` / `winnerOf`), để `--rejudge` áp luật này cho
  // kết quả đã đọc như lượt đọc mới. Chỉ bỏ hoặc giữ ô, không nhận thêm ô nào (ô ký hiệu `sym` đã bỏ phiếu theo hình nét: bỏ qua).
  const rows = rowsOfTemplate(template);
  for (const k of Object.keys(keep)) { const row = rows[k]; if (!row || row.sym || row.spaced) continue; keep[k]?.forEach((x, i) => {
    const all = sheet.raw?.[k]?.[i]; if (x == null || !all?.some((a) => gapped(a ?? ""))) return;
    const w = winnerOf(votesOf(all, row), row);
    // `numVote`: cùng phần số thì giữ nguyên chữ đã nhận (câu 5: ô đang có số không đổi).
    if (w == null) noCol(k, i, `có lượt đọc mang dấu cách giữa hai chữ số (${[...new Set(all)].map((a) => `"${a}"`).join(" ")}): không nhận (soát #1483 C2)`); else keep[k][i] = row.numVote && numVoteKey(x) === w ? x : w;
  }); }
  if (engConf) no("engine", `mã đọc "${one("engine")}" chỉ khác web "${web.engine}" ở chữ dễ lẫn (6 / 8 / B, G / GB): coi như chưa đọc được`);
  // Model / mã động cơ khớp web chỉ khi bỏ dấu câu (soát mắt 12/12: p106 tờ "2206C-E13TAG3" đọc "2206CE13TAG3", mất gạch nối):
  // phải trùng từng ký tự (chỉ bỏ dấu cách, không phân biệt hoa thường), không thì bỏ, web của chính máy bù.
  const exact = (a, b) => String(a).replace(/\s+/g, "").toUpperCase() === String(b).replace(/\s+/g, "").toUpperCase();
  for (const k of ["model", "engine"]) if (keep[k] && same(one(k), web[k]) && !exact(one(k), web[k])) no(k, `chỉ khớp web khi bỏ dấu câu ("${one(k)}" ↔ "${web[k]}"): để trống, web bù`);
  // Mã động cơ chỉ khác hoa / thường mà mã web không có chữ thường: lưu viết hoa (lượt 5–6 giai đoạn 2: p749 "12v4000G24S", ảnh in "12V…").
  if (keep.engine?.[0] && /[a-z]/.test(keep.engine[0]) && web.engine && !/[a-z]/.test(web.engine) && exact(keep.engine[0], web.engine)) keep.engine = [keep.engine[0].toUpperCase()];
  // Trường định danh khác web (không phải công suất): bỏ, chờ nhìn ảnh. Lượt 12/12 có ô đủ phiếu mà đọc sai ("DC09" → "DCOS",
  // "D905" → "DS05", "4Z2.3-G11" → "472.3G11"), nên không nhận chữ tờ khi web của chính máy ghi khác. Công suất khác web
  // thì giữ theo PDF (Khoa 12/12/2026) nhưng đánh dấu `eye` để nhìn ảnh xác nhận trước khi dùng.
  for (const o of off) if (["model", "engine", "hz", "fuel"].includes(o.key) && o.sheet != null) no(o.key === "fuel" ? "fuel" : o.key, `khác trang web ("${o.sheet}" ↔ "${o.web}"), cần nhìn ảnh`);
  const eye = off.filter((o) => (o.key === "prime" || o.key === "standby") && o.sheet != null).map((o) => o.key);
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
  // Tờ in tỉ số nén kiểu "16:01" / "18:01" (lỗi in của tờ, điều phối 12/12/2026): để trống và liệt kê.
  const misprint = (sheet.raw?.compr?.[0] ?? []).map((x) => String(x).replace(/\s+/g, "")).filter((x) => /^\d{2}:0\d$/.test(x));
  if (!keep.compr && misprint.length >= 3) drop.compr = `tờ in "${misprint[0]}" (lỗi in tỉ số nén): để trống`;
  // Tiêu hao: 100 % bằng dòng "Fuel cons 100%"; ESP > 100 % > 75 % > 50 %, tỉ lệ hợp lý.
  const F = n1(web.fuel) ?? n1(one("fuel")), r = (k, lo, hi) => { const v = n1(one(k)); if (v && (!F || v < F * lo || v > F * hi)) no(k, F ? `${v} L/h không hợp ${F} L/h ở 100 %` : "không có số 100 % để kiểm"); };
  r("fuel100", 1, 1); r("fuelEsp", 1, 1.3); r("fuel75", 0.6, 0.95); r("fuel50", 0.35, 0.75);
  if (keep.fuel75 && keep.fuel50 && n1(one("fuel50")) >= n1(one("fuel75"))) { no("fuel75", "không lớn hơn mức 50 %"); no("fuel50", "không nhỏ hơn mức 75 %"); }
  // Kích thước: dài ≥ rộng; bản có vỏ không nhỏ / nhẹ hơn bản trần. Hai cột là một cặp: thiếu một thì bỏ cả dòng.
  // Cột tờ ghi rõ NA / TBD thì cột kia vẫn nhận (ô NA để trống).
  for (const k of ["length", "width", "height", "weight", "tank"]) if (keep[k] && keep[k].some((x, i) => x == null && !/^tờ ghi/.test(sheet.bad?.[`${k}${i ? "#2" : ""}`] ?? ""))) no(k, `chỉ đọc được một cột: ${sheet.raw?.[k]?.map((x) => x?.[1]).join(" | ")}`);
  // Không áp cho chiều cao: bản trần đặt khung bồn dầu / ống xả có thể cao hơn vỏ (lượt thử 12/12: 9 tờ đọc đúng bị bỏ oan).
  for (const k of ["length", "width", "weight"]) if (keep[k] && n1(keep[k][1]) < n1(keep[k][0])) no(k, "bản có vỏ nhỏ hơn bản trần");
  if (keep.length && keep.width && keep.length.some((v, i) => n1(v) < n1(keep.width[i]))) { no("length", "dài nhỏ hơn rộng"); no("width", "rộng lớn hơn dài"); }
  // Hãng động cơ (ô tiêu đề "ENGINE | Baudouin®") phải là hãng nêu ở tiêu đề trang của chính máy. Tiêu đề Keypower tự viết
  // sai tên hãng ("Kholer", "Mitsubushi"): tên ≥ 6 chữ lệch tối đa 2 chữ với một từ của tiêu đề vẫn là hãng đó; tên ngắn phải đúng.
  if (keep.engineMake) { const mk = String(one("engineMake")).replace(/[®°]/g, "").trim(); if (!web.title || !web.title.split(/[^A-Za-z0-9]+/).some((w) => w.length >= 3 && dist(w.toLowerCase(), mk.toLowerCase()) <= (mk.length >= 6 ? 2 : 0))) no("engineMake", `"${mk}" không có trong tiêu đề trang "${web.title}"`);
    // Chữ hoa / thường của ô này không đọc chắc (soát mắt 12/12: "VOLVO" → "voLvo", "ISUZU" → "Isuzu"): lưu tên hãng VIẾT HOA, bỏ ®.
    else keep.engineMake = [mk.toUpperCase()]; }
  // Công suất động cơ kiểu Yanmar (Rated output / Continuous rating): tốc độ đúng dòng Rated speed, liên tục ≤ định mức.
  for (const k of ["ratedOut", "contRating"]) { const m = String(one(k) ?? "").match(/\/\s*(\d{4})/); if (m && rpm && Number(m[1]) !== rpm) no(k, "tốc độ khác dòng Rated speed"); }
  if (keep.ratedOut && keep.contRating && n1(one("contRating")) > n1(one("ratedOut"))) { no("ratedOut", "nhỏ hơn Continuous rating"); no("contRating", "lớn hơn Rated output"); }
  // Ô công suất in "NA" (không có công suất ở mức đó; p307, p756): để trống như ô "N/A" (soát #1483 N1). Phép so định danh ở
  // trên vẫn so "NA" của tờ với "NA" của trang.
  (keep.power ?? []).forEach((v, i) => { if (pairOf(v) === "NA") noCol("power", i, `tờ ghi "${v}": để trống như N/A`); });
  // Giai đoạn 2 lượt 3 (12/12/2026, p274: 6 lượt OCR, thắng "8900/1125" thừa chữ số đầu, ảnh "900/1125"; ô `eye` nên lọt vào
  // `keep`): ô "kW/kVA" phải có kW ≈ 0,8 × kVA (tờ in cosφ 0,8), cho lệch 2 % hoặc sai số làm tròn của chính hai số in (máy nhỏ
  // in số nguyên: 9/11, 7/9). Lệch thì bỏ ô — KHÔNG lấy số web hay cột kia thay; chốt kiểm đưa ô vào danh sách soát. Tờ tự ghi
  // sai (p781 "105/100", p101 "220/250") cũng bị bỏ. PRP không lớn hơn ESP (cả kW lẫn kVA): lệch thì bỏ cả hai cột.
  // Không dùng số trong tên model (p1144 KPX-YC1875P in 1687.5 kVA: đúng ảnh mà sẽ bị bỏ oan).
  const half = (s) => 0.5 * 10 ** -((String(s).split(".")[1] ?? "").length);
  const kwKva = (v) => { const m = String(v ?? "").replace(/\s+/g, "").match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/); return m ? { kw: Number(m[1]), kva: Number(m[2]), tol: Math.max(0.02 * 0.8 * Number(m[2]), half(m[1]) + 0.8 * half(m[2])) } : null; };
  (keep.power ?? []).forEach((v, i) => { const p = kwKva(v); if (p && Math.abs(p.kw - 0.8 * p.kva) > p.tol) noCol("power", i, `${POWER_RATIO_WHY}: "${v}" (0,8 × ${p.kva} = ${+(0.8 * p.kva).toFixed(2)} kW): để trống, không lấy số web / cột kia, soát ảnh`); });
  { const a = kwKva(keep.power?.[0]), c = kwKva(keep.power?.[1]); if (a && c && (a.kw > c.kw || a.kva > c.kva)) no("power", `${POWER_ORDER_WHY}: "${keep.power[0]}" > "${keep.power[1]}": để trống cả hai cột, soát ảnh`); }
  // Kiểu xếp xi lanh trái với mã động cơ / số xi lanh (soát #1483 N2: p307 tờ in "Vertical in-line" cho 20V4000): thẳng hàng mà
  // mã động cơ của trang có dạng "20V4000" / "12V 4000" hoặc tờ ghi ≥ 10 xi lanh; chữ V mà số xi lanh lẻ → để trống.
  if (keep.layout) {
    const lay = String(one("layout")), cylN = n1(one("cyl")), vCode = String(web.engine ?? "").match(/(?:^|[^A-Z0-9])(\d{1,2})V\s?\d/i);
    const inline = /in[\s-]?line/i.test(lay), vee = /(?:^|[^A-Z])V(?![A-Z])/i.test(lay);
    const why = inline && vCode ? `mã động cơ "${web.engine}" là máy chữ V` : inline && cylN >= 10 ? `${cylN} xi lanh` : vee && cylN % 2 === 1 ? `${cylN} xi lanh (lẻ)` : null;
    if (why) no("layout", `tờ in "${lay}" trái với ${why}: để trống`);
  }
  // Khoảng hợp lý (C2). Hai cột (bản trần | có vỏ) là một cặp như các luật kích thước: một cột ngoài khoảng thì bỏ cả dòng.
  const R = TEMPLATES[template]?.ranges ?? {}, kwOf = (p) => { const m = String(p ?? "").replace(/\s+/g, "").match(/^(\d+(?:\.\d+)?)\//); return m ? Number(m[1]) : null; };
  const kW = kwOf(keep.power?.[0]) ?? kwOf(keep.power?.[1]) ?? kwOf(web.prime) ?? kwOf(web.standby);
  // `pending`: giá trị đủ phiếu của trường CHƯA có khoảng (< 5 tờ đã soát): không nhận, nhưng giữ để chốt kiểm đưa vào danh sách
  // soát mắt (soát #1494: đủ điểm thì đặt khoảng, không thì dòng sạc trống mãi).
  const pending = {};
  for (const [k, r] of Object.entries(R)) {
    if ((keep[k] ?? []).some((v, i) => v != null && !(r.cols[i] ?? r.cols[0])?.b && (r.cols[i] ?? r.cols[0])?.b !== 0)) pending[k] = [...keep[k]];
    const whys = (keep[k] ?? []).map((v, i) => (v == null ? null : rangeWhy(v, r, r.cols[i] ?? r.cols[0], kW)));
    if (!whys.some(Boolean)) continue;
    if (keep[k].length > 1) no(k, whys.map((w, i) => w && `cột ${i + 1}: ${w}`).filter(Boolean).join("; "));
    else noCol(k, 0, whys[0]);
  }
  // Câu cố định đọc được (tiêu chuẩn, quá tải của PRP, điều kiện chuẩn).
  const facts = Object.fromEntries(Object.entries(sheet.facts ?? {}).filter(([, v]) => v.text).map(([k, v]) => [k, v.text]));
  // IP: tờ không đọc được (mô hình best đọc "P23") → lấy "Protection grade" của trang máy, ghi nguồn web (điều phối 12/12/2026).
  const fromWeb = !keep.ip && web.ip ? { ip: { value: web.ip, src: "web: Protection grade" } } : {};
  return { ok: !off.length, off, keep, drop, eye, facts, fromWeb, pending };
}
// Số trên trang web của chính máy (Keypower: "Model: …", "Prime Power (kW/kVA): 900/1125"…), chỉ phần trước "Related Products".
export function webOf(html, site = TEMPLATES.keypower.site) {
  const text = html.split(new RegExp(site.cut, "i"))[0].replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<br\s*\/?>|<\/?(?:p|div|li|tr|td|h\d|title)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8203;|&#x200b;/gi, "").replace(/[​ ]/g, " ");
  const lines = text.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const at = (re) => { for (const l of lines) { const m = l.match(re); if (m) return m[1].trim(); } return null; };
  return { ...Object.fromEntries(Object.entries(site.web).map(([k, r]) => [k, at(new RegExp(r, "i"))])), title: (html.match(/<title>([^<]*)<\/title>/i) || [])[1]?.trim() ?? null };
}
// Các dòng lưu của tờ: nhãn như in trên tờ, đơn vị ở cột riêng như tờ.
export function rowsOf(keep, template, facts = {}) {
  const out = [];
  for (const t of TEMPLATES[template].texts ?? []) for (const f of t.facts) if (facts[f.key]) out.push(`| ${facts[f.key]}`);
  for (const b of TEMPLATES[template].blocks) for (const r of b.rows) {
    const v = keep[r.key]; if (!v) continue;
    if (r.key === "power") { if (v[0] != null) out.push(`| Prime Power (PRP) (kW/kVA) | ${v[0]}`); if (v[1] != null) out.push(`| Standby Power (ESP) (kW/kVA) | ${v[1]}`); continue; }
    out.push(`| ${r.label}${r.unit ? ` | ${r.unit}` : ""} | ${v.join(" | ")}`);
  }
  return out;
}

// node cellcheck2.mjs <before.json> <after.json> <ocr/out/koten-power> — kiểm độc lập (không dùng kotrow / kotdecide):
//  với MỌI dòng bảng koten đổi / thêm: (a) dòng đổi: 7 ô đầu y từng chữ dòng cũ, chỉ thêm ô 8–10, ô cũ 8–10 trống;
//  (b) tìm trong chữ OCR từng lượt (A/B/D) của tệp cùng series + Hz dòng có: mã tổ máy (đã sửa S→5 với mục 2) + 4 số công suất +
//  mã động cơ (bỏ dấu câu, không phân biệt hoa thường); đếm số lượt khớp; mỗi ô thêm phải là một token của dòng đó ở ≥ 2 lượt.
import fs from "node:fs";
import path from "node:path";
const [, , bf, af, dir] = process.argv;
const B = JSON.parse(fs.readFileSync(bf, "utf8")), A = JSON.parse(fs.readFileSync(af, "utf8"));
const cells = (l) => l.replace(/^\|\s*/, "").replace(/\s*\|?\s*$/, "").split("|").map((x) => x.trim());
const files = fs.readdirSync(dir).map((s) => ({ s, m: JSON.parse(fs.readFileSync(path.join(dir, s, "meta.json"), "utf8")) }));
const base = (u) => decodeURIComponent(u.split("/").pop()).replace(/\(\d+\)(?=\.pdf$)/i, "");
const urlOf = new Map(A.sources.map((s) => [s.n, s.url]));
const FIX = { KB30DS: "KB30D5", KB60DS: "KB60D5", KP180DS5: "KP180D5" };
// So mã (tổ máy / động cơ) sau khi gập chữ dễ nhầm của OCR ở CẢ HAI bên: O→0, S→5, I/L→1, bỏ dấu câu và dấu chấm (như khoá mã
// của danh mục). Ô thêm (xi lanh / dung tích / điều tốc) so NGUYÊN VĂN với token (chỉ bỏ chữ "l" dính đuôi "Electronicl").
const squash = (x) => x.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/S/g, "5").replace(/[IL]/g, "1");
const toks = (l) => l.replace(/[|\[\]{}‘’'"“”«»—_~;:!,]/g, " ").split(/\s+/).filter(Boolean);
function passLines(sha, pass) {
  const out = [];
  for (const f of fs.readdirSync(path.join(dir, sha))) if (new RegExp(`^p\\d+\\.${pass}\\.txt$`).test(f)) out.push(...fs.readFileSync(path.join(dir, sha, f), "utf8").split("\n"));
  return out;
}
function check(n, title, c7, add, kind) {
  const url = urlOf.get(n);
  // tệp OCR mới cùng series + Hz (bảng mới: đúng URL)
  const cand = files.filter((f) => (kind === "moi" ? f.m.url === url : base(f.m.url) === base(url)) && (kind === "moi" || f.m.url !== url || FIX[c7[0]]));
  const model = FIX[c7[0]] || c7[0], nums = c7.slice(1, 5), eng = squash(c7[5]);
  const res = [];
  for (const f of cand) for (const p of ["A", "B", "D"]) {
    for (const l of passLines(f.s, p)) {
      const t = toks(l);
      const i = t.findIndex((x) => squash(x) === squash(model));
      if (i < 0 || i > 3) continue;
      if (t.slice(i + 1, i + 5).join(" ") !== nums.join(" ")) continue;
      if (squash(t.slice(i + 5, i + 8).join("")).indexOf(eng) !== 0 && squash(t[i + 5]) !== eng) continue;
      res.push({ f: f.m.url, p, t: t.slice(i + 5) });
    }
  }
  const passes = new Set(res.map((r) => r.p));
  const cellOk = add.map((v) => !v || res.filter((r) => r.t.some((x) => x === v || x.replace(/l$/, "") === v)).map((r) => r.p).filter((x, i, a) => a.indexOf(x) === i).length >= 2);
  return { passes: [...passes].join(""), files: [...new Set(res.map((r) => decodeURIComponent(r.f.split("/").pop())))].join(";"), cellOk };
}
const out = [];
let bad = 0;
const bt = new Map(), at = new Map();
B.specTables.forEach((t, i) => bt.set(t.n + "|" + t.title + "|" + i, t));
// bảng cũ: so từng dòng theo vị trí (cùng n + tiêu đề, cùng chỉ số trong mảng ở phần trước của mảng)
for (let i = 0; i < B.specTables.length; i++) {
  const b = B.specTables[i], a = A.specTables[i];
  if (b.n !== a.n || b.title !== a.title || b.rows.length !== a.rows.length) { bad++; out.push(["LECH-BANG", i, b.n, a.n]); continue; }
  for (let r = 0; r < b.rows.length; r++) {
    if (b.rows[r] === a.rows[r]) continue;
    const cb = cells(b.rows[r]), ca = cells(a.rows[r]);
    while (cb.length < 7) cb.push("");
    const old7 = JSON.stringify(cb.slice(0, 7)) === JSON.stringify(ca.slice(0, 7));
    const oldEmpty = cb.slice(7).every((x) => !x);
    const add = ca.slice(7);
    const c = check(a.n, a.title, ca.slice(0, 7), add, "cu");
    const ok = old7 && oldEmpty && ca.length === 10 && c.passes.length >= 2 && c.cellOk.every(Boolean);
    if (!ok) bad++;
    out.push([ok ? "ok" : "LOI", "them-o", a.n, ca[0], add.join("/"), `7 ô cũ y nguyên=${old7}`, `ô 8–10 cũ trống=${oldEmpty}`, `lượt khớp dòng=${c.passes}`, `ô ≥2 lượt=${c.cellOk.join(",")}`, c.files]);
  }
}
for (let i = B.specTables.length; i < A.specTables.length; i++) {
  const a = A.specTables[i];
  for (const l of a.rows) {
    const ca = cells(l);
    const c = check(a.n, a.title, [...ca.slice(0, 6), ""], ca.slice(6), "moi");
    const ok = c.passes.length >= 2 && c.cellOk.every(Boolean);
    if (!ok) bad++;
    out.push([ok ? "ok" : "LOI", "moi", a.n, ca[0], ca.slice(1).join("/"), "", "", `lượt khớp dòng=${c.passes}`, `ô ≥2 lượt=${c.cellOk.join(",")}`, c.files]);
  }
}
for (const o of out) console.log(o.join("\t"));
console.error("dòng", out.length, "lỗi", bad);

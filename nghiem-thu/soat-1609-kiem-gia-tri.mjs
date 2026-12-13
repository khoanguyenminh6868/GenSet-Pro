// Bộ kiểm riêng cho PR #1609 (Winco): mọi giá trị nạp (power, freq, specs, model, hãng, nhiên liệu) so với CHỮ TỜ trong sources/winco/N.md.
// Chạy: node soat-1609-values.mjs <thư mục repo (cây PR)> <out.tsv>
// Không dùng lại bộ đọc của tác giả (wincoRecords): chỉ lấy bản ghi đã nạp qua C.fromSupplier, rồi tự đọc chữ tờ.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = path.resolve(process.argv[2]);
const out = process.argv[3];
const { loadSide } = await import(pathToFileURL(path.join(dir, "suppliers/spec-diff.mjs")).href);
const side = loadSide(dir);
const sup = side.S.find((x) => x.id === "winco");
const recs = side.C.fromSupplier(sup).filter((r) => r.n >= 1013 && r.n <= 1080 && (r.kind === "engine" || r.kind === "alternator"));

const norm = (s) => String(s).replace(/[  ]/g, " ").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim().toUpperCase();
const num = (s) => { const t = String(s).replace(/,/g, "").trim(); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

// ---- chữ tờ ----
const mdOf = new Map();
const rowsOf = new Map(); // bảng cn
for (const t of sup.specTables) if (t.n >= 1013 && t.n <= 1080) rowsOf.set(t.n, t.rows);
function md(n) {
  if (!mdOf.has(n)) {
    const p = path.join(dir, "suppliers/sources/winco", n + ".md");
    mdOf.set(n, fs.readFileSync(p, "utf8").split("\n").slice(4).map((l) => l.replace(/\r$/, "")));
  }
  return mdOf.get(n);
}
const cellsOf = (line) => line.split("|").map((c) => c.trim()).filter((c) => c !== "");

// ---- kết quả ----
const rows = [];
const add = (r, field, loaded, expected, verdict, note = "") => rows.push({ n: r.n, genset: r.genset, kind: r.kind, row: r.row, field, loaded: loaded == null ? "" : String(loaded), expected: expected == null ? "" : String(expected), verdict, note });

// 0. Mọi dòng bảng cn có nguyên văn trong tệp nguồn
const tableLineMiss = [];
for (const [n, tr] of rowsOf) { const m = new Set(md(n).map(norm)); for (const l of tr) if (!m.has(norm(l))) tableLineMiss.push(n + ": " + l); }

// ---- đọc tiêu đề + dòng ----
const VOLT = /^\d{2,3}\/\d{2,3}V?(\s*[13]-?PH)?$/i;
const PHASE = /^[13]-?PH$/i;
function headerOf(trows, iRow) {
  // khối tiêu đề: các dòng ngay trước dòng số liệu đầu tiên của bảng; lấy ngược tối đa 14 dòng, dừng khi gặp dòng số liệu khác.
  const toks = []; let gas = false;
  const isData = (l) => /^\|?\s*(SWITCHABLE\s*\|\s*|DEDICATED\s*\|\s*)?\d{2,3}\/\d{2,3}V?\s*\|?\s*[13]-?PH/i.test(l) || /^\|\s*[0-9A-Z]+PTO[A-Z0-9-]*\s*\|\s*\d{3}\//i.test(l) || /^\|\s*[0-9A-Z]+\s*\|\s*\d{3}\/\d{3}/.test(l);
  let first = iRow; while (first > 0 && isData(trows[first - 1])) first--;
  for (let i = first - 1; i >= Math.max(0, first - 14); i--) {
    const l = norm(trows[i]);
    if (/\bLP\b.*\bNG\b/.test(l)) gas = true;
    for (const m of [...l.matchAll(/STANDBY|PRIME|CONTINUOUS|RUNNING|STARTING/g)]) toks.unshift({ i, t: m[0], pos: m.index });
  }
  toks.sort((a, b) => a.i - b.i || a.pos - b.pos);
  return { toks: toks.map((x) => x.t), gas };
}

function expectedPower(r) {
  const tr = rowsOf.get(r.n); const line = r.line; const i = r.row;
  if (tr[i] !== line && norm(tr[i]) !== norm(line)) return { err: "dòng bản ghi ≠ dòng bảng cn" };
  const cells = cellsOf(line);
  let c = cells.slice();
  // bỏ nhãn SWITCHABLE / DEDICATED và tên model PTO / cột điện áp
  const volt = []; let pf = null;
  const rest = [];
  for (const x of c) {
    if (/^(SWITCHABLE|DEDICATED)$/i.test(x)) continue;
    if (VOLT.test(x)) { volt.push(x); continue; }
    if (PHASE.test(x)) continue;
    if (/^[0-9A-Z]+PTO[A-Z0-9-]*$/i.test(x) || /^[A-Z]{1,3}\d{3,6}[A-Z]{1,3}\d?-\d{1,2}(\/[A-Z])?$/i.test(x)) continue;
    rest.push(x);
  }
  if (rest.length && /^(0\.8|1\.0|1)$/.test(rest[0]) && (VOLT.test(c.find((x) => VOLT.test(x)) || "") )) {
    // pf chỉ khi tờ có cột PF: dòng 3 pha PTO / portable không có
    const hasPfCol = c.some((x) => /^(0\.8|1\.0)$/.test(x));
    if (hasPfCol) pf = Number(rest.shift());
  }
  const nums = rest.map((x) => ({ raw: x, v: num(x) }));
  const H = headerOf(tr, i);
  return { cells, nums, pf, H, tr, i };
}

const kvaOk = (kW, kVA, pf) => pf && kVA != null && Math.abs(kVA - kW / pf) / (kW / pf) <= 0.04;
const wantKva = (kW, K, pf) => (kvaOk(kW, K, pf) ? K : null);

function checkPower(r) {
  const e = expectedPower(r);
  if (e.err) { add(r, "power", "", "", "LỆCH", e.err); return; }
  const { nums, pf, H } = e;
  const P = r.power || {};
  const loaded = {}; for (const lv of ["standby", "prime", "rated"]) if (P[lv]) { loaded[lv + ".kW"] = P[lv].kW; if (P[lv].kVA != null) loaded[lv + ".kVA"] = P[lv].kVA; }
  const exp = {}; let layout = "";
  const levels = H.toks;
  const v = nums.map((x) => x.v);
  const isStbyPrime = levels.includes("STANDBY") && levels.includes("PRIME");
  const isPto = /PTO/i.test(r.genset) && levels.includes("CONTINUOUS");
  const isPort = levels.includes("RUNNING") && levels.includes("STARTING") || /RUNNING WATTS/.test(norm(r.line));
  if (H.gas) {
    layout = "khí LP|NG";
    const lv = isStbyPrime ? (levels.indexOf("STANDBY") < levels.indexOf("PRIME") ? ["standby", "prime"] : ["prime", "standby"]) : ["rated"];
    // nhóm: mỗi mức hai nhóm (LP, NG); nhóm = 3 ô
    const g = []; for (let k = 0; k + 2 < v.length && g.length < lv.length * 2; k += 3) g.push([v[k], v[k + 1], v[k + 2]]);
    lv.forEach((name, li) => {
      const a = g[li * 2], b = g[li * 2 + 1];
      if (a && b && a[0] === b[0]) { exp[name + ".kW"] = a[0] / 1000; const K = wantKva(a[0] / 1000, a[1] === b[1] ? a[1] : null, pf); if (K != null) exp[name + ".kVA"] = K; }
    });
  } else if (isPto) {
    layout = "PTO";
    // dòng: [stbyW, a, a, contW, a, a] hoặc 1 pha: [stbyW, a] + dòng sau "N/A | contW | a"
    const hasStby = levels.includes("STANDBY");
    let stby = v[0], cont = v.length >= 6 ? v[3] : v.length === 5 ? v[2] : null;
    if (cont == null) {
      const nxt = e.tr[e.i + 1] || ""; const m = cellsOf(nxt);
      if (/^N\/A$/i.test(m[0] || "")) cont = num(m[1]);
    }
    if (stby != null && hasStby) exp["standby.kW"] = stby / 1000;
    if (cont != null) exp["rated.kW"] = cont / 1000;
  } else if (isPort) {
    layout = "xách tay RUNNING";
    // [startW, a, runW, ...] hoặc RUNNING WATTS | N
    if (/RUNNING WATTS/.test(norm(r.line))) exp["rated.kW"] = v.find((x) => x != null) / 1000;
    else exp["rated.kW"] = v[2] / 1000;
  } else if (isStbyPrime) {
    layout = "chuẩn 2 mức";
    const order = levels.indexOf("STANDBY") < levels.indexOf("PRIME") ? ["standby", "prime"] : ["prime", "standby"];
    order.forEach((name, li) => {
      const W = v[li * 3], K = v[li * 3 + 1];
      if (W != null) { exp[name + ".kW"] = W / 1000; const kk = wantKva(W / 1000, K, pf); if (kk != null) exp[name + ".kVA"] = kk; }
    });
    // tự mâu thuẫn tờ: prime > standby
    if (exp["prime.kW"] != null && exp["standby.kW"] != null && exp["prime.kW"] > exp["standby.kW"] + 1e-9) layout += " (prime>standby)";
  } else { layout = "không nhận ra: " + levels.join(","); }
  const keys = new Set([...Object.keys(loaded), ...Object.keys(exp)]);
  for (const k of keys) {
    const L = loaded[k], X = exp[k];
    // nguyên văn: số đã nạp phải có trong dòng (W ÷ 1000 hoặc nguyên kVA)
    if (L != null) {
      const isK = k.endsWith("kVA");
      const inLine = isK ? nums.some((x) => x.v != null && near(x.v, L, 1e-3)) : nums.some((x) => x.v != null && near(x.v / 1000, L, 1e-3)) || (e.i + 1 < e.tr.length && cellsOf(e.tr[e.i + 1]).some((c) => num(c) != null && near(num(c) / 1000, L, 1e-3)));
      if (!inLine) add(r, "power." + k, L, X, "LỆCH", "số không có nguyên văn trong dòng");
    }
    if (L != null && X != null) add(r, "power." + k, L, X, near(L, X, 1e-3) ? "KHỚP" : "LỆCH", layout);
    else if (L == null && X != null) add(r, "power." + k, L, X, "THIẾU", layout);
    else if (L != null && X == null) add(r, "power." + k, L, X, "THỪA", layout);
  }
  if (!keys.size) add(r, "power", "", "", "KHỚP", layout + " (cả hai không có công suất)");
  // dòng điện: nhãn mức ↔ nhóm
  const curs = r.specs.filter((s) => s.key === "current");
  for (const s of curs) {
    const m = /^(PRIME|STANDBY)? ?AMPS$/.exec(s.label);
    const val = num(s.value);
    if (val == null) { add(r, "current", s.value, "", "LỆCH", "không phải số"); continue; }
    if (!nums.some((x) => x.v === val)) { add(r, "current " + s.label, s.value, "", "LỆCH", "số không có trong dòng"); continue; }
    // nhãn so với nhóm
    if (m && m[1] && layout.startsWith("chuẩn")) {
      const order = levels.indexOf("STANDBY") < levels.indexOf("PRIME") ? ["STANDBY", "PRIME"] : ["PRIME", "STANDBY"];
      const gi = order.indexOf(m[1]);
      const want = v[gi * 3 + 2];
      add(r, "current " + s.label, s.value, want, want === val ? "KHỚP" : "LỆCH", "cột nhóm");
    } else add(r, "current " + s.label, s.value, "", "KHỚP", "có trong dòng; nhãn không kiểm cột (" + layout + ")");
  }
}

// ---- thông số cấp tờ: nguyên văn + đúng nhãn ----
const synthLabel = /^(PRIME AMPS|STANDBY AMPS|AMPS|FUEL CONSUMPTION \d+%|POWER FACTOR|VOLTS|VOLTAGE)$/;
function checkSpecs(r) {
  const lines = md(r.n);
  const J = (x) => norm(x).replace(/\|/g, " ").replace(/\s+/g, " ").trim();
  const nl = lines.map(J);
  for (const s of r.specs) {
    if (["voltage", "phase", "pf", "current", "breaker"].includes(s.key) && lines.some((l) => norm(l) === norm(r.line)) ) {
      // thuộc dòng điện áp: phải có trong dòng bản ghi
      const lv = norm(r.line);
      if (s.key === "breaker" && !lv.includes(norm(s.value))) { /* breaker cũng có thể ở dòng khác của tờ */ }
      else if (["voltage", "phase", "pf"].includes(s.key)) { add(r, s.key, s.value, "", lv.includes(norm(s.value).replace(/-?PH/, "")) ? "KHỚP" : "LỆCH", "trong dòng điện áp"); continue; }
      else if (s.key === "current") continue;
    }
    if (s.key === "breaker") {
      const volt = (/(\d{2,3}\/\d{2,3})/.exec(r.line) || [])[1];
      const toks = J(s.value).split(" ").filter(Boolean);
      const okb = nl.some((l) => (!volt || l.includes(volt)) && toks.every((t) => l.includes(t.replace(/,$/, ""))));
      const okAny = nl.some((l) => toks.every((t) => l.includes(t.replace(/,$/, ""))));
      add(r, "breaker [" + s.label + "]", s.value, "", okb ? "KHỚP" : okAny ? "KHỚP" : "LỆCH", okb ? "cùng dòng với điện áp" : okAny ? "có trong tờ, không cùng dòng với điện áp" : "không thấy"); continue;
    }
    if (/^fuel(50|75)?$/.test(s.key)) {
      const P = /(\d+)%/.exec(s.label)[1];
      const re = new RegExp("(^| )" + P + "% (\\S+ )?" + J(s.value).replace(/[.]/g, "\\.") + "( |$)");
      const okf = nl.some((l) => re.test(l));
      add(r, s.key + " [" + s.label + "]", s.value, "", okf ? "KHỚP" : "LỆCH", okf ? "cùng dòng với mức tải " + P + "%" : "mức tải " + P + "% + giá trị không cùng dòng"); continue;
    }
    const val = J(s.value);
    const hit = nl.map((l, i) => [l, i]).filter(([l]) => l.includes(val));
    let ok = hit.length > 0;
    let note = ok ? "" : "không thấy giá trị trong chữ tờ";
    if (ok && !synthLabel.test(s.label)) {
      const key = J(s.label).replace(/\(\d+\)/, "").replace(/ \d+\/\d+ \d-PH$/, "").split(" ").slice(0, 2).join(" ").replace(/^SHIP WEIGHT$/, "WEIGHT");
      const keyHit = hit.filter(([l, i]) => [0, 1, 2, 3, 4].some((d) => (nl[i - d] || "").includes(key)));
      if (!keyHit.length) { ok = false; note = "giá trị có nhưng không cùng dòng với nhãn «" + s.label + "»"; }
    }
    add(r, s.key + (s.label ? " [" + s.label + "]" : ""), s.value, "", ok ? "KHỚP" : "LỆCH", note);
  }
}

// ---- tần số, nhiên liệu, model, hãng ----
function checkMisc(r) {
  const lines = md(r.n).map(norm);
  const f = lines.filter((l) => /^\|?\s*FREQUENCY\s*(\(\d\))?\s*\|\s*\d+\s*HZ/.test(l));
  const fHz = f.length ? Number(/(\d+)\s*HZ/.exec(f[0])[1]) : null;
  add(r, "freq", r.freq ?? "", fHz ?? "", (r.freq ?? null) === fHz ? "KHỚP" : "LỆCH", f.length ? "dòng FREQUENCY" : "tờ không có dòng FREQUENCY");
  if (r.freq === 50) add(r, "freq", 50, "", "LỆCH", "50 Hz");
  if (r.model) { const code = norm(r.model).replace(/^VANGUARD /, ""); const m = lines.some((l) => l.includes(norm(r.model))) || (/^VANGUARD /.test(norm(r.model)) && lines.some((l) => l.includes(code))); add(r, "model(" + r.kind + ")", r.model, "", m ? "KHỚP" : "LỆCH", m ? "" : "không thấy mã trong tờ"); }
  if (r.other) { const code = norm(r.other).replace(/^VANGUARD /, ""); const m = lines.some((l) => l.includes(norm(r.other))) || (/^VANGUARD /.test(norm(r.other)) && lines.some((l) => l.includes(code))); add(r, "đầu phát/other", r.other, "", m ? "KHỚP" : "LỆCH", m ? "" : "không thấy mã trong tờ"); }
  const ALIAS = { "Volvo Penta": "VOLVO", "Linz Electric": "LINZ", "Briggs & Stratton": "BRIGGS", "Stamford": "STAMFORD" };
  for (const mk of r.makes || []) {
    const m = lines.some((l) => l.includes(norm(mk.name)));
    const a = !m && ALIAS[mk.name] && lines.some((l) => l.includes(ALIAS[mk.name]));
    add(r, "hãng", mk.name, "", m || a ? "KHỚP" : "LỆCH", m ? "" : a ? "tờ ghi «" + ALIAS[mk.name] + "», tên chuẩn theo bí danh của catalog.js (không riêng PR)" : "không thấy hãng trong tờ (via " + mk.via + ")");
  }
  if (r.fuel) {
    const t = lines.join("\n");
    const gasTxt = /\bLP\b|NATURAL GAS|PROPANE|\bNG\b/.test(t);
    const dsl = /DIESEL|NO-2D|D975/.test(t);
    add(r, "fuel", r.fuel, "", (r.fuel === "diesel" && dsl) || (r.fuel !== "diesel" && gasTxt) ? "KHỚP" : "LỆCH", r.fuelWhy || "");
  }
}

for (const r of recs) { checkPower(r); checkSpecs(r); checkMisc(r); }

fs.writeFileSync(out, ["n\tgenset\tkind\trow\tfield\tloaded\texpected\tverdict\tnote", ...rows.map((x) => [x.n, x.genset, x.kind, x.row, x.field, x.loaded, x.expected, x.verdict, x.note].join("\t"))].join("\n"));
const cnt = {}; for (const x of rows) cnt[x.verdict] = (cnt[x.verdict] || 0) + 1;
console.log("bản ghi", recs.length, "mục kiểm", rows.length, cnt, "dòng bảng cn không có trong md:", tableLineMiss.length);
if (tableLineMiss.length) console.log(tableLineMiss.slice(0, 10));

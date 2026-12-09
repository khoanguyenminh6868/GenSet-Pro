// Công suất động cơ từ brochure / rating card NHIỀU MODEL của chính hãng (brochure-nhieu-model, Khoa 09/12/2026 giao qua điều
// phối). Tờ gộp nhiều model (Baudouin Rating Card, HD Hyundai DX leaflet, Perkins power selector, Mitsubishi catalog) không
// nạp được bằng `maker-datasheets.mjs` thường: `makerSheet` lấy dòng đầu nhắc một model làm tiêu đề nên mọi số dồn vào model
// đó (to-hang-0812 bẫy 3). Ở đây đọc lại CHỮ GỐC `pdftotext -table` (lưu nguyên khoảng trắng ở sources/<id>/7001+.md, không
// qua `pdfText`), mỗi hàng bảng là MỘT model và mỗi số gắn với cột theo dòng tiêu đề của chính bảng đó:
//   - dòng mức: chỉ gồm chữ mức (ESP / PRP / COP / DCP / Standby / Prime) theo thứ tự cột, chữ khác chỉ được ở đầu dòng (tên
//     cột model) hoặc cuối (RPM, Speed, Asp., Gov.);
//   - dòng đơn vị ngay dưới (≤ 3 dòng có chữ): chỉ gồm kWm / kW / kWe / kVA / RPM / rpm / Hz;
//   - nhóm cột động cơ phải được tiêu đề gọi tên ("Gross Engine Output", "Net engine output") hoặc đơn vị riêng kWm.
// Hai bố cục, nhận ra bằng SỐ Ô của hàng (không đoán cột):
//   A "động cơ rồi tổ máy": dòng mức = X + X (Baudouin "ESP PRP ESP PRP", HD "ESP PRP ESP PRP ESP PRP ESP PRP", Perkins
//     "Prime Standby Prime Standby"), hàng có đúng |X| số động cơ + |X| cặp kWe / kVA (+ ô RPM nếu tiêu đề có).
//   B "từng cặp" (Mitsubishi "Standby Prime Speed" / "kWm kVA kWm kVA rpm Hz"): mỗi mức một cặp kWm / kVA, rồi rpm, Hz.
// Tần số / tốc độ: ô RPM / rpm / Hz của chính hàng; không có thì dòng tần số ngay trên dòng mức ("50Hz 60Hz 50Hz 60Hz" chia
// đều cho nhóm cột) hoặc dòng tiêu đề mục ghi MỘT tần số ("50 Hz" + "1500 rpm"); "50HZ/60HZ" không là một tần số. Không
// quy đổi Hz ↔ rpm: chỉ ghi số tờ in.
// Một hàng bị bỏ (kèm lý do ở `dropped`) khi: số ô khác số cột, có ô không đọc được, hoặc số tự mâu thuẫn với cột (công suất
// động cơ không lớn hơn kWe tổ máy cùng mức; kVA nhỏ hơn kWe; ESP nhỏ hơn PRP; rpm không khớp Hz). COP / DCP không phải
// prime / standby (suppliers/CLAUDE.md: "continuous/COP/max power không là prime/standby"): không ghi.
// Hàm thuần, không import catalog: `isModel` (CAT.isCode của config-bot) truyền vào khi có.

// "91% Load" (Mitsubishi EPA Tier II, soát #1418 L1) là một cột mức tải, KHÔNG là prime: đọc thành từ "LOAD%" để giữ đúng thứ tự
// cột (cột standby bên cạnh vẫn đọc), nhưng `RATING_OF` không có nó nên không ghi số nào.
const RATING = /^(ESP|PRP|COP|DCP|LTP|Standby|Prime|Continuous|LOAD%)$/i;
const LOAD_COL = /(?<!\S)\d{2,3}%\s+Load(?!\S)/gi;
const RATING_OF = { esp: "standby", standby: "standby", prp: "prime", prime: "prime" };
const TAIL_WORD = /^(RPM|Speed|Asp\.?|Gov\.?|Aspiration|Governor|rpm|Hz)$/i;
const UNIT = /^(kWm|kW|kWe|kVA|RPM|rpm|Hz|\(Gross\)|\(Net\))$/i;
const HZ_OF_RPM = { 1500: 50, 3000: 50, 1000: 50, 750: 50, 1800: 60, 3600: 60, 1200: 60, 900: 60 };
// "Tier 3", "Tier 4 Final", "Tier 4f" in an emission cell: the "3" is not a column of the table.
const EMISSION_NUM = /\bTier\s+\d+(?:\s+Final\b|f\b)?/gi;
const MODEL_LIKE = (w) => /[A-Za-z]/.test(w) && /\d/.test(w) && w.length >= 4 && !/^(kWm|kWe|kVA|\d+Hz|\d+rpm)$/i.test(w) && !/[<>+#]/.test(w);
const words = (l) => l.trim().split(/\s+/).filter(Boolean);
const num = (s) => {
  if (s === "-") return null;
  if (/^\d+$/.test(s)) return Number(s);
  if (/^\d+\.\d+$/.test(s)) return Number(s);
  if (/^\d+,\d{1,2}$/.test(s)) return Number(s.replace(",", "."));
  return NaN; // "1,100" (thousands or decimal?) and anything else: not read
};

// The rating line: its rating words in order, with only a lead (model column title) before them and tail words after.
function ratingLine(l) {
  const w = words(l.replace(LOAD_COL, "LOAD%")), i = w.findIndex((x) => RATING.test(x));
  if (i < 0) return null;
  let j = i;
  while (j < w.length && RATING.test(w[j])) j++;
  const R = w.slice(i, j), tail = w.slice(j);
  if (R.length < 2 || !tail.every((x) => TAIL_WORD.test(x))) return null;
  if (w.slice(0, i).some((x) => RATING.test(x) || UNIT.test(x))) return null;
  return { R: R.map((x) => x.toLowerCase()), rpmCol: tail.some((x) => /^(RPM|Speed)$/i.test(x)) };
}
function unitLine(l) {
  const w = words(l);
  const i = w.findIndex((x) => UNIT.test(x));
  if (i < 0) return null;
  const u = w.slice(i);
  if (!u.every((x) => UNIT.test(x)) || u.length < 2) return null;
  if (w.slice(0, i).some((x) => /\d/.test(x))) return null;
  return u.filter((x) => !/^\((Gross|Net)\)$/i.test(x)).map((x) => x.toLowerCase());
}
// One frequency (and speed) written over the table: "50 Hz" / "1500 rpm" lines, "50HZ UNREGULATED …"; not "50HZ/60HZ".
function sectionRun(lines) {
  const t = lines.join(" \n ");
  const hz = [...new Set([...t.matchAll(/(?<![\d/])(50|60)\s*Hz(?!\s*\/\s*(?:50|60))/gi)].map((m) => Number(m[1])))];
  const rpm = [...new Set([...t.matchAll(/(?<![\d/])(1500|1800|1000|1200)\s*(?:rpm|RPM|r\/min|giri\/min)/g)].map((m) => Number(m[1])))];
  if (/(50|60)\s*Hz\s*\/\s*(50|60)\s*Hz/i.test(t) && !hz.length) return null;
  if (hz.length !== 1) return null;
  if (rpm.length > 1 || (rpm.length === 1 && HZ_OF_RPM[rpm[0]] !== hz[0])) return null;
  return { hz: hz[0], rpm: rpm[0] || null };
}
// "50Hz   60Hz   50Hz   60Hz" (HD Hyundai): the frequency of each group of columns, left to right.
function freqLine(l) {
  const w = words(l).filter((x) => !/^(Engine|Family|Model|Emission|Certification)$/i.test(x));
  if (w.length < 2 || !w.every((x) => /^(50|60)\s*Hz$/i.test(x))) return null;
  return w.map((x) => Number(x.slice(0, 2)));
}

// The value cells of a row: the trailing run of number / "-" tokens (before trailing words: T/A-A, ELEC, Y), with a lone
// "-" of another column at either end let go only when that is the one way to get the table's count.
function rowCells(l, want) {
  const w = words(l.replace(EMISSION_NUM, "Tier#"));
  let end = w.length;
  while (end > 0 && !/^(\d+(?:[.,]\d+)?|-)$/.test(w[end - 1])) end--;
  let start = end;
  while (start > 0 && /^(\d+(?:[.,]\d+)?|-)$/.test(w[start - 1])) start--;
  let run = w.slice(start, end), lead = w.slice(0, start);
  if (run.length > want) {
    // Every way to keep `want` cells by letting go only "-" cells at the ends; exactly one way, or the row is not read.
    const ways = [];
    for (let a = 0; a <= run.length - want; a++) if ([...run.slice(0, a), ...run.slice(a + want)].every((x) => x === "-")) ways.push(a);
    if (ways.length !== 1) return { why: `số ô ${run.length} ≠ ${want}` };
    lead.push(...run.slice(0, ways[0]));
    run = run.slice(ways[0], ways[0] + want);
  }
  if (run.length !== want) return { why: `số ô ${run.length} ≠ ${want}` };
  const vals = run.map(num);
  if (vals.some((v) => Number.isNaN(v))) return { why: "ô số không đọc được" };
  return { vals, lead };
}
// The model of the row: the last model-like word before the values ("DX05  DP054CB …" → DP054CB; "4.4  1104D-E44TAG1  EU Stage
// IIIA  -  74 …" → 1104D-E44TAG1). A footnote star ("DP126LA*": "*: Mechanical type engine control") is not part of the code.
// A variant word right after the code ("S12R-PTA  Switchable  -  -  1110 …", Mitsubishi) names another build of the engine:
// the row is not the model's (the catalog's keyOf drops "Switchable", so its figures would fall on the plain model).
const VARIANT = /^(Switchable|Derate|Derated)$/i;
// Dấu chú thích ở cuối mã: "*" (Mitsubishi) và chữ nhỏ viết trên "ᴬ" (Baudouin "4M06GT25/5ᴬ"; U+1D2C–U+1D6A) không thuộc mã;
// "^" của Baudouin giữ (khoá danh mục giữ nó, `isEspCode`).
const NOTE_MARK = /[*ᴬ-ᵪ]+$/u;
// Baudouin tờ 7007 in cùng dấu "ᴬ" thành chữ thường "a" ngay sau đuôi tốc độ ("4M06GT20/5a"; soát #1418 N3, Khoa 09/12/2026):
// bỏ như "ᴬ", CHỈ dạng mã Baudouin "<số>M<số>…/<5|6>a".
const BAUDOUIN_A = /^(\d+M\d+\S*\/[56])a$/;
const codeOf = (x) => x.replace(NOTE_MARK, "").replace(BAUDOUIN_A, "$1");
function rowModel(lead, isModel) {
  const i = lead.map((x, j) => [x, j]).reverse().find(([x]) => MODEL_LIKE(x) && (!isModel || isModel(codeOf(x))));
  if (!i) return null;
  if (lead.slice(i[1] + 1).some((x) => VARIANT.test(x))) return `${codeOf(i[0])} ${lead.slice(i[1] + 1).find((x) => VARIANT.test(x))}`;
  return codeOf(i[0]);
}

// Bố cục C (HD Hyundai engine brochure 2025): "kWm @ 1500rpm   kWm @ 1800rpm" rồi "Standby/Prime/Continuous Standby/Prime/
// Continuous"; mỗi hàng đúng hai ô "51 / 46 / 32" theo thứ tự đó. Mức đọc từ chính dòng tiêu đề (thứ tự chữ), tốc độ từ ô tiêu đề.
const SLASH3 = /(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/g;
function slashTables(L, isModel, out, dropped) {
  for (let i = 0; i < L.length; i++) {
    const speeds = [...L[i].matchAll(/kWm\s*@\s*(1500|1800)\s*rpm/gi)].map((m) => Number(m[1]));
    if (speeds.length < 2) continue;
    const ni = [i + 1, i + 2].find((k) => /(Standby|Prime|Continuous)\s*\/\s*(Standby|Prime|Continuous)/i.test(L[k] || ""));
    if (ni == null) continue;
    const orders = [...L[ni].matchAll(/((?:Standby|Prime|Continuous)(?:\s*\/\s*(?:Standby|Prime|Continuous)){2})/gi)].map((m) => m[1].split("/").map((x) => x.trim().toLowerCase()));
    if (orders.length !== speeds.length) continue;
    const head = [L[i - 1] || "", L[i], L[ni]].map((x) => x.trim()).filter(Boolean);
    let miss = 0;
    for (let j = ni + 1; j < L.length && miss < 15; j++) {
      const l = L[j];
      if (!l.trim()) continue;
      const first = [...l.matchAll(SLASH3)][0];
      if (!first) { miss++; continue; }
      // The cells: the run of "a / b / c" and lone "-" (no figure at that speed: "- 441 / 401 / 281") next to each other.
      const cellRe = /(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)|(?<=\s)-(?=\s|$)/g, all = [...l.matchAll(cellRe)];
      let a = all.findIndex((m) => m.index === first.index);
      while (a > 0 && all[a - 1][0] === "-" && /^\s*$/.test(l.slice(all[a - 1].index + 1, all[a].index))) a--;
      const trip = [all[a]];
      for (let q = a + 1; q < all.length && /^\s*$/.test(l.slice(all[q - 1].index + all[q - 1][0].length, all[q].index)); q++) trip.push(all[q]);
      const before = words(l.slice(0, trip[0].index));
      const model = rowModel(before, isModel);
      if (!model) { miss++; continue; }
      miss = 0;
      if (/\s\S+$/.test(model)) { dropped.push({ model, line: l.trim(), why: "bản khác của model (Switchable / Derate)" }); continue; }
      if (trip.length !== speeds.length) { dropped.push({ model, line: l.trim(), why: `số ô ${trip.length} ≠ ${speeds.length}` }); continue; }
      const recs = [], bad = [];
      trip.forEach((m, c) => {
        if (m[0] === "-") return;
        const v = Object.fromEntries(orders[c].map((r, q) => [r, Number(m[q + 1])]));
        if (!(v.standby >= v.prime && v.prime >= v.continuous)) bad.push(`${m[0]}: Standby ≥ Prime ≥ Continuous không đúng`);
        const rpm = speeds[c], hz = HZ_OF_RPM[rpm];
        for (const r of ["standby", "prime"]) recs.push({ rating: r, hz, rpm, kW: v[r], col: `${r} @ ${rpm}rpm` });
      });
      if (bad.length) { dropped.push({ model, line: l.trim(), why: bad.join("; ") }); continue; }
      for (const x of recs) out.push({ part: "engine", model, hz: x.hz, rpm: x.rpm, rating: x.rating, kW: x.kW, gross: null, col: x.col, line: l.trim(), lines: [...head, l.trim()], tab: i, at: j });
    }
  }
}

export function brochureRatings(text, { isModel = null } = {}) {
  const L = String(text).split(/\r?\n/), out = [], dropped = [];
  slashTables(L, isModel, out, dropped);
  const filled = (i, step, n) => { const r = []; for (let k = i + step; k >= 0 && k < L.length && r.length < n; k += step) if (L[k].trim()) r.push(k); return r; };
  for (let i = 0; i < L.length; i++) {
    const rl = ratingLine(L[i]);
    if (!rl) continue;
    const below = filled(i, 1, 3), ui = below.find((k) => unitLine(L[k]));
    if (ui == null) continue;
    const U = unitLine(L[ui]), above = filled(i, -1, 4).map((k) => L[k]);
    const head = [...above.slice().reverse(), L[i], ...below.filter((k) => k <= ui).map((k) => L[k])];
    const engineNamed = /\b(Gross|Net)\s+Engine\s+Output\b|Engine\s+Power/i.test(head.join(" ")) || U.includes("kwm");
    if (!engineNamed) continue;
    const gross = /\bGross\b/i.test(head.join(" ")) ? true : /\bNet\b/i.test(head.join(" ")) ? false : null;
    const R = rl.R, k = R.length / 2;
    let layout = null, want = 0, extra = [];
    if (U.filter((x) => x === "kwm").length === R.length && U.filter((x) => x === "kva").length === R.length && !U.includes("kwe")) {
      layout = "B"; extra = U.slice(2 * R.length); want = 2 * R.length + extra.length;
      if (!extra.every((x) => /^(rpm|hz)$/.test(x))) continue;
    } else if (Number.isInteger(k) && R.slice(0, k).join() === R.slice(k).join() && U.includes("kwe") && U.includes("kva")) {
      // The speed column may be titled on the line above the ratings ("Diesel Engine … RPM Asp. Gov." over "Models ESP PRP DCP …",
      // Baudouin spec sheets): the word RPM / Speed standing alone, not "1500 rpm" of a section line.
      const rpmHead = head.some((h) => /(^|\s)(RPM|Speed)(\s|$)/.test(h) && !/\d\s*(RPM|rpm)/.test(h));
      layout = "A"; want = 3 * k + (rl.rpmCol || rpmHead || U.includes("rpm") ? 1 : 0);
    } else continue;
    // Frequency of each engine column (layout A) when the row has no speed cell.
    const fl = above.slice(0, 3).map(freqLine).find(Boolean) || null, sec = sectionRun(above);
    let colHz = null;
    if (layout === "A" && want === 3 * k) {
      if (fl && fl.length % 2 === 0 && k % (fl.length / 2) === 0) { const g = k / (fl.length / 2); colHz = R.slice(0, k).map((_, c) => fl[Math.floor(c / g)]); }
      else if (sec) colHz = R.slice(0, k).map(() => sec.hz);
      else continue;
    }
    // The rows: until the next rating line, or 15 lines with text and no row.
    let miss = 0;
    for (let j = ui + 1; j < L.length && miss < 15; j++) {
      const l = L[j];
      if (!l.trim()) continue;
      // Dòng tiêu đề của bảng KHÁC (kể cả tiêu đề mà ratingLine không nhận: Mitsubishi EPA Tier II "Standby 91% Load Speed",
      // soát #1418 L1) đóng bảng này: hàng dưới nó không thuộc cột của bảng này.
      if (ratingLine(l) || unitLine(l) || words(l).some((x) => RATING.test(x))) break;
      const c = rowCells(l, want);
      const lead = c.lead || words(l.replace(EMISSION_NUM, "Tier#"));
      const model = rowModel(c.vals ? c.lead : lead.filter((x) => !/^(\d+(?:[.,]\d+)?|-)$/.test(x)), isModel);
      // A line with a code and fewer than two figures ("DX15", a note naming a model) is not a row of the table.
      if (!model || (!c.vals && (l.match(/\b\d+(?:[.,]\d+)?\b/g) || []).length < 2 + (/\d/.test(model) ? 1 : 0))) { miss++; continue; }
      miss = 0;
      if (!c.vals) { dropped.push({ model, line: l.trim(), why: c.why }); continue; }
      if (/\s\S+$/.test(model)) { dropped.push({ model, line: l.trim(), why: "bản khác của model (Switchable / Derate)" }); continue; }
      const v = c.vals, recs = [], bad = [];
      if (layout === "A") {
        const rpm = want > 3 * k ? v[3 * k] : null, rowHz = rpm != null ? HZ_OF_RPM[rpm] : null;
        if (rpm != null && !rowHz) { dropped.push({ model, line: l.trim(), why: `RPM ${rpm}` }); continue; }
        if (rowHz && sec && sec.hz !== rowHz) { dropped.push({ model, line: l.trim(), why: `RPM ${rpm} ≠ ${sec.hz} Hz của mục` }); continue; }
        for (let c2 = 0; c2 < k; c2++) {
          const r = R[c2], hz = rowHz || colHz[c2], eng = v[c2], kwe = v[k + 2 * c2], kva = v[k + 2 * c2 + 1];
          if (eng != null && kwe != null && !(eng > kwe)) bad.push(`${r.toUpperCase()} ${eng} kWm ≤ ${kwe} kWe`);
          if (kwe != null && kva != null && !(kva >= kwe)) bad.push(`${r.toUpperCase()} ${kva} kVA < ${kwe} kWe`);
          if (eng != null && RATING_OF[r]) recs.push({ rating: RATING_OF[r], hz, rpm: rpm || (sec?.hz === hz ? sec.rpm : null), kW: eng, col: r.toUpperCase() });
        }
      } else {
        const ri = extra.indexOf("rpm"), hi = extra.indexOf("hz"), rpm = ri >= 0 ? v[2 * R.length + ri] : null, hz = hi >= 0 ? v[2 * R.length + hi] : null;
        const runHz = rpm != null ? HZ_OF_RPM[rpm] : null;
        if (!hz || (rpm != null && runHz !== hz)) { dropped.push({ model, line: l.trim(), why: `rpm ${rpm} / Hz ${hz}` }); continue; }
        R.forEach((r, c2) => {
          const eng = v[2 * c2], kva = v[2 * c2 + 1];
          if (eng != null && kva != null && !(eng > kva * 0.8)) bad.push(`${r} ${eng} kWm ≤ ${kva} kVA × 0,8`);
          if (eng != null && RATING_OF[r]) recs.push({ rating: RATING_OF[r], hz, rpm, kW: eng, col: r });
        });
      }
      // Same frequency: standby not below prime.
      for (const a of recs) for (const b of recs) if (a.hz === b.hz && a.rating === "standby" && b.rating === "prime" && a.kW < b.kW) bad.push(`ESP ${a.kW} < PRP ${b.kW}`);
      if (bad.length) { dropped.push({ model, line: l.trim(), why: bad.join("; ") }); continue; }
      for (const x of recs) out.push({ part: "engine", model, hz: x.hz, rpm: x.rpm, rating: x.rating, kW: x.kW, gross, col: x.col, line: l.trim(), lines: [...head.map((h) => h.trim()), l.trim()], tab: i, at: j });
    }
  }
  // Baudouin "^ Designed for ESP applications. The indicated PRP Power is for reference only.": a "^" model's prime is not a
  // rating of the maker, only its standby is kept. The same row printed twice (HD Hyundai prints one table twice) is one record.
  // A model printed in two rows of the sheet with other figures for the same rating and speed (Baudouin EMEA card: two rows
  // "6M21G460/6", 510 / 450 and 320 / 291 kWm at 1800 rpm) is not known to be either: every figure of it at that rating goes.
  // Dấu "^" là của chính mã (soát #1418 N2, Khoa 09/12/2026): bỏ prime của mã "^" ở MỌI tờ, kể cả tờ không in chú thích
  // (Baudouin 7003: 16M33G2250/5^, 16M33G1750/6^).
  // Câu "Prime/Continuous power rating for reference only." ngay dưới một bảng (HD Hyundai 7001, bảng Regulated (Stationary);
  // soát #1418 N1, Khoa 09/12/2026): prime của mọi hàng bảng NGAY TRÊN câu đó không là định mức của hãng → bỏ.
  const refOnly = new Set();
  L.forEach((l, n) => {
    if (!/Prime(?:\s*\/\s*Continuous)?\s+power\s+rating\s+(?:is\s+)?for\s+reference\s+only/i.test(l)) return;
    const above = out.filter((r) => r.at < n);
    if (!above.length) return;
    const tab = Math.max(...above.map((r) => r.tab));
    for (const r of above) if (r.tab === tab && r.rating === "prime") refOnly.add(r);
  });
  const kept = [];
  for (const r of out) {
    if (r.rating === "prime" && /\^$/.test(r.model)) { dropped.push({ model: r.model, line: r.line, why: "^: PRP chỉ để tham khảo (dấu của mã)" }); continue; }
    if (refOnly.has(r)) { dropped.push({ model: r.model, line: r.line, why: "prime: tờ ghi 'for reference only' dưới bảng" }); continue; }
    kept.push(r);
  }
  const twice = new Set();
  for (const a of kept) for (const b of kept) if (a !== b && a.model === b.model && a.rating === b.rating && a.hz === b.hz && a.rpm === b.rpm && a.kW !== b.kW) twice.add(a);
  const seen = new Set(), ratings = [];
  for (const r0 of kept) {
    const { tab, at, ...r } = r0;
    if (twice.has(r0)) { dropped.push({ model: r.model, line: r.line, why: "model ghi hai hàng khác số cùng mức / tốc độ" }); continue; }
    const k = [r.model, r.rating, r.hz, r.rpm, r.kW].join("|");
    if (seen.has(k)) continue;
    seen.add(k); ratings.push(r);
  }
  return { ratings, dropped };
}

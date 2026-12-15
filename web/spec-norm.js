// Lớp chuẩn hoá thông số (việc chuan-hoa-2, Khoa duyệt 14/11/2026). Nhận một thông số { key, label, value } mà
// GenbidCatalog.fromSupplier đọc từ bảng NCC, cùng ngữ cảnh của bảng (tên bảng, các dòng tiêu đề), và trả
//   { key, num | range | options | enum | dims | bore | count, op, unit, cond, missing[], raw: { label, value }, conv? }
// Bảng gốc không đổi; lớp này chỉ đọc lại. Quy tắc:
// - `raw` luôn là nguyên văn nhãn và ô giá trị; mọi số chuẩn hoá lấy từ chính ô đó.
// - Đơn vị và điều kiện (mức tải, khoảng cách đo, gross / net, trần / vỏ, chế độ, tốc độ...) chỉ đọc từ chữ có trong
//   nguồn: ô giá trị, nhãn cột, ô đơn vị của cột ở dòng tiêu đề thứ hai, tên bảng. KHÔNG đoán theo độ lớn con số, không
//   điền mặc định (không tự coi 50 Hz, cosφ 0,8, 100% tải). Thiếu thì ghi tên vào `missing`.
// - Quy đổi đơn vị chỉ bằng công thức web/conversions.js (in³ → L, cc / cm³ / ml → L, hp → kW, PS → kW), và giữ cả giá
//   trị gốc (`conv`). gal, cm... không có công thức ở đó thì giữ nguyên đơn vị nguồn.
// - Số có dấu phẩy và đúng 3 chữ số sau ("1,642") có thể là phần nghìn hoặc thập phân: không đọc, ghi missing "number".
// - Thang khí thải (CN / EU Stage / EPA Tier / Euro / IMO) không quy đổi lẫn nhau; "Tier 3", "T3", "Stage II" không
//   kèm EPA / EU / China thì thang để trống và ghi missing "scale".
// Dùng chung cho trang web (window.GenbidSpecNorm) và Node (suppliers/quality.mjs); nạp web/conversions.js trước.
(function (root) {
  "use strict";

  const conv = () => root.GenbidConversions;
  const KEYS = ["fuel", "fuel75", "fuel50", "noise", "dims", "weight", "disp", "bore", "cyl", "compr", "speed", "voltage", "phase", "pf", "tank", "engPower", "emission", "poles", "wires", "bearing", "overspeed", "airflow", "elecv", "altitude", "altPhase",
    "exhTemp", "exhFlow", "backPress", "intakeAir", "coolAir", "starterKw", "chargeA", "vAdjust", "coolant", "oil"];

  // ---- text helpers ----
  // NFKC: chữ toàn khổ （）：, số La Mã Ⅱ → II, ³ → 3. Chỉ dùng cho bản làm việc, `raw` giữ nguyên văn.
  const nf = (s) => String(s == null ? "" : s).normalize("NFKC").replace(/\s+/g, " ").trim();
  const NUM_RE = /\d+(?:[.,·]\d+)*/g;
  // One number written in the source → { n } or { amb: true } (comma + 3 digits: thousands or decimal, not read).
  // "1,642": thousands (Khoa, 2026-11-14: "1,642 nên đọc là 1642"), except in a table that itself writes decimal commas
  // ("0,667 L", "3,51 l/h" in its cells: himoinsa writes "Displacement 1,642 L" next to "0,667 L"); there the figure is
  // not read (missing "number"), neither 1642 nor 1.642. Set by normalize() from the rows of the same table.
  let DEC_COMMA = false;
  function numOf(tok) {
    let t = String(tok);
    if (/,/.test(t) && /\./.test(t)) t = t.replace(/,/g, "");
    // "0,667": a leading 0 is never a group of thousands, so the comma is a decimal one (notation, not size).
    else if (/^0,\d+$/.test(t)) t = t.replace(",", ".");
    // "dec" (catalog.js DEC_COMMA_PAGES: a page that writes EVERY decimal with a comma, listed by NCC + n): "30,561" is 30.561.
    else if (DEC_COMMA === "dec" && /^\d{1,3},\d{3}$/.test(t)) t = t.replace(",", ".");
    else if (/^\d{1,3}(,\d{3})+$/.test(t)) { if (DEC_COMMA) return { amb: true }; t = t.replace(/,/g, ""); }
    t = t.replace(/[,·]/g, ".");
    if (!/^\d+(\.\d+)?$/.test(t)) return { amb: true };
    return { n: Number(t) };
  }
  // Numbers of a text in order, with the operator written just before the first one.
  function numsIn(s) {
    const out = [];
    for (const m of String(s).matchAll(NUM_RE)) out.push({ ...numOf(m[0]), at: m.index, tok: m[0] });
    return out;
  }
  const opOf = (s) => { const m = String(s).match(/^\s*(≤|<=|<|≥|>=|>|~|≈|约|max\.?|min\.?)/i); if (!m) return null; const o = m[1].toLowerCase(); return o === "<=" || o === "max" || o === "max." ? "≤" : o === ">=" || o === "min" || o === "min." ? "≥" : o === "约" ? "~" : o; };
  const uniq = (a) => [...new Set(a)];

  // ---- context: the unit cell of the label's column in the header (a second header line of units: "| KVA/KW | L/h") ----
  // "| a | b |" and "| a | b" (no closing bar: the last cell is kept).
  const cellsOf = (line) => {
    const s = String(line || "").trim();
    if (!s.startsWith("|")) return [s];
    const c = s.split("|").slice(1).map((x) => x.trim());
    return s.endsWith("|") ? c.slice(0, -1) : c;
  };
  const UNIT_ONLY = /^[(（]?\s*(kva|kw|kw\/kva|kva\/kw|v|hz|db\(?a?\)?|dba|l\/h|l\/hr|lt\/hr?|lph|mm|cm|m|kg|kgs|t|l|lt|ltr|rpm|r\/min|g\/kw\.?h|g\/kwh|g\/\(kw\.?h\)|%|a|m3\/h|m³\/h|cc|ccm|ml|cm3|cm³|in3|in³|gal|kw\/rpm|kw\/hp|hp|ps)\s*[)）]?$/i;
  function headerUnit(label, header) {
    const L = nf(label).toLowerCase();
    if (!L || !header || !header.length || UNIT_ONLY.test(L.replace(/[[\]]/g, ""))) return null;
    const hs = header.map(cellsOf);
    for (let a = 0; a < hs.length; a++) {
      const i = hs[a].findIndex((c) => { const x = nf(c).toLowerCase(); return x && (x === L || L.startsWith(x + " (")); });
      if (i < 0) continue;
      for (let b = 0; b < hs.length; b++) if (b !== a && hs[b].length === hs[a].length && UNIT_ONLY.test(nf(hs[b][i]).replace(/[[\]]/g, ""))) return nf(hs[b][i]);
    }
    return null;
  }
  // A header whose title lines span columns ("| ESP | PRP | Engine type | Consumption 100% |" over "| KVA | KW | KVA | KW |
  // L/H |"): no index lines up, but when the header has one unit cell of this kind and ONE title of ANY kind that could
  // take that unit (each written once, repeats of the same text aside), that unit is the column's. compRe names every
  // such title: a lone "(mm)" under "缸径/行程" and "外形尺寸" belongs to neither as far as the source says (haifeng-taizhou,
  // vantek-jiangsu, jet-power: 355 values before 2026-11-14).
  function soleUnit(header, compRe, unitRe) {
    const cells = uniq((header || []).map((l) => nf(l))).flatMap(cellsOf).map((c) => nf(c)).filter(Boolean);
    const titles = cells.filter((c) => compRe.test(c) && !UNIT_ONLY.test(c.replace(/[[\]]/g, "")));
    const units = cells.filter((c) => UNIT_ONLY.test(c.replace(/[[\]]/g, "")) && unitRe.test(c));
    return titles.length === 1 && units.length === 1 ? units[0] : null;
  }
  // The header cells of a kind (their text names conditions: "dB(A) at 7 mt").
  const headerCells = (header, re) => uniq((header || []).flatMap(cellsOf).map((c) => nf(c)).filter((c) => re.test(c)));

  // ---- conditions shared by several keys ----
  const RATING = [[/\b(prime|prp|cop|continuous)\b|主用|常用|liên tục/i, "prime"], [/\b(standby|stand-by|esp|ltp|emergency)\b|备用|dự phòng/i, "standby"]];
  const ratingsIn = (s) => RATING.filter(([re]) => re.test(s)).map(([, r]) => r);
  // Load written as "75%", "3/4", "¾" (NFKC: "3⁄4"), "full load", "满载". Several in one text: all, in order.
  function loadsIn(s) {
    // "@25/50/75/100% load": one "%" for the whole list.
    const t = nf(s).replace(/(?<![\d.])(\d{2,3}(?:\s*\/\s*\d{2,3})+)\s*%/g, (m, list) => " " + list.split("/").map((x) => `${x.trim()}% `).join(" "))
      .replace(/(?<![\d.])3\s*[⁄/]\s*4(?![\d.])/g, " 75% ").replace(/(?<![\d.])1\s*[⁄/]\s*2(?![\d.])/g, " 50% ").replace(/(?<![\d.])1\s*[⁄/]\s*4(?![\d.])/g, " 25% ").replace(/(?<![\d.])4\s*[⁄/]\s*4(?![\d.])/g, " 100% ");
    const out = [];
    for (const m of t.matchAll(/(\d{2,3})\s*%|\b(full[\s-]*load)\b|满载|满负荷|全负荷/gi)) {
      const v = m[1] ? Number(m[1]) : 100;
      if ([10, 25, 50, 75, 100, 110].includes(v)) out.push({ v, at: m.index });
    }
    return out;
  }
  // "@ Prime power", "at prime" = the consumption at that rating's full output.
  const AT_RATING = /(@|\bat\b)\s*(the\s*)?(prime|standby|prp|esp)\b/i;
  const OPEN = /\bopen\b|open[\s-]*(type|frame|skid|set)|开架|敞开|开放式/i;
  const SILENT = /silent|soun?d?[\s-]*proof|sound[\s-]*attenuated|canopy|enclosure|enclosed|weather[\s-]*proof|container|静音|箱式|集装箱|防雨/i;
  function enclosureIn(...texts) {
    for (const s of texts) {
      if (!s) continue;
      const o = OPEN.test(s), c = SILENT.test(s);
      if (o && !c) return "open";
      if (c && !o) return "enclosed";
      if (o && c) return null;
    }
    return null;
  }
  // A table title says open / enclosed only in words about the set's build ("Ricardo Series (open type)", "HYW-13 T5
  // Soundproof", "Open Skid"); "Silent, Robust, and Reliable" on a catalog page is not about the table.
  const T_OPEN = /open[\s-]*(type|frame|skid|base)|\(open\)|开架|敞开式/i;
  const T_SILENT = /sound[\s-]*proof|silent[\s-]*(type|canopy)|super[\s-]*silent|canopy|静音(型|箱|式)|箱式|集装箱/i;
  function titleEnclosure(t) {
    const o = T_OPEN.test(t || ""), c = T_SILENT.test(t || "");
    return o && !c ? "open" : c && !o ? "enclosed" : null;
  }
  // Open / enclosed of a figure: its cell, label or unit cell; else the table title, but not when the header has columns
  // of both kinds (bobig "Open type (MM) | sounproof type (MM)" under a title "... For Home Canopy").
  // `spec.build`: the build catalog.js read from the header lines for a value of `encSpecs` (tran-vo-du-hai-ban, Khoa 12/12/2026:
  // a two-tier header "Open Type | Silent Type" over "Dimension | Weight | Dimension | Weight"); only those values carry it.
  function encOf(L, V, H, ctx, spec) {
    if (spec && (spec.build === "open" || spec.build === "enclosed")) return spec.build;
    const e = enclosureIn(L, V, H);
    if (e) return e;
    if ((OPEN.test(ctx.headerText) || T_OPEN.test(ctx.headerText)) && (SILENT.test(ctx.headerText) || T_SILENT.test(ctx.headerText))) return null;
    return titleEnclosure(ctx.title);
  }
  // A unit of shaft speed. "转" only right after a figure ("1500转"): in "转速" it is the word "speed", not a unit.
  const RPM = /rpm|r\s*\/\s*min|r\.p\.m|转\s*\/\s*分|\d\s*转(?!速)|min-1|v\/p/i;
  // A single shaft speed named in a text ("1500rpm", "1500 r/min"); two different ones → none.
  function rpmIn(s) {
    // "1,500 rpm" is one figure (numOf decides the comma), not "500".
    const v = uniq([...nf(s).matchAll(/(?<![\d.,])(\d{1,2},\d{3}|\d{3,4})\s*(rpm|r\s*\/\s*min|r\.p\.m|转)/gi)].map((m) => numOf(m[1]).n).filter((n) => n != null));
    return v.length === 1 ? v[0] : null;
  }
  const freqIn = (s) => { const v = uniq([...nf(s).matchAll(/\b(50|60)\s*hz\b/gi)].map((m) => Number(m[1]))); return v.length === 1 ? v[0] : null; };

  // ---- result shape ----
  function base(spec) { return { key: spec.key, unit: null, op: null, cond: {}, missing: [], raw: { label: String(spec.label ?? ""), value: String(spec.value ?? "") } }; }
  const miss = (r, ...names) => { for (const n of names) if (!r.missing.includes(n)) r.missing.push(n); return r; };
  // The figures of a value: one number, a range "a-b" / "a~b" / "a to b", or alternatives "a/b". null when no number;
  // { amb } when a number cannot be read.
  function figures(v) {
    const ns = numsIn(v);
    if (!ns.length) return null;
    if (ns.some((x) => x.amb)) return { amb: true };
    if (ns.length === 1) return { num: ns[0].n };
    const between = String(v).slice(ns[0].at + ns[0].tok.length, ns[1].at);
    if (ns.length === 2 && /^\s*[a-zA-Z()°%]*\s*(-|–|—|~|～|to)\s*$/i.test(between)) return { range: [ns[0].n, ns[1].n] };
    return { list: ns.map((x) => x.n) };
  }

  // ---- per key ----
  const FUEL_UNITS = [
    [/gr?\s*\/\s*\(?\s*k\s*w\s*[.·\-]?\s*h|g\/kwh|克\/千瓦/i, "g/kWh"],
    // Nm³ (normal cubic metre, gas at reference conditions) is not m³: kept apart, no conversion.
    [/nm3\s*\/\s*k\s*w\s*[.·]?\s*h/i, "Nm³/kWh"],
    [/m3\s*\/\s*k\s*w\s*[.·]?\s*h/i, "m³/kWh"],
    [/nm3\s*\/\s*h/i, "Nm³/h"],
    [/m3\s*\/\s*h/i, "m³/h"],
    [/kg\s*\/\s*h/i, "kg/h"],
    [/gal\w*\.?\s*\/\s*h|\bgph\b/i, "gal/h"],
    [/(?<![a-z])l\s*\/\s*(?:h|jam\b)|(?<![a-z])lph\b|lit(re|er)s?\s*\/\s*h|升\s*\/\s*小?时/i, "L/h"],
  ];
  const unitBy = (list, ...texts) => { for (const t of texts) { if (!t) continue; for (const [re, u] of list) if (re.test(nf(t))) return u; } return null; };

  function fuel(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    if (/running\s*time|run\s*time|autonomy/i.test(L)) return miss(r, "kind");
    r.unit = unitBy(FUEL_UNITS, V, L, H);
    if (!r.unit) miss(r, "unit");
    r.op = opOf(V);
    // Load: the label names one or more; the cell names one; the key itself (fuel75 / fuel50 come from a "75%" / "50%"
    // written in the label or a cell of the row: catalog.js fromLabelTable) when the texts name none.
    const want = spec.key === "fuel75" ? 75 : spec.key === "fuel50" ? 50 : null;
    const loads = loadsIn(L), vLoads = loadsIn(V).filter((x) => !/^\s*[≤<~≈]?\s*\d[\d.,]*\s*%\s*$/.test(V));
    const f = figures(V.replace(/\d{2,3}\s*%/g, " ").replace(/@/g, " "));
    if (f?.list && loads.length === f.list.length && loads.length > 1) {
      // "Fuel L/h @75% / @100% | 11.9 / 15.8": the figure under the load the key is for (fuel: 100%).
      const w = want || 100, i = loads.findIndex((x) => x.v === w);
      if (i >= 0) { r.num = f.list[i]; r.cond.load = w; }
      else return miss(r, "ambiguous");
    } else if (f?.list && !loads.length && vLoads.length === f.list.length && vLoads.length > 1) {
      // "342.9 / 457.1 L/h (@75% / @100%)": the loads are named in the cell, in the order of its figures.
      const w = want || 100, i = vLoads.findIndex((x) => x.v === w);
      if (i >= 0) { r.num = f.list[i]; r.cond.load = w; }
      else return miss(r, "ambiguous");
    } else if (f?.list) { r.options = f.list; miss(r, "ambiguous"); }
    else if (f?.amb) miss(r, "number");
    else if (f?.range) r.range = f.range;
    else if (f) r.num = f.num;
    else return miss(r, "value");
    if (r.num === 0) { delete r.num; return miss(r, "value"); }
    if (r.cond.load == null) {
      const named = uniq([...loads, ...vLoads].map((x) => x.v));
      if (named.length === 1) r.cond.load = named[0];
      else if (named.length > 1 && want && named.includes(want)) r.cond.load = want;
      else if (!named.length && want) { r.cond.load = want; r.cond.loadFrom = "key"; }
      else if (!named.length && AT_RATING.test(L)) r.cond.load = 100;
      else if (!named.length && /\bmin(imum)?\b|最低/i.test(L)) r.cond.minimum = true;
    }
    const rt = uniq(ratingsIn(L + " " + V + " " + H));
    if (rt.length === 1) r.cond.rating = rt[0];
    if (r.cond.load == null) miss(r, "load");
    return r;
  }

  function noise(spec, ctx, r) {
    // The header's noise title(s) ("dB(A) at 7 mt") name the distance of the column too.
    const HC = headerCells(ctx.header, /noise|db|噪/i).join(" ");
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "", all = `${L} ${V} ${H}`;
    r.unit = /db\s*\(\s*a\s*\)|(?<![a-z])dba\b|(?<![a-z])db\s*a\b/i.test(all) ? "dB(A)" : /(?<![a-z])db\b|分贝/i.test(all) ? "dB" : null;
    if (!r.unit) miss(r, "unit");
    r.op = opOf(V);
    if (/as\s*low\s*as/i.test(V)) r.op = "≥";
    // Figures: only what stands before "@" or "/" ambient part; the distance "7m" is not a figure.
    const vv = V.replace(/@.*$/, "").replace(/\d+(\.\d+)?\s*m\b(?!m)/gi, " ").replace(/[-+]?\d+\s*°\s*c/gi, " ").replace(/\(.*?\)/g, " ");
    const f = figures(vv);
    if (!f) return miss(r, "value");
    if (f.amb) return miss(r, "number");
    if (f.list) { r.options = f.list; miss(r, "ambiguous"); }
    else if (f.range) r.range = f.range; else r.num = f.num;
    const DIST = /(?:^|[^\w.])(\d+(?:\.\d+)?)\s*(m|mt|metres?|meters?|metri|米)(?![a-z])/gi;
    let d = [...all.matchAll(DIST)].map((m) => Number(m[1]));
    const lp = /lp\s*(\d+)\s*m/i.exec(all);
    if (lp) d.push(Number(lp[1]));
    if (!d.length && HC) { d = [...HC.matchAll(DIST)].map((m) => Number(m[1])); if (d.length) r.cond.distanceFrom = "header"; }
    const ds = uniq(d);
    if (ds.length === 1) r.cond.distance_m = ds[0];
    else if (ds.length > 1) r.cond.distances_m = ds;
    if (/\blwa\b|sound\s*power/i.test(all)) r.cond.measure = "LwA";
    else if (/\blpa\b|sound\s*pressure|\blp\s*\d/i.test(all)) r.cond.measure = "LpA";
    const ld = loadsIn(all); if (ld.length === 1) r.cond.load = ld[0].v;
    const enc = encOf(L, V, H, ctx, spec); if (enc) r.cond.enclosure = enc;
    if (r.cond.distance_m == null && !(r.cond.measure === "LwA")) miss(r, "distance");
    return r;
  }

  const LEN_UNIT = (s) => (/(?<![a-z])mm\b|毫米|\(mm/i.test(s) ? "mm" : /(?<![a-z])cm\b|厘米/i.test(s) ? "cm" : /[(（]\s*m\s*[)）]|\d\s*m\b(?!m)|\bmeters?\b|\bmetres?\b|\(米\)|（米）/i.test(s) ? "m" : null);
  function dims(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    r.unit = LEN_UNIT(V) || LEN_UNIT(L) || LEN_UNIT(H);
    if (!r.unit) miss(r, "unit");
    // "4300 × 1600 × 2250mm / 4,300kg" (jiuan-power): the weight after "/" is not a size.
    const vd = V.replace(/\(.*?\)/g, " ").replace(/\/\s*[\d.,]+\s*kgs?\b.*$/i, " ");
    let ns = numsIn(vd);
    if (ns.length !== 3) { const j = joinedDims(vd); if (j) ns = numsIn(j); }
    if (ns.some((x) => x.amb)) return miss(r, "number");
    if (ns.length !== 3) { if (ns.length) r.options = ns.map((x) => x.n); return miss(r, ns.length ? "ambiguous" : "value"); }
    const n = ns.map((x) => x.n);
    // Order from the letters the label writes ("L×W×H", "W x L x H", "长×宽×高"); none written → kept as written.
    const lt = nf(L + " " + H).toUpperCase().replace(/长/g, "L").replace(/宽/g, "W").replace(/高/g, "H");
    const m = lt.match(/\b([LWHM])\s*[*×X]\s*([LWHM])\s*[*×X]\s*([LWHM])\b/) || lt.match(/([LWH])\s*[*×X]\s*([LWH])\s*[*×X]\s*([LWH])/);
    const order = m ? [m[1], m[2], m[3]].map((c) => (c === "M" ? "W" : c)) : null;
    if (order && new Set(order).size === 3) { r.dims = {}; order.forEach((c, i) => (r.dims[c] = n[i])); r.cond.order = order.join("×"); }
    else { r.dims = { asWritten: n }; miss(r, "order"); }
    const enc = encOf(L, V, H, ctx, spec); if (enc) r.cond.enclosure = enc; else miss(r, "enclosure");
    if (/no\s*fuel\s*tank|without\s*(fuel\s*)?tank|不含油箱/i.test(V + " " + L)) r.cond.tank = "excluded";
    return r;
  }

  // A size whose figures a stray space split ("240 0×880×1360", "6200 × 1950 ×3 000", "2255 ×8 70 × 1260", zhengdian n101 /
  // n104 / n108; L1-B2, 24/11/2026): the "×" signs part the cell into exactly three pieces, each only digits with single
  // spaces between them (no decimal point, no other sign), and at least one piece has such a space. The space is then no
  // separator: the digits of a piece are one figure ("240 0" = 2400). Any other cell → null (read as before).
  function joinedDims(v) {
    const parts = String(v).trim().replace(/\s*(mm|cm|m)\.?$/i, "").split(/\s*[×xX*]\s*/).map((x) => x.trim());
    if (parts.length !== 3 || !parts.every((x) => /^\d+( \d+)*$/.test(x)) || !parts.some((x) => / /.test(x))) return null;
    return parts.map((x) => x.replace(/ /g, "")).join(" × ");
  }

  function weight(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "", all = `${L} ${V} ${H}`;
    r.unit = /\bkgs?\b|公斤|千克|\(kg|kg\)|kg$/i.test(V) || /\bkgs?\b|公斤|千克|kg/i.test(L) || /kg/i.test(H) ? "kg" : /\btons?\b|\d\s*t\b|吨/i.test(V + " " + L) ? "t" : /\blbs?\b/i.test(V + " " + L) ? "lb" : null;
    if (!r.unit) miss(r, "unit");
    const f = figures(V.replace(/\(.*?\)/g, " "));
    if (!f) return miss(r, "value");
    if (f.amb) return miss(r, "number");
    if (f.list) { r.options = f.list; miss(r, "ambiguous"); } else if (f.range) r.range = f.range; else r.num = f.num;
    r.op = opOf(V);
    const basis = [[/gross|毛重/i, "gross"], [/\bnet\b|净重/i, "net"], [/\bdry\b|干重/i, "dry"], [/\bwet\b|operating|运行重量|湿重/i, "wet"]].filter(([re]) => re.test(all)).map(([, b]) => b);
    if (basis.length === 1) r.cond.basis = basis[0]; else miss(r, "basis");
    const enc = encOf(L, V, H, ctx, spec); if (enc) r.cond.enclosure = enc; else miss(r, "enclosure");
    return r;
  }

  function disp(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    const u = (s) => (/in3|cu\.?\s*in|cubic\s*inch/i.test(s) ? "in³" : /(?:\b|\d)(?:cc|ccm|ml)(?![a-z\d])(?!\s*\/)|cm3(?!\s*\/)|\bc\.c\.?(?![a-z])(?!\s*\/)/i.test(s) ? "cc" :/\(\s*l\s*\)|\bl\b|\bltrs?\b|\blit(re|er)s?\b|\dl$|升/i.test(s) ? "L" : null);
    // (S8-1, điều phối 22/11/2026) cc / ccm / ml viết liền sau số ("2156ml", "2156ccm") cũng nhận; theo sau bởi "/" ("cm3/min",
    // "cc/rev") là lưu lượng / thể tích mỗi vòng, không phải dung tích: không nhận.
    r.unit = u(V) || u(L) || u(H);
    // Nhãn hai đơn vị "litres (in3)" / "L (cu in)" (soát #1365 N2): số ngoài ngoặc là LÍT như nguồn ghi, số trong ngoặc là inch khối.
    // Không có luật này thì chữ "in3" của nhãn thắng: "9.3" bị đổi như 9,3 in³. Ô "9.3 (567.5)" lấy số đầu, không quy đổi.
    if (/(?<![a-z])(?:l|lit(?:re|er)s?)\s*\(\s*(?:cu\.?\s*in\.?|in\s*3)\s*\)/i.test(L) && !/in3|cu\.?\s*in|cc|cm3|ml/i.test(V)) {
      const two = V.trim().match(/^(\d{1,3}(?:\.\d+)?)\s*(?:\(\s*\d{2,5}(?:\.\d+)?\s*\))?$/);
      // Số trơ ≥ 100 không ngoặc (soát #1389 K3): có thể là số inch khối ghi một mình ("567.5"), không biết đơn vị nào → missing unit.
      if (two && !V.includes("(") && Number(two[1]) >= 100) { r.unit = null; r.num = Number(two[1]); return miss(r, "unit"); }
      if (two) { r.unit = "L"; r.num = Number(two[1]); return r; }
    }
    // Ô lít + số inch khối trong ngoặc (dung-tich-in3, Khoa duyệt 15/12/2026 câu C3 so-hang-tiep): "50.3 litre (3067 in.3)"
    // (tờ Cummins), "14 L (855 in³)" (genlitec), "8.8l (537 cu. in)" (fg-wilson). Số lít như nguồn ghi, không quy đổi; số trong
    // ngoặc là đơn vị phụ. Trước luật này "in.3" đọc ra số thứ ba, "in³" / "cu. in" của ô làm đơn vị thành in³: ô "ambiguous".
    const li = litreIn3(V);
    if (li) { r.unit = "L"; r.num = li.l; return r; }
    // "cm³" / "in³" thành "cm3" / "in3" sau NFKC: số mũ 3 không phải số thứ hai của ô (S8-1; 0 ô như vậy trong cn/ 22/11/2026).
    const f = figures(V.replace(/(cm|in|dm)\s*3(?![\d.,])/gi, "$1"));
    // Khoa's decision 14/11/2026 ("displacement nên default đơn vị là L hoặc cm³ (cc)"): the ONE exception to "never
    // guess a unit from magnitude", for disp only. When the cell, label, header unit line and table title write no unit,
    // every figure 0.4–100 is L and every figure 400–100000 is cc (the bands catalog.js `likely` uses), then the value is
    // read as if the cell wrote that unit; cond.unitFrom = "default" tells users the unit was not read from the source.
    // A cell, label or header unit that writes some other unit ("Displacement (mm)", "排量 (A)") is not "no unit": missing.
    const otherUnit = (s) => /[(\[（【]\s*[a-z°³²/.·%\s]+\s*[)\]）】]|\b(mm|cm|m|kg|kw|kva|hp|ps|rpm|bar|kpa|mpa|v|a)\b|毫米|公斤|(?:cc|ccm|ml|cm3)\s*\//i.test(s);
    if (!r.unit && f && !f.amb && !u(ctx.title) && ![L, V, H].some(otherUnit)) {
      const xs = f.list || f.range || [f.num];
      r.unit = xs.every((x) => x >= 0.4 && x <= 100) ? "L" : xs.every((x) => x >= 400 && x <= 100000) ? "cc" : null;
      if (r.unit) r.cond.unitFrom = "default";
    }
    if (!r.unit) miss(r, "unit");
    if (!f) return miss(r, "value");
    if (f.amb) return miss(r, "number");
    // One displacement in two units (S9 cc-129, 22/11/2026): "23.7 CU. IN. (390 CC)" (gillette): the whole cell is a figure in in³
    // and a figure in cc, one in brackets. Read only when the cc figure is the in³ figure converted and rounded (`sameVolume`): then
    // the cc figure is read (l_from_cc as S8-1) and r.conv.same keeps the in³ figure. Otherwise nothing changes: unit, options and
    // "ambiguous" are as before this rule (the unit is set to cc only after the check passed).
    const two = f.list && f.list.length === 2 ? sameVolume(V) : null;
    if (two) r.unit = "cc";
    else if (f.list || f.range) { r.options = f.list || f.range; return miss(r, "ambiguous"); }
    r.num = two ? two.cc : f.num;
    if (r.unit === "in³" && conv()) {
      const c = conv().compute({ formula: "l_from_cuin", inputs: [{ name: "V_in3", value: r.num }] });
      if (!c.error) { r.conv = { formula: "l_from_cuin", from: { num: r.num, unit: "in³" } }; r.num = c.value; r.unit = "L"; }
    }
    // cc / cm³ / ml → L (Khoa 22/11/2026, S8-1), CHỈ khi đơn vị ghi ở ô, nhãn hay ô đơn vị tiêu đề. Số trơ mà dải mặc định
    // 400–100000 gán "cc" (unitFrom "default") KHÔNG đổi: đó là đoán theo độ lớn, giữ "cc" như trước (chờ Khoa quyết).
    // Số không hợp lý cho cc (điều phối 22/11/2026): có phần thập phân ("2.156 cc" chấm nghìn kiểu châu Âu thành 0,002156 L,
    // "6.7" dưới nhãn "(cc)", "12.500 cm3") hoặc < 20 → không đổi, không so (missing "number"), như trước S8-1.
    if (r.unit === "cc" && r.cond.unitFrom !== "default" && (!Number.isInteger(r.num) || r.num < 20)) return miss(r, "number");
    if (r.unit === "cc" && r.cond.unitFrom !== "default" && conv()?.FORMULAS?.l_from_cc) {
      const c = conv().compute({ formula: "l_from_cc", inputs: [{ name: "V_cc", value: r.num }] });
      if (!c.error) { r.conv = { formula: "l_from_cc", from: { num: r.num, unit: "cc" }, ...(two ? { same: { num: two.in3, unit: "in³" } } : {}) }; r.num = c.value; r.unit = "L"; }
    }
    return r;
  }
  // "a CU. IN. (b CC)" / "b CC (a CU. IN.)", the whole cell (after NFKC: "in³" / "cm³" are "in3" / "cm3") → { in3: a, cc: b } when
  // b is a in cc rounded: a in³ (l_from_cuin, × 1000, the figure as written, no widening of its own) lies within half a unit of b's
  // last digit, and ONE trailing zero of an integer b of 3 digits or more counts as rounding to tens ("390" = 385–395, "1000" =
  // 995–1005, "20" = 19.5–20.5). b must be an integer ≥ 20 (S8-1: else not a cc figure). 23.7 in³ = 388.4 cc → "390" yes; 30 in³ =
  // 491.6 cc → "1000" no; 1 in³ = 16.4 cc → "20" no, "16" no (< 20). Else null: the cell stays "ambiguous" with its two options.
  const IN3_U = String.raw`(?:cu\.?\s*in\.?|in3|cubic\s*inch(?:es)?)`, CC_U = String.raw`(?:cc|ccm|cm3|ml)`, FIG = String.raw`(\d+(?:\.\d+)?)`;
  const IN3_CC = new RegExp(String.raw`^${FIG}\s*${IN3_U}\s*[(（]\s*${FIG}\s*${CC_U}\s*[)）]$`, "i");
  const CC_IN3 = new RegExp(String.raw`^${FIG}\s*${CC_U}\s*[(（]\s*${FIG}\s*${IN3_U}\s*[)）]$`, "i");
  // "a <lít> (b <in³>)", cả ô (sau NFKC "in³" là "in3") → { l: a, in3: b } khi hai số là CÙNG một thể tích: b in³ đổi bằng
  // l_from_cuin lệch a không quá 2 % của a (nguồn làm tròn mỗi số riêng: "37.8 litre (2300 in.3)" = 37,69 L, "19L (1150 in³)" =
  // 18,84 L, "8.8 litre (543 in.3)" = 8,90 L). Lệch hơn, không đủ dạng (đơn vị khác, ba số, ngoặc lạ) → null: ô đọc như trước.
  // Đơn vị lít: l / lt / ltr / litre(s) / liter(s); inch khối: in.3, in3, in 3, cu. in(.), cu.in, cubic inch(es).
  const LIT_IN3 = new RegExp(String.raw`^${FIG}\s*(?:l|lt|ltrs?|lit(?:re|er)s?)\.?\s*[(（]\s*${FIG}\s*(?:in\.?\s*3|cu\.?\s*in\.?|cubic\s*inch(?:es)?)\s*[)）]$`, "i");
  function litreIn3(v) {
    const m = v.match(LIT_IN3);
    if (!m || !conv()) return null;
    const c = conv().compute({ formula: "l_from_cuin", inputs: [{ name: "V_in3", value: +m[2] }] });
    if (c.error || !(+m[1] > 0)) return null;
    return Math.abs(c.value - +m[1]) <= 0.02 * +m[1] ? { l: +m[1], in3: +m[2] } : null;
  }
  function sameVolume(v) {
    const m1 = v.match(IN3_CC), m2 = m1 ? null : v.match(CC_IN3);
    if ((!m1 && !m2) || !conv()) return null;
    const [a, b] = m1 ? [m1[1], m1[2]] : [m2[2], m2[1]];
    if (b.includes(".") || +b < 20) return null;
    const half = b.length >= 3 && b.endsWith("0") ? 5 : 0.5;
    const c = conv().compute({ formula: "l_from_cuin", inputs: [{ name: "V_in3", value: +a }] });
    if (c.error) return null;
    return Math.abs(c.value * 1000 - +b) <= half ? { in3: +a, cc: +b } : null;
  }

  // duong-kinh-hanh-trinh-2 (Khoa 01/12/2026): a mm pair with the inch pair in brackets ("87.0 x 92.4 (3.43 x 3.64)" under the unit
  // cell "mm (in.)", kubota; "110 mm / 132 mm (4,33in / 5,20in)", agco): the mm part as written, no conversion (câu 3). An inch pair
  // with the unit written in the cell and no mm anywhere ("5.67 x 6.5 in", hipower): converted with mm_from_in (câu 2). An inch pair
  // with no unit written is not guessed: it is read as before (no unit).
  const BORE_TWO = /^(.*?\d(?:\s*mm)?)\s*\(\s*(\d+(?:[.,]\d+)?\s*(?:in)?\s*[*×x/]\s*\d+(?:[.,]\d+)?\s*(?:in)?)\s*\)$/i;
  const BORE_IN = /^\d+(?:\.\d+)?\s*[*×x]\s*\d+(?:\.\d+)?\s*(?:in|inch|inches)\.?$/i;
  function bore(spec, ctx, r) {
    const L = nf(spec.label), H = ctx.hUnit || "";
    let V = nf(spec.value);
    const two = V.match(BORE_TWO);
    if (two && (/\din\b/i.test(two[2]) || /\(\s*in\b/i.test(H) || /\(\s*in\b/i.test(L)) && (/mm/i.test(two[1]) || /mm|毫米/i.test(L) || /mm/i.test(H))) V = two[1].trim();
    // An inch pair under a label / unit cell that says mm: two units for one figure, neither is taken.
    const inchCell = BORE_IN.test(V), inch = inchCell && !/mm|毫米/i.test(L) && !/mm/i.test(H);
    r.unit = inch ? "in" : inchCell ? null : /mm|毫米/i.test(V) || /mm|毫米/i.test(L) || /mm/i.test(H) ? "mm" : null;
    if (!r.unit) miss(r, "unit");
    const ns = numsIn(V);
    if (inch && ns.length === 2 && !ns.some((x) => x.amb) && conv()?.FORMULAS?.mm_from_in) {
      const mm = ns.map((x) => conv().compute({ formula: "mm_from_in", inputs: [{ name: "L_in", value: x.n }] }));
      if (!mm.some((c) => c.error)) {
        const sFirst = /stroke|storke|strock|行程/i.test(L) && /bore|缸径|broke/i.test(L) && L.search(/stroke|storke|strock|行程/i) < L.search(/bore|缸径|broke/i);
        const [b, s] = sFirst ? [1, 0] : [0, 1];
        r.bore = { bore: mm[b].value, stroke: mm[s].value };
        r.conv = { formula: "mm_from_in", from: { bore: ns[b].n, stroke: ns[s].n, unit: "in" } };
        r.unit = "mm";
        if (!/bore|缸径|cylinder\s*diameter|broke/i.test(L) && !/stroke|storke|strock|行程/i.test(L)) miss(r, "order");
        return r;
      }
    }
    if (!ns.length) return miss(r, "value");
    if (ns.some((x) => x.amb)) return miss(r, "number");
    const hasB = /bore|缸径|cylinder\s*diameter|broke/i.test(L), hasS = /stroke|storke|strock|行程/i.test(L);
    if (ns.length === 2) {
      // Order as the label writes it ("Bore × Stroke", "缸径*行程"); a label naming stroke first swaps.
      const sFirst = hasS && hasB && L.search(/stroke|storke|strock|行程/i) < L.search(/bore|缸径|broke/i);
      r.bore = sFirst ? { bore: ns[1].n, stroke: ns[0].n } : { bore: ns[0].n, stroke: ns[1].n };
      if (!hasB && !hasS) miss(r, "order");
      return r;
    }
    if (ns.length === 1 && hasB && !hasS) { r.bore = { bore: ns[0].n }; return miss(r, "stroke"); }
    if (ns.length === 1 && hasS && !hasB) { r.bore = { stroke: ns[0].n }; return miss(r, "bore"); }
    r.options = ns.map((x) => x.n);
    return miss(r, "ambiguous");
  }

  function cyl(spec, ctx, r) {
    const V = nf(spec.value);
    // R308: "90° V12": the bank angle is not the count; the count is read with the angle taken out.
    const m = V.replace(/\d{2,3}\s*°/g, " ").match(/\d{1,2}/);
    if (!m) return miss(r, "value");
    r.count = Number(m[0]);
    if (/\bv\b|\dv\b|v\d|\bv-?type|\bvee\b|°\s*v|v型|-v\b/i.test(V)) r.cond.layout = "V";
    else if (/\bl\b|\dl\b|l\d|\bl-|-l\b|in\s*-?\s*line|直列|vertical/i.test(V)) r.cond.layout = "L";
    const a = V.match(/(\d{2,3})\s*°/); if (a) r.cond.angle = Number(a[1]);
    if (!r.cond.layout) miss(r, "layout");
    return r;
  }

  function compr(spec, ctx, r) {
    const V = nf(spec.value);
    // "16.8±1:1" (voltgent n1560–1563; sua-ncc-1512 PR D, Khoa duyệt 15/12/2026): the ratio is the figure before "±", the tolerance
    // after it is kept as written (cond.pm / cond.tol); the "1" of "±1:1" is not the ratio.
    const pmM = V.match(/^\s*(\d+(?:[.,·]\d+)?)\s*±\s*(\d+(?:[.,·]\d+)?)\s*:\s*1\s*$/);
    if (pmM) {
      const n = numOf(pmM[1]), t = numOf(pmM[2]);
      if (n.amb || t.amb) return miss(r, "number");
      r.num = n.n; r.cond.pm = true; r.cond.tol = t.n;
      return r;
    }
    const m = V.match(/(\d+(?:[.,·]\d+)?)\s*:\s*1\b/) || V.match(/^\s*(\d+(?:[.,·]\d+)?)\s*$/);
    if (!m) return miss(r, "value");
    const n = numOf(m[1]); if (n.amb) return miss(r, "number");
    r.num = n.n; // a ratio "x : 1": no unit

    return r;
  }

  function speed(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    // "kWm @ rpm 50Hz Standby | 1,240 @ 1500" (hd-hyundai-infracore): a power and a speed under one title.
    if (/\bkw/i.test(L)) return miss(r, "kind");
    // "| Engine Speed | 1500 rev/min | 1800 rev/min" (tờ Perkins, so-hang-con-thieu): "rev/min" là rpm như ở overspeed.
    const REV = /rev\.?\s*\/\s*min/i;
    r.unit = [V, L, H].some((x) => RPM.test(x) || REV.test(x)) ? "rpm" : null;
    if (!r.unit) miss(r, "unit");
    // "1500rpm(50Hz)/1800rpm(60Hz)": the frequency figures are not speeds.
    const pairs = [...V.matchAll(/(\d{3,4})\s*(?:rpm|r\/min)?\s*\(\s*(50|60)\s*hz\s*\)/gi)];
    const vv = V.replace(/\d+\s*hz/gi, " ").replace(/\(.*?\)/g, " ");
    const f = figures(vv);
    if (!f) return miss(r, "value");
    if (f.amb) return miss(r, "number");
    if (f.list) { r.options = f.list; if (pairs.length === f.list.length) r.cond.freqs = pairs.map((p) => Number(p[2])); }
    else if (f.range) r.range = f.range; else r.num = f.num;
    if (/adjust/i.test(V)) r.cond.adjustable = true;
    return r;
  }

  function voltage(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    if (/hz|频率|\bfre\b/i.test(L) && !/\//.test(V)) return miss(r, "kind");
    r.unit = /\d\s*v\b|\bv\b|vac|volts?\b|伏/i.test(V) || /\(\s*v\s*\)|\[\s*v\s*\]|\bv\b|volt|电压|điện áp|voltage/i.test(L) ? "V" : /\bv\b/i.test(H) ? "V" : null;
    // "voltage" in the label names the quantity, not its unit: only a "V" written counts.
    if (!/\d\s*v\b|\bv\b|vac|volts?\b|伏/i.test(V) && !/\(\s*v\s*\)|\[\s*v\s*\]|\bv\b|（v）/i.test(L) && !/\bv\b/i.test(H)) { r.unit = null; miss(r, "unit"); }
    const kv = /\d\s*kv\b/i.test(V);
    // "380V/400V/415V、10.5kv(Optional)" (superwatt-swt): V and kV in one cell, no single unit for the figures.
    if (kv && /\d\s*v\b/i.test(V.replace(/\d\s*kv\b/gi, ""))) { r.unit = null; miss(r, "unit"); }
    else if (kv) r.unit = "kV";
    // "230V - 3 Phase" (hosem n110; L1-B3, 24/11/2026): a figure written with "phase" / "ph" after it is the phase count, not a
    // voltage (it was read as the range 230-3 V). It is taken out of the figures and kept as the phase of the value.
    const phV = [...V.matchAll(/(?<![\d.])([13])\s*-?\s*(?:phases?|ph)\b/gi)].map((m) => Number(m[1]));
    // "220V / 50Hz": the frequency is not a voltage; "120V / 240V 277V" → "120/240 277" (a "/" joins, a space parts).
    const vt = V.replace(/(?<![\d.])[13]\s*-?\s*(?:phases?|ph)\b/gi, " ").replace(/\(.*?\)/g, " ").replace(/\d+(\.\d+)?\s*hz/gi, " ").replace(/(\d)\s*(k?v|vac|volts?)\b/gi, "$1").replace(/\s*\/\s*/g, "/").replace(/\/\s*$/, "").replace(/^\s*\//, "");
    const groups = vt.split(/[,;，、]|\bor\b|\band\b/i).map((g) => g.trim()).filter((g) => /\d/.test(g));
    const out = [];
    for (const g of groups) {
      const rg = g.match(/^(\d+)\s*v?\s*(?:-|~|～|to)\s*(\d+)\s*v?\b/i);
      // "400-230V" (agestar "Specification 50HZ 400-230V"): falling, the two figures √3 apart = one 400/230 V system written with a
      // dash, not the range 230–400 V. Not read either (sua-ncc-1512 mục 7, Khoa duyệt 15/12/2026, câu C4: để trống).
      if (rg && Number(rg[1]) > Number(rg[2]) && Math.abs(Number(rg[1]) / Number(rg[2]) / Math.sqrt(3) - 1) <= 0.02) return miss(r, "number");
      if (rg) { r.range = [Number(rg[1]), Number(rg[2])]; continue; }
      // "230 400" (two figures with no "/"): two values; "400/230": one system as written.
      for (const part of g.split(/\s+/)) {
        const ns = numsIn(part);
        if (!ns.length) continue;
        if (ns.some((x) => x.amb)) return miss(r, "number");
        out.push(ns.map((x) => x.n));
      }
    }
    if (!out.length && !r.range) return miss(r, "value");
    if (out.length === 1 && out[0].length === 1 && !r.range) r.num = out[0][0];
    else if (out.length) r.options = out; // each item: the figures of one "a/b" system, in the order written
    if (/line\s*to\s*line|l-l|线电压/i.test(L)) r.cond.kind = "line-line";
    const ph = L.match(/([13])\s*-?\s*phase/i); if (ph) r.cond.phase = Number(ph[1]);
    else if (uniq(phV).length === 1) r.cond.phase = phV[0];
    if (/optional|available|switchable|可选/i.test(V + " " + L)) r.cond.choice = true;
    return r;
  }

  function phase(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value);
    const ph = [];
    for (const m of V.matchAll(/\b([13])\s*-?\s*(?:ph\b|phases?\b|相|p\b)|\b(three|single)\b|三相|单相/gi)) ph.push(m[1] ? Number(m[1]) : /three|三/i.test(m[0]) ? 3 : 1);
    // A bare "3" under a title about wires only ("Numbers of Wires") is not a phase count.
    if (!ph.length && /^\s*[13]\s*$/.test(V) && (/phase|相/i.test(L) || !/wire/i.test(L))) ph.push(Number(V.trim()));
    const w = [...V.matchAll(/(\d{1,2})(?:\s*or\s*(\d{1,2}))?\s*-?\s*wires?|(\d)\s*线/gi)];
    if (w.length) r.cond.wires = uniq(w.flatMap((m) => [m[1], m[2], m[3]].filter(Boolean).map(Number)));
    const fq = freqIn(V); if (fq) r.cond.freq = fq;
    const p = uniq(ph);
    if (!p.length) return miss(r, "value");
    if (p.length === 1) r.num = p[0]; else r.options = p;
    return r;
  }

  function pf(spec, ctx, r) {
    const V = nf(spec.value);
    // "1.0(0.8)", "1(0.8)" (bison, acepow, gordon): two factors, which one goes with what is not written.
    const all = uniq([...V.matchAll(/(?:^|[^\d.])(0[.,]\d+|1(?:[.,]0+)?)(?![\d.])/g)].map((m) => Number(m[1].replace(",", "."))));
    if (!all.length) return miss(r, "value");
    if (all.length > 1) { r.options = all; miss(r, "ambiguous"); } else r.num = all[0];
    if (/lag|滞后|inductive/i.test(V)) r.cond.lagging = true;
    if (/lead|超前/i.test(V)) r.cond.leading = true;
    return r;
  }

  // ---- alternator count / speed / air flow (buoc-4-c, 24/11/2026): the figure as written, nothing derived ----
  // Poles and wires: one count ("4", "12 wires") or two written alternatives joined by "or" ("6 or 12"); "12/6", "6 (12 option)" are
  // not read (the cell does not say which is which).
  function count(spec, ctx, r) {
    const V = nf(spec.value).replace(/\s*(poles?|wires?|leads?|线|极)\.?$/i, "");
    const m = V.match(/^(\d{1,2})(?:\s+or\s+(\d{1,2}))?$/i);
    if (!m) return miss(r, "value");
    if (m[2]) r.options = [Number(m[1]), Number(m[2])]; else r.num = Number(m[1]);
    return r;
  }
  // Bearings: a count, or the word for it ("Single", "Single bearing", "单轴承", "Two bearing"): one, two and 单 / 双 are numbers
  // written in words, the same fact as "1" / "2" under "No. of bearings".
  const BEARING_WORD = { single: 1, one: 1, "单": 1, double: 2, two: 2, "双": 2 };
  function bearing(spec, ctx, r) {
    const V = nf(spec.value).toLowerCase().replace(/[\s-]*(bearings?|轴承|支承|支撑)$/, "").replace(/^[一二两]个?/, (x) => (x[0] === "一" ? "one" : "two"));
    const n = /^[12]$/.test(V) ? Number(V) : BEARING_WORD[V];
    if (n == null) return miss(r, "value");
    r.num = n;
    return r;
  }
  // Overspeed: the speed written; the unit only when the cell, label or header writes it.
  function overspeed(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    const m = V.match(/^(\d{1,2},\d{3}|\d{3,4})(?:\s*(?:rpm|r\.?\s*p\.?\s*m\.?|rev\.?\s*\/\s*min|r\s*\/\s*min|min\s*-1|转\s*\/\s*分|转))?\.?$/i);
    if (!m) return miss(r, "value");
    const n = numOf(m[1]);
    if (n.amb) return miss(r, "number");
    r.num = n.n;
    const REV = /rev\.?\s*\/\s*min/i;
    r.unit = [V, L, H].some((x) => RPM.test(x) || REV.test(x)) ? "rpm" : null;
    if (!r.unit) miss(r, "unit");
    return r;
  }
  // Cooling air flow: one figure with the unit written in the cell, else in the label / header; units kept as written (no conversion).
  const AIR_UNIT = /(m\s*(?:3|³)\s*\/\s*(?:s|min|h)|scfm|cfm|l\s*\/\s*s)\b/i;
  const airUnit = (s) => { const m = nf(s).match(AIR_UNIT); return m ? m[1].replace(/\s+/g, "").replace("³", "3").toLowerCase() : null; };
  function airflow(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    const m = V.match(/^(\d+(?:[.,]\d+)*)\s*(?:(m\s*(?:3|³)\s*\/\s*(?:s|min|h)|scfm|cfm|l\s*\/\s*s)\b\.?)?(?:\s*[(（][^)）]*[)）])?$/i);
    if (!m) return miss(r, "value");
    const n = numOf(m[1]);
    if (n.amb) return miss(r, "number");
    r.num = n.n;
    r.unit = (m[2] && airUnit(m[2])) || airUnit(L) || airUnit(H) || null;
    if (!r.unit) miss(r, "unit");
    return r;
  }

  // Trường Khoa duyệt 12/12/2026 (them-truong-chuan): MỘT số (hoặc khoảng "95% ~ 105%"), đơn vị NGUỒN GHI ở ô, nhãn hoặc ô đơn vị
  // (không quy đổi: m³/min, L/s, kPa, mbar, mm H2O, °C, kW, CV, A, %). Ô "193 (6816)" dưới ô đơn vị "m³/min (cfm)": số đầu, đơn vị
  // đầu (số trong ngoặc là đơn vị thứ hai nguồn in kèm). Hai số "405/410" → cả hai (options, missing "ambiguous"). Điều kiện chỉ từ
  // nhãn: mức công suất (prime / standby), tần số ("Cooling Air Flow 60 Hz"). Dấu ≤ / ≥ và "±" giữ ở cond (op, pm).
  const FLOW_UNITS = [[/m\s*3\s*\/\s*min/i, "m³/min"], [/m\s*3\s*\/\s*(?:s|sec)\b/i, "m³/s"], [/m\s*3\s*\/\s*(?:h|hr)\b/i, "m³/h"], [/(?:l|lit(?:re|er)s?)\s*\/\s*(?:s|sec)\b/i, "L/s"],
    [/l\s*\/\s*min/i, "L/min"], [/scfm/i, "scfm"], [/cfm/i, "cfm"], [/kg\s*\/\s*h/i, "kg/h"]]; // scfm ≠ cfm: kept apart, no conversion
  const FIG_UNITS = {
    exhTemp: [[/°\s*c|℃|(?<![a-z])o\s*c(?![a-z])|摄氏/i, "°C"], [/°\s*f|℉/i, "°F"]],
    exhFlow: FLOW_UNITS, intakeAir: FLOW_UNITS, coolAir: FLOW_UNITS,
    backPress: [[/kpa/i, "kPa"], [/mbar/i, "mbar"], [/mm\s*h\s*2\s*o|mm\s*wc/i, "mm H2O"], [/in\.?\s*h\s*2\s*o/i, "in H2O"], [/in\.?\s*hg/i, "in Hg"], [/(?<![a-z])pa(?![a-z])/i, "Pa"], [/(?<![a-z])bar(?![a-z])/i, "bar"]],
    starterKw: [[/(?<![a-z])kw(?![a-z])/i, "kW"], [/(?<![a-z])cv(?![a-z])/i, "CV"], [/(?<![a-z])b?hp(?![a-z])/i, "HP"], [/(?<![a-z])ps(?![a-z])/i, "PS"]],
    chargeA: [[/\d\s*a(?:mps?)?(?![a-z])|[(（]\s*a\s*[)）]|amp/i, "A"]],
    vAdjust: [[/[%％]/, "%"]],
  };
  // Đơn vị đầu tiên của chữ, xét phần NGOÀI ngoặc trước ("kPa (in Hg)" → kPa), không có thì cả chữ ("Exhaust gas flow (L/s)" → L/s).
  const unitIn = (list, s) => { const t = nf(s), out = t.replace(/[(（][^)）]*[)）]/g, " "); for (const x of [out, t]) for (const [re, u] of list) if (re.test(x)) return u; return null; };
  function figure(spec, ctx, r) {
    const list = FIG_UNITS[spec.key], L = nf(spec.label), H = ctx.hUnit || "";
    let V = nf(spec.value).replace(/≧/g, "≥").replace(/≦/g, "≤");
    // Dòng sạc "24V, 35A, negative", "12V/6A(DC)": chỉ phần số + A (đúng một).
    if (spec.key === "chargeA") { const a = [...V.matchAll(/(\d+(?:\.\d+)?)\s*a(?:mps?)?(?![a-z])/gi)]; if (a.length !== 1) return miss(r, a.length ? "ambiguous" : "value"); V = a[0][0]; r.unit = "A"; }
    if (spec.key === "vAdjust" && !/\d/.test(V.replace(/[%％]/g, ""))) return miss(r, "value");
    const op = opOf(V), pm = /±/.test(V);
    // "193 (6816)" / "500 (932)" / "6 (1.8)": the second figure is the source's second unit.
    const two = V.match(/^([^()（）]*?\d[^()（）]*?)\s*[(（]\s*\d+(?:[.,]\d+)?\s*[^()（）]*[)）]\s*$/);
    const main = (two ? two[1] : V).replace(/[(（]\s*(?:℃|°\s*c|dc|a)\s*[)）]/gi, " ");
    // Chữ số của đơn vị ("m3/min", "mm H2O") không phải số.
    const ns = numsIn(main.replace(/m\s*3(?=\s*\/)/gi, " ").replace(/h\s*2\s*o/gi, " ").replace(/[≤≥<>~≈约±]/g, " "));
    if (!ns.length) return miss(r, "value");
    if (ns.some((x) => x.amb)) return miss(r, "number");
    const range = /\d\s*%?\s*(?:~|～|-|–|to)\s*\d/.test(main);
    if (ns.length === 2 && range && ns[0].n < ns[1].n) r.range = [ns[0].n, ns[1].n];
    else if (ns.length === 1) r.num = ns[0].n;
    else { r.options = ns.map((x) => x.n); miss(r, "ambiguous"); }
    if (!r.unit) r.unit = unitIn(list, V) || unitIn(list, H) || unitIn(list, L) || null;
    // Tiêu đề nhiều tầng không thẳng cột (wintpower "Exhaust Gas Temp." trên dòng đơn vị "| KVA/KW | … | ºC | V |"): như soleUnit, chỉ khi
    // cả tiêu đề có ĐÚNG MỘT tiêu đề nhiệt độ và ĐÚNG MỘT ô đơn vị nhiệt độ.
    if (!r.unit && spec.key === "exhTemp") {
      const cells = uniq((ctx.header || []).map((l) => nf(l))).flatMap(cellsOf).map((c) => nf(c)).filter(Boolean);
      const t = cells.filter((c) => /temp|温度/i.test(c)), u = cells.filter((c) => /^[(（]?\s*(?:°\s*c|o\s*c|℃)\s*[)）]?$/i.test(c));
      if (t.length === 1 && u.length === 1 && /exhaust|排气|排烟/i.test(t[0])) { r.unit = "°C"; r.cond.headerUnit = u[0]; }
    }
    if (!r.unit) miss(r, "unit");
    if (op) r.cond.op = op;
    if (pm) r.cond.pm = true;
    const rt = ratingsIn(L);
    if (rt.length === 1) r.cond.rating = rt[0]; else if (rt.length > 1) miss(r, "rating");
    const hz = freqIn(L);
    if (hz) r.cond.hz = hz;
    return r;
  }

  // Alternator altitude (buoc-4-h, 25/11/2026): one figure ("≤ 1000 m", "1,000m"), the operator kept; metres only when the cell, label
  // or header writes them.
  function altitude(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    const m = V.match(/^(?:≤|<=|<)?\s*(\d{1,2},\d{3}|\d{3,5})\s*(m|米|meters?|metres?)?\.?$/i);
    if (!m) return miss(r, "value");
    const n = numOf(m[1]);
    if (n.amb) return miss(r, "number");
    r.num = n.n;
    r.op = opOf(V);
    const M = /(?:^|[^a-z])(m|米|meters?|metres?)(?![a-z])/i;
    r.unit = m[2] || M.test(L.replace(/altitude|海拔/gi, " ").replace(/\(([^)]*)\)/g, " $1 ")) || M.test(H) ? "m" : null;
    if (!r.unit) miss(r, "unit");
    return r;
  }


  // Voltage of the engine's electrical system (buoc-4-d): one figure, 12 / 24 ... V; "DC24V", "24 VDC", "24" under a label that names
  // volts. The unit is read only when the cell, label or header writes it ("V" / "VDC" / "volt"); a bare figure is kept with missing "unit".
  function elecv(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    // "24-volt, negative ground" / "12 volt, negative ground" (tờ Cummins, so-hang-tiep A): chữ "volt" sau gạch nối, và câu cực âm nối
    // mát (không phải số) sau dấu phẩy.
    const m = V.match(/^(?:v?dc\s*)?(\d{1,2}(?:\.\d)?)\s*(?:-\s*volts?|v\s*dc|vdc|volts?|v)?(?:\s*dc)?(?:\s*,\s*negative\s+ground)?$/i);
    if (!m) return miss(r, "value");
    r.num = Number(m[1]);
    r.unit = /\d\s*(?:v|volts?)\b|\bv\s*dc|\bvdc|\bdc\s*\d|volt/i.test(V) || /\(\s*v\s*\)|\bvdc\b|volt|\bv\b|伏/i.test(L + " " + H) ? "VDC" : null;
    if (!r.unit) miss(r, "unit");
    return r;
  }

  function tank(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    // "Fuel Tank running hours: 8/10/12H": a running time, not a capacity.
    if (/running\s*hours?|run\s*time|autonomy/i.test(L)) return miss(r, "kind");
    const hrs = V.match(/(\d+(?:\.\d+)?)\s*(?:[-–~]\s*(\d+(?:\.\d+)?))?\s*\+?\s*(h\b|hrs?\b|hours?\b|小时)/i);
    if (hrs) r.cond.runtime_h = hrs[2] ? [Number(hrs[1]), Number(hrs[2])] : Number(hrs[1]);
    // "4.0 GAL. (15 L.)": the litres the source writes; the gallons kept too.
    const lit = V.match(/(\d+(?:[.,]\d+)?)\s*(l|lt|ltr|litres?|liters?|升)\b\.?/i);
    const gal = V.match(/(\d+(?:[.,]\d+)?)\s*gal/i);
    const vv = V.replace(/\(.*?\)/g, " ").replace(/(\d+(?:\.\d+)?)\s*(?:[-–~]\s*\d+)?\s*\+?\s*(h\b|hrs?\b|hours?\b|小时)/gi, " ");
    // R310: "100-150 L" is a range, not a definite 150 L.
    const litR = V.match(/(\d+(?:[.,]\d+)?)\s*(?:-|–|~|to)\s*(\d+(?:[.,]\d+)?)\s*(l|lt|ltr|litres?|liters?|升)\b\.?/i);
    if (litR) { const a = numOf(litR[1]), b = numOf(litR[2]); if (a.amb || b.amb) return miss(r, "number"); r.range = [a.n, b.n]; r.unit = "L"; }
    else if (lit) { const n = numOf(lit[1]); if (n.amb) return miss(r, "number"); r.num = n.n; r.unit = "L"; if (gal) r.cond.gal = numOf(gal[1]).n; }
    else if (gal) { const n = numOf(gal[1]); if (n.amb) return miss(r, "number"); r.num = n.n; r.unit = "gal"; }
    else {
      const cnt = vv.match(/^\s*(\d)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*$/i);
      if (cnt) { r.cond.count = Number(cnt[1]); r.num = numOf(cnt[2]).n; }
      else {
        const f = figures(vv);
        if (!f) return miss(r, "value");
        if (f.amb) return miss(r, "number");
        if (f.list) { r.options = f.list; miss(r, "ambiguous"); } else if (f.range) r.range = f.range; else r.num = f.num;
      }
      r.unit = /\(\s*l\s*\)|\[\s*l\s*\]|\(\s*lt\s*\)|\blitres?\b|\bliters?\b|\bltr\b|升|\(l\)/i.test(L) || /^l$|^\(l\)$|^lt$|^ltr$/i.test(H) ? "L" : /gal/i.test(L) ? "gal" : null;
    }
    if (r.num == null && !r.range && !r.options) return miss(r, "value");
    if (!r.unit) miss(r, "unit");
    if (/base|integrated|底座|日用/i.test(L + " " + V)) r.cond.type = "base";
    // Bồn của máy trần / có vỏ (Khoa 12/12/2026, them-truong-chuan: như kích thước, khối lượng): ô, nhãn, ô đơn vị, tên bảng.
    const enc = encOf(L, V, H, ctx, spec); if (enc) r.cond.enclosure = enc; else miss(r, "enclosure");
    return r;
  }

  function engPower(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    const lu = (L + " " + H).toLowerCase();
    // Units the label names for "a/b": "(kW/hp)", "(KW/RPM)", "kw/rpm", "kW/r".
    const slash = lu.match(/k\s*w\s*\/\s*(hp|ps|rpm|r\b|r\/min|转)/i);
    const vs = V.match(/^\s*(\d+(?:[.,]\d+)?)\s*(kw|kwm|hp|ps)?\s*\/\s*(\d+(?:[.,]\d+)?)\s*(hp|ps|rpm|r\/min|转|r)?\s*$/i);
    const vRates = [...V.matchAll(/(\d+(?:[.,]\d+)?)\s*(kwm?|hp|ps)\b\s*(prp|prime|cop|esp|standby|ltp)/gi)];
    // "Rated Power/Speed(kw/hp/rpm) | 41/56/1500" (ricardo-weifang, kw-hp-sua Khoa 24/11/2026): the label names the triple, and
    // HP / kW lies in 1.30-1.37 (1 kW = 1.341 HP, 1.36 metric): kW, HP, rpm. Any other ratio stays "ambiguous" as before.
    const t3 = /k\s*w\s*\/\s*hp\s*\/\s*(rpm|r\/min)/i.test(lu) ? V.match(/^\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*$/) : null;
    const t3n = t3 ? [numOf(t3[1]), numOf(t3[2]), numOf(t3[3])] : null;
    // sua-gia-tri-sai-67 (Khoa duyệt 02/12/2026; ricardo-weifang n103 495ZD "36/49/1500" dưới "Rated Power/Speed(kw/rpm)"): nhãn nêu kW + rpm
    // nhưng ô có BA số. Chỉ khi số thứ ba là một tốc độ chuẩn (1000 / 1200 / 1500 / 1800 / 3000 / 3600) và số giữa / số đầu trong 1,30-1,37 (cùng
    // tỉ số kW → mã lực của nhánh kW/hp/rpm): đọc kW + rpm; số giữa KHÔNG có đơn vị trong nguồn nên không vào công suất, không đặt hp.
    // Ô ba số khác dưới nhãn kw/rpm vẫn "ambiguous". Cả `cn/` hôm nay chỉ có đúng một ô này.
    const t3b = !t3 && /k\s*w\s*\/\s*(rpm|r\/min)/i.test(lu) && !/hp|ps/i.test(lu) ? V.match(/^\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*$/) : null;
    const t3bn = t3b ? [numOf(t3b[1]), numOf(t3b[2]), numOf(t3b[3])] : null;
    const t3bOk = t3bn && !t3bn.some((x) => x.amb) && t3bn[0].n > 0 && [1000, 1200, 1500, 1800, 3000, 3600].includes(t3bn[2].n) && t3bn[1].n / t3bn[0].n >= 1.30 && t3bn[1].n / t3bn[0].n <= 1.37;
    // A speed written beside the power in the cell (L1-B1, 24/11/2026: the speed was read as a second power figure):
    // - "47@1500" under "Rated power output (kW@RPM)" (penlucky): the label names the figure after "@" a speed;
    // - "75-118/3000" under "额定功率/转速（kw/rpm）" (yunnei): a range of power, then "/" and the speed the label names;
    // - "18kw/1500" (eastern-lion "Engine power (kW)"): the cell writes kW on the first figure only, and the second is no output of
    //   the same engine (one of 1000 / 1200 / 1500 / 1800 / 3000 / 3600 and over 3 times the first: no standby rating is that).
    //   No speed unit is written anywhere, so the second figure is NOT read as a speed either (missing "speed" stays).
    const at = /k\s*w\s*m?\s*@\s*(rpm|r\/min|转)/i.test(lu) ? V.match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:kwm?)?\s*@\s*(\d+(?:[.,]\d+)?)\s*(?:rpm|r\/min|转)?\s*$/i) : null;
    const rs = slash && /rpm|r|转/i.test(slash[1]) ? V.match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:-|–|~)\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*$/) : null;
    const kwBare = V.match(/^\s*(\d+(?:[.,]\d+)?)\s*kwm?\s*\/\s*(\d{4})\s*$/i);
    const kwSpeed = kwBare && !slash && [1000, 1200, 1500, 1800, 3000, 3600].includes(Number(kwBare[2])) && !numOf(kwBare[1]).amb && Number(kwBare[2]) > 3 * numOf(kwBare[1]).n;
    if (spec.unitMissing) {
      // catalog.js ROW_EXCEPTIONS `unitspec`: the source writes no unit for this figure, so none is read (never kW).
      const ns = [...V.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => numOf(m[0]));
      if (!ns.length || ns.some((x) => x.amb)) return miss(r, "number");
      if (ns.length === 1) r.num = ns[0].n; else r.options = ns.map((x) => x.n);
      r.unit = null;
    } else if (t3n && !t3n.some((x) => x.amb) && t3n[0].n > 0 && t3n[1].n / t3n[0].n >= 1.30 && t3n[1].n / t3n[0].n <= 1.37) {
      r.num = t3n[0].n; r.unit = "kW"; r.cond.hp = t3n[1].n; r.cond.rpm = t3n[2].n;
    } else if (t3bOk) {
      r.num = t3bn[0].n; r.unit = "kW"; r.cond.rpm = t3bn[2].n;
    } else if (at) {
      const a = numOf(at[1]), b = numOf(at[2]);
      if (a.amb || b.amb) return miss(r, "number");
      r.num = a.n; r.unit = "kW"; r.cond.rpm = b.n;
    } else if (rs) {
      const a = numOf(rs[1]), b = numOf(rs[2]), c = numOf(rs[3]);
      if (a.amb || b.amb || c.amb) return miss(r, "number");
      r.range = [a.n, b.n]; r.unit = "kW"; r.cond.rpm = c.n;
    } else if (kwSpeed) {
      r.num = numOf(kwBare[1]).n; r.unit = "kW";
    } else if (vRates.length >= 2) {
      r.unit = uniq(vRates.map((m) => m[2].toLowerCase())).length === 1 ? (/^kw/i.test(vRates[0][2]) ? "kW" : vRates[0][2].toLowerCase() === "hp" ? "hp" : "PS") : null;
      r.options = vRates.map((m) => numOf(m[1]).n);
      r.cond.ratings = vRates.map((m) => ratingsIn(m[3])[0] || null);
    } else if (vs && (vs[4] || slash || vs[2])) {
      const second = (vs[4] || (slash && slash[1]) || "").toLowerCase();
      const a = numOf(vs[1]), b = numOf(vs[3]);
      if (a.amb || b.amb) return miss(r, "number");
      if (/hp|ps/.test(second)) { r.num = a.n; r.unit = "kW"; r.cond[second === "hp" ? "hp" : "PS"] = b.n; }
      // R311: "100 hp / 1500 rpm": the cell's own unit on the first figure stays (hp / PS), only a bare or kW figure is kW.
      else if (/rpm|r|转/.test(second)) { const u1 = (vs[2] || "").toLowerCase(); r.num = a.n; r.unit = u1 === "hp" ? "hp" : u1 === "ps" ? "PS" : "kW"; r.cond.rpm = b.n; }
      else { r.options = [a.n, b.n]; r.unit = /kw/i.test(vs[2] || "") ? "kW" : null; miss(r, "ambiguous"); }
    } else {
      // "1,097 kWm at 1,500 rpm": the speed (with its comma) is not a power figure. "24kW At 1500R.P.M." (hosem n136, L1-B1) too.
      const f = figures(V.replace(/(\bat\b|@)?\s*\d[\d,.]*\s*(rpm|r\.p\.m\.?|r\/min|转)/gi, " ").replace(/\(.*?\)/g, " "));
      if (!f) return miss(r, "value");
      if (f.amb) return miss(r, "number");
      if (f.list) { r.options = f.list; miss(r, "ambiguous"); } else if (f.range) r.range = f.range; else r.num = f.num;
      const u = (s) => (/\bkwm?\b|\dkw|千瓦|\(kw\)|kw\b/i.test(s) ? "kW" : /\bb?hp\b|\dhp/i.test(s) ? "hp" : /\bps\b|\bcv\b|\dcv|马力/i.test(s) ? "PS" : null);
      r.unit = u(V) || u(L) || u(H);
    }
    // HP / PS written alone with two figures ("75/3000" under "Rated power (HP)"): which one is the power is not written, so none is read
    // (buoc-4-d; the speed is not an HP figure, and no HP is taken for a kW).
    if ((r.unit === "hp" || r.unit === "PS") && r.options && !r.cond.ratings && !/k\s*w/i.test(`${L} ${V}`)) { delete r.options; return miss(r, "ambiguous"); }
    if (r.unit === "hp" || r.unit === "PS") {
      const f = r.unit === "hp" ? "kw_from_hp" : "kw_from_ps", name = r.unit === "hp" ? "P_hp" : "P_PS";
      if (r.num != null && conv()) { const c = conv().compute({ formula: f, inputs: [{ name, value: r.num }] }); if (!c.error) { r.conv = { formula: f, from: { num: r.num, unit: r.unit } }; r.num = c.value; r.unit = "kW"; } }
    }
    if (!r.unit) miss(r, "unit");
    if (r.cond.rpm == null) { const n = rpmIn(V) || rpmIn(L) || rpmIn(H) || rpmIn(ctx.headerText) || rpmIn(ctx.title); if (n) r.cond.rpm = n; }
    if (r.cond.rpm == null) miss(r, "speed");
    if (!r.cond.ratings) { const rt = uniq(ratingsIn(L)); if (rt.length === 1) r.cond.rating = rt[0]; }
    return r;
  }

  // Emission: levels with the scale written next to them; no conversion between scales.
  const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 };
  const CN_NUM = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6 };
  const QUAL = [[/\b(epa|us)\b/i, "EPA Tier"], [/\beu\b|97-68|eu-?stage|\beuropean\b/i, "EU Stage"], [/国|\bchina\b|\bcn\b|\bgb\b|中国/i, "CN"], [/\beuro\b/i, "Euro"], [/\bimo\b/i, "IMO"]];
  function levelOf(s) {
    const t = s.trim().toUpperCase();
    const suf = (x) => (x ? (/^F/.test(x) ? "F" : /^I/.test(x) ? "i" : x) : "");
    // Số La Mã + "Final" / "Interim" ("TIER IV FINAL" của winco, "Tier IV Interim"; khi-thai-la-ma, điều phối 15/12/2026) → "4F" / "4i" như
    // số Ả Rập (trước đây ra "4", mất "Final"). Hậu tố là CẢ TỪ hay "F" đứng riêng; "i" liền số La Mã ("IVi") không đọc (chữ i là số La Mã).
    let m = t.match(/^(I{1,3}V?|IV|VI?)\s*([AB]|F\b|FINAL\b|INTERIM\b)?\b/); if (m && ROMAN[m[1]]) return `${ROMAN[m[1]]}${suf(m[2])}`;
    m = t.match(/^([1-6])\s*([AB]|F\b|FINAL|I\b|INTERIM)?/); if (m) return `${m[1]}${suf(m[2])}`;
    m = s.trim().match(/^([一二三四五六])/); if (m) return String(CN_NUM[m[1]]);
    return null;
  }
  function emission(spec, ctx, r) {
    const L = nf(spec.label);
    const V = nf(spec.value).replace(/97\s*\/\s*68\s*\/\s*ec/gi, "97-68-EC");
    const labelQ = QUAL.filter(([re]) => re.test(L)).map(([, q]) => q);
    if (/exempt|non[\s-]*emission|no\s*emission|无排放/i.test(V)) r.cond.exempt = true;
    const out = [];
    for (const seg of V.split(/[/,;，]|\band\b/i)) {
      const q = QUAL.filter(([re]) => re.test(seg)).map(([, x]) => x);
      // Level tokens: "Tier 4 Final", "T3", "Stage IIIA", "国Ⅱ" (NFKC: 国II), "Euro 5", "IMO II", a bare "V".
      // "Tier 4i" / "T4i" (us-gal-tier4i, điều phối 15/12/2026): chữ "i" viết liền là Interim như nguồn ghi → mức "4i" (trước đây
      // token chỉ nhận "4" nên mất chữ "i"; levelOf vốn đọc "4I" thành "4i"). Chỉ "i" LIỀN số và hết từ: "Tier 3 i.e." / "4 in" không khớp.
      const toks = [];
      for (const m of seg.matchAll(/(\bepa\b|\bus\b|\beu\b|\bcn\b|\bchina\b|tier|stage|\bt(?=\s*\d)|国|euro|imo)\s*(?:(stage|tier)\s*)?([ivx]+(?:\s*(?:final\b|interim\b|f\b)|\s*[ab])?|[1-6](?:i\b|\s*(?:[ab]\b|f\b|final\b|interim\b))?|[一二三四五六])/gi)) {
        // R312: the scale word after a qualifier ("EPA Stage III") is kept too, so the conflict check below sees it.
        const lv = levelOf(m[3]); if (lv) toks.push({ word: m[1].toLowerCase(), inner: (m[2] || "").toLowerCase(), lv, text: m[0].trim() });
      }
      if (!toks.length) { const m = seg.match(/^\s*([ivx]+[ab]?|[1-6][ab]?)\s*$/i); if (m && levelOf(m[1])) toks.push({ word: "", lv: levelOf(m[1]), text: m[0].trim() }); }
      if (!toks.length && /^\s*china\s*stage\s*\d/i.test(seg)) { const lv = levelOf(seg.replace(/^\s*china\s*stage\s*/i, "")); if (lv) toks.push({ word: "stage", lv, text: seg.trim() }); }
      for (const t of toks) {
        const W = { 国: "CN", cn: "CN", china: "CN", euro: "Euro", imo: "IMO", eu: "EU Stage", epa: "EPA Tier", us: "EPA Tier" };
        let scale = W[t.word] || null;
        if (!scale) {
          const near = q.filter((x) => !["Euro", "IMO"].includes(x) || x === "IMO");
          if (near.length === 1) scale = near[0];
          else if (!near.length && labelQ.length === 1) scale = labelQ[0];
        }
        // A Stage with the EPA qualifier, or a Tier with EU, is not read as either.
        const isW = (w) => t.word === w || t.inner === w;
        if ((scale === "EPA Tier" && isW("stage")) || (scale === "EU Stage" && isW("tier"))) scale = null;
        out.push({ scale, level: t.lv, text: t.text });
      }
    }
    if (!out.length && !r.cond.exempt) return miss(r, "value");
    if (out.length) r.enum = out;
    if (out.some((x) => !x.scale)) miss(r, "scale");
    return r;
  }

  // For soleUnit, per key: [the label must be a title of this kind, the unit cell, every title of any kind that could
  // take that unit]. A second title able to take the unit leaves the unit to no one.
  const COMP = {
    mm: /bore|缸径|stroke|storke|行程|diameter|dimen|size|尺寸|l\s*[x×*]\s*[wm]\s*[x×*]\s*h|长.{0,3}宽/i,
    L: /displace|排量|swept|oil|机油|润滑油|tank|油箱|coolant|冷却|water|capacity|容量|volume/i,
    kg: /weigh|重量|毛重|净重/i,
    fuel: /consum|油耗|耗油|fuel(?!\s*tank)/i,
    dB: /noise|db|噪|sound/i,
    rpm: /speed|转速|rpm|r\/min|engine\s*(power|output)|柴油机功率|发动机功率/i,
  };
  const FUEL_FAM = [/consum|油耗|耗油|fuel/i, /l\/h|l\/hr|lt\/hr|lph|g\/kw|m3\/h/i, COMP.fuel];
  const FAMILY = { fuel: FUEL_FAM, fuel75: FUEL_FAM, fuel50: FUEL_FAM, noise: [/noise|db|噪/i, /db/i, COMP.dB], dims: [/dimen|size|尺寸/i, /^\W*(mm|cm|m)\W*$/i, COMP.mm],
    weight: [/weigh|重量|毛重|净重|^kgs?$/i, /kg/i, COMP.kg], disp: [/displace|排量|swept/i, /^\W*(l|cc)\W*$/i, COMP.L], tank: [/tank|油箱/i, /^\W*(l|lt|ltr)\W*$/i, COMP.L],
    speed: [/speed|转速/i, /rpm|r\/min/i, COMP.rpm], bore: [/bore|缸径/i, /mm/i, COMP.mm] };

  // Dung tích nước làm mát / dầu bôi trơn (so-hang-tiep D, điều phối 15/12/2026): một số, đơn vị lít như nguồn ghi.
  //   "10.2 litres", "10.2 L", "10.2L", "12 lt", "16 liters", "18 升" → số + "L" (cùng đơn vị, chỉ đổi cách viết; không quy đổi).
  //   Ô chỉ có số ("152.0") mà NHÃN ghi đơn vị lít ("Coolant capacity (l)", "Oil capacity, litres", "机油容量(L)") hay tiêu đề cột ghi
  //   "L" → số + "L" lấy từ nhãn. Ô chỉ có số, không đâu ghi đơn vị → số, missing "unit" (như trước).
  //   Mọi cách viết khác (gallon, quart, khoảng "18-20 L", "Max. 35 liters , Min. 18", hai số, phẩy mơ hồ) → missing "value": bản chuẩn
  //   giữ NGUYÊN VĂN ô như trước (spec-standard.mjs CAPACITY_TEXT), không đoán.
  //   Nhãn hai đơn vị "…, litres (US gal)" (tờ perkins.com; us-gal-tier4i, Khoa chốt 15/12/2026 "lấy đơn vị nhãn dòng") + ô "A (B)"
  //   ("10.2 (2.7)") → A + "L" như nhãn ghi; số trong ngoặc là US gal, không đọc, không quy đổi (như `disp` "litres (in3)", soát #1365
  //   N2). Chỉ ĐÚNG hai số trơn: khoảng "26-30 (6.9-7.9)" vẫn missing "value"; nhãn chỉ ghi "litres" mà ô "A (B)" (không biết B là gì)
  //   vẫn missing "value".
  //   NGOẠI LỆ TƯỜNG MINH nhãn vỡ dòng (perkins-us-gal-vo-dong, Khoa duyệt 15/12/2026, cau-hoi/us-gal-tier4i C1): `US_GAL_SPLIT` dưới,
  //   cờ `usGalSplit` do normalizeRecord gắn. Nhãn chỉ "litres" ở nơi khác vẫn như trên (không nới luật chung).
  const LIT_UNIT = "(?:l|lt|ltr|ltrs|litres?|liters?|升)";
  function capacity(spec, ctx, r) {
    const L = nf(spec.label), V = nf(spec.value), H = ctx.hUnit || "";
    const one = V.match(new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*${LIT_UNIT}\\.?$`, "i"));
    const bare = V.match(/^(\d+(?:[.,]\d+)?)$/);
    const usGal = (/\blit(?:re|er)s?\s*\(\s*US\s*gal\.?\s*\)/i.test(L) || spec.usGalSplit) && V.match(/^(\d+(?:[.,]\d+)?)\s*\(\s*\d+(?:[.,]\d+)?\s*\)$/);
    if (usGal) {
      const n = numOf(usGal[1]);
      if (n.amb) return miss(r, "value");
      r.num = n.n; r.unit = "L";
      return r;
    }
    const m = one || bare;
    if (!m) return miss(r, "value");
    const n = numOf(m[1]);
    if (n.amb) return miss(r, "value");
    r.num = n.n;
    r.unit = one || new RegExp(`\\(\\s*${LIT_UNIT}\\s*\\)|[,，]\\s*${LIT_UNIT}\\s*$|\\b(?:litres?|liters?)\\b|升`, "i").test(L) || /^\W*(l|lt|ltr|litres?|liters?)\W*$/i.test(H) ? "L" : null;
    if (!r.unit) miss(r, "unit");
    return r;
  }

  const BY_KEY = { fuel, fuel75: fuel, fuel50: fuel, noise, dims, weight, disp, bore, cyl, compr, speed, voltage, phase, pf, tank, engPower, emission, poles: count, wires: count, bearing, overspeed, airflow, elecv, altitude, altPhase: phase,
    exhTemp: figure, exhFlow: figure, backPress: figure, intakeAir: figure, coolAir: figure, starterKw: figure, chargeA: figure, vAdjust: figure, coolant: capacity, oil: capacity };

  // One spec { key, label, value } with its table's context { title, header } → the normalized form, or null for a
  // key this layer does not normalize.
  function normalize(spec, ctx = {}) {
    if (!spec || !BY_KEY[spec.key]) return null;
    const header = ctx.header || [];
    const fam = FAMILY[spec.key];
    const hu = headerUnit(spec.label, header) || (fam && fam[0].test(nf(spec.label)) ? soleUnit(header, fam[2], fam[1]) : null);
    // `unitCell`: the unit cell catalog.js read for this value in a label table (same line, or a unit line above), verbatim.
    const c = { title: nf(ctx.title || ""), headerText: nf(header.join(" ")), header, hUnit: hu || spec.unitCell || null };
    const r = base(spec);
    if (hu) r.cond.headerUnit = hu; else if (spec.unitCell) r.cond.unitCell = spec.unitCell;
    DEC_COMMA = spec.decimalComma ? "dec" : ctx.decimalComma != null ? !!ctx.decimalComma : !!decimalCommaEvidence(ctx.rows);
    try { BY_KEY[spec.key](spec, c, r); } finally { DEC_COMMA = false; }
    // catalog.js ROW_EXCEPTIONS `unsurespec` (gia-tri-sai, Khoa 24/11/2026): the source does not say whose figure this is
    // (googol "Weight (kg)": engine or set). The figure is read as written, but missing "confirm": nothing compares with it.
    if (spec.unconfirmed) miss(r, "confirm");
    // catalog.js HEADING_KEYS `doubt` (sua-3-nhan-thong-so lượt 2, Khoa duyệt 12/12/2026): westinpower ghi "L/min" cho khí nạp, đơn vị nghi sai
    // ở nguồn → "chưa đọc được": không số, không đơn vị, không quy đổi; đơn vị nguồn ghi giữ ở cond.unitWritten, chữ nguồn ở raw.
    if (spec.unitDoubt) {
      if (r.unit) r.cond.unitWritten = r.unit;
      for (const k of ["num", "range", "options"]) delete r[k];
      r.unit = null;
      r.missing = r.missing.filter((m) => m !== "unit");
      miss(r, "unitDoubt");
    }
    if (!Object.keys(r.cond).length) delete r.cond;
    return r;
  }
  // The first cell of a table's rows that writes a decimal comma: a whole cell that is one number with a comma and one
  // or two digits after it ("3,51 l/h", "12,5", "≤ 4,2"), or "0,ddd" ("0,667 L"). A list "220,230,240" is not one.
  function decimalCommaEvidence(rows) {
    // A row "Displacement: 1,642 L" (no bars, as catalog.js cellsOf reads it): label, then the value cells.
    const cells = (line) => { const s = String(line || "").trim(); if (s.startsWith("|")) return cellsOf(s); const m = s.match(/^([^:：]{2,60})[:：]\s*(.+)$/); return m ? [m[1], ...m[2].split("|")] : [s]; };
    for (const line of rows || []) for (const cell of cells(line)) {
      const x = nf(cell);
      if (/^[≤<~≈]?\s*\d+,\d{1,2}\s*[a-z%/.()°³²·]*\s*$/i.test(x) || /^[≤<~≈]?\s*0,\d+\s*[a-z%/.()°³²·]*\s*$/i.test(x)) return { line, cell: x };
    }
    return null;
  }
  // Every spec of a catalog record (GenbidCatalog.fromSupplier) with the record's table context. `rows`: all rows of the
  // record's table (s.specTables[o.table].rows), for the decimal-comma evidence; a label table carries them itself.
  function normalizeRecord(o, rows) {
    const rs = rows || o.lines?.rows || (o.line ? [o.line] : []);
    const ctx = { title: o.title, header: o.header || o.lines?.header || [], decimalComma: !!decimalCommaEvidence(rs) };
    return (o.specs || []).map((s) => normalize(usGalSplitOf(o, s) ? { ...s, usGalSplit: true } : s, ctx)).filter(Boolean);
  }
  // Nhãn "…, litres (US gal)" VỠ DÒNG ở tệp nguồn (perkins-us-gal-vo-dong, Khoa duyệt 15/12/2026, cau-hoi/us-gal-tier4i C1 nhánh
  // dieu-phoi): tờ perkins.com ghi "| Total lubricating oil capacity, litres | 62 (16.4) | 68 (18)" rồi "(US gal)" một mình ở hàng sau
  // (sources/perkins/1090.md dòng 67–68; 1057.md dòng 77–78 "| Total coolant capacity, litres | 2.6 (0.7) …" + "(US gal)"), nên bảng chỉ
  // có nhãn "…, litres" và luật "litres (US gal)" của capacity() không áp. NGOẠI LỆ TƯỜNG MINH từng dòng: NCC + n + dòng bảng NGUYÊN VĂN
  // (bảng tờ một model, maker-datasheets) + khoá + nhãn + ô nguyên văn; dòng đổi (nguồn cào lại) → hết hiệu lực, đọc như cũ. Đọc như
  // luật US gal: số đầu + "L", số trong ngoặc không đọc / không quy đổi. Test: suppliers/perkins-us-gal-vo-dong.test.mjs.
  const US_GAL_SPLIT = [
    // dầu 2806A-E18TAG1A / TAG2 / TAG3 (tờ "Datasheet: 2806A-E18TAGx — Perkins")
    { supplierId: "perkins", n: 1090, key: "oil", label: "Total lubricating oil capacity, litres", value: "62 (16.4)" },
    // dầu 2806A-E18TTAG4 / 5 / 6 / 7
    { supplierId: "perkins", n: 1090, key: "oil", label: "Total lubricating oil capacity, litres", value: "68 (18)" },
    // nước làm mát 403J-07G
    { supplierId: "perkins", n: 1057, key: "coolant", label: "Total coolant capacity, litres", value: "2.6 (0.7)" },
    // nước làm mát 403F-15G
    { supplierId: "perkins", n: 1057, key: "coolant", label: "Total coolant capacity, litres", value: "6.0 (1.6)" },
  ].map((x) => ({ ...x, line: `| ${x.label} | ${x.value}` }));
  function usGalSplitOf(o, s) {
    return US_GAL_SPLIT.some((x) => o.supplierId === x.supplierId && o.n === x.n && String(o.line ?? "").trim() === x.line && s.key === x.key && s.label === x.label && String(s.value) === x.value);
  }
  // Genset power of a record as catalog.js powersIn read it: flags only, the reading is unchanged. "rating" when only an
  // unnamed ("rated") pair was read, "freq" when neither row nor table names 50 / 60 Hz.
  function powerFlags(o) {
    const missing = [];
    if (!o.power) missing.push("value");
    else if (!o.power.prime && !o.power.standby) missing.push("rating");
    if (o.freq == null) missing.push("freq");
    return { key: "power", missing };
  }
  // A normalized value has a figure (or a level for emission).
  const hasValue = (r) => r && (r.num != null || r.range || r.options || r.enum || r.dims || r.bore || r.count != null || r.cond?.exempt);

  // Internal check of ONE engine row (depco-sua, Khoa 17/11/2026): cylinders × π/4 × bore² × stroke against the displacement
  // the same row gives. Off by more than `tol` (5%): the row contradicts itself, so none of its cylinders / bore / displacement
  // may count as a figure against other suppliers (a figure of it cannot be told from the others). `norm` = normalizeRecord's
  // output of one row; displacement only in litres as written, or with no unit (the "loose" reading of quality.mjs).
  // Null when the row lacks one of the four numbers. Every figure is read, none is guessed.
  function selfCheck(norm, tol = 0.05) {
    const get = (k) => (norm || []).find((r) => r.key === k && !r.missing.some((m) => m !== "unit" && m !== "layout"));
    const z = get("cyl")?.count, b = get("bore")?.bore, d = get("disp");
    const bb = b?.bore, st = b?.stroke, L = d && d.num != null && (d.unit === "L" || !d.unit) ? d.num : null;
    if (!(z > 0) || !(bb > 0) || !(st > 0) || !(L > 0)) return null;
    const calc = Math.PI / 4 * bb * bb * st * z / 1e6;
    const gap = Math.abs(calc - L) / L;
    return { cyl: z, bore: bb, stroke: st, disp: L, calc: Math.round(calc * 1000) / 1000, gap: Math.round(gap * 1000) / 1000, bad: gap > tol };
  }

  root.GenbidSpecNorm = { KEYS, normalize, normalizeRecord, powerFlags, hasValue, headerUnit, numOf, decimalCommaEvidence, selfCheck };
})(typeof window !== "undefined" ? window : globalThis);

// Bộ lọc tab Động cơ của Danh mục (loc-dong-co, Khoa 14/12/2026): tỉ số nén, xi lanh (+ bố trí), tiêu chuẩn khí thải, điều tốc,
// làm mát, khởi động, tốc độ quay, hệ thống nạp khí (Khoa 14/12/2026). Hàm thuần, dùng chung cho trang (window.GenbidLocDongCo), catalog-worker.js và Node (test).
// - Mỗi model một bộ KHOÁ LỌC: { compr: [số], cyl: [số], lay: ["L" | "V"], emis: [id], gov: [id], cool: [id], start: [id],
//   speed: [số], asp: [id] } (trường rỗng thì không có). Khoá của số / chữ không xếp được là "khac"; model không ghi trường = không có khoá.
// - Nguồn = thứ màn chi tiết động cơ hiện (catGroups của index.html): `keysOf(e)` đọc e.specs (chữ nguyên văn, đường cũ);
//   `withStd(k, groups)` thay xi lanh / tỉ số nén / tốc độ bằng số của bản chuẩn khi chi tiết hiện nhóm bản chuẩn.
// - Số và thang khí thải đọc bằng web/spec-norm.js (GenbidSpecNorm; không viết luật thứ hai). Điều tốc / làm mát / khởi động: chỉ
//   theo CHỮ nguồn (bảng xếp nhóm ở nghiem-thu/loc-dong-co.md); không suy từ mã động cơ, không đoán; chữ không xếp được = "khac".
// - Nạp khí: theo CHỮ nguồn, ba giá trị của bản chuẩn (spec-fields.json `aspiration`: natural / turbo / turbo_aftercooled).
// - Xi lanh / tỉ số nén / nạp khí chỉ lấy GIÁ TRỊ CHÍNH (nạp khí: nhóm nhiều NCC nhất sau khi xếp, `aspMain`) (giá trị in đậm, bằng phiếu thì cả hai; điều phối 14/12/2026); bố trí = bố trí nhiều
//   NCC nhất trong mọi giá trị có ghi bố trí (`layOf`); trường khác lấy mọi giá trị nguồn ghi (`matches`: khớp khi BẤT KỲ giá trị nào khớp).
// - Thang khí thải không quy đổi lẫn nhau; mức không kèm EPA / EU / China là nhóm riêng "… (không rõ thang)" (luật Khoa 14/11).
(function (root) {
  "use strict";

  const SN = () => root.GenbidSpecNorm;
  const FIELDS = ["compr", "cyl", "lay", "emis", "gov", "cool", "start", "speed", "asp"];
  const OTHER = "khac", NONE = "none";

  // ---------- Điều tốc / làm mát / khởi động: nhóm theo chữ nguồn ----------
  const nf = (s) => String(s == null ? "" : s).normalize("NFKC").replace(/\s+/g, " ").trim();
  const GOV = { mech: "Cơ khí", elec: "Điện tử", ecu: "ECU (phun điện tử)" };
  // ECU: chữ ECU / ECM / EMS, common rail, bơm cao áp đơn (unit pump) = phun điện tử; khi có, chữ "electronic" đi kèm là của nó.
  const GOV_ECU = /\becu\b|\becm\b|\bems\s*\d?\b|common[\s-]*rail|unit[\s-]*pump|电控/i;
  const GOV_ELEC = /electr|电子|电调/i;
  const GOV_MECH = /mm?echan|机械/i;
  function govOf(text) {
    const t = nf(text), out = [];
    if (GOV_ECU.test(t)) out.push("ecu");
    else if (GOV_ELEC.test(t)) out.push("elec");
    if (GOV_MECH.test(t)) out.push("mech");
    return out.length ? out : [OTHER];
  }
  const COOL = { water: "Nước (két nước)", air: "Không khí" };
  // Hai môi chất trong một ô ("air-water", "oil to air & air to air"): là bộ làm mát khí nạp / dầu, không nói kiểu làm mát động cơ.
  const COOL_MIX = /air\s*[-/]\s*water|water\s*[-/]\s*air|\bto\s+air\b|\bair\s+to\b/i;
  const COOL_WATER = /water|liquid|radiator|wasser|水冷|循环水|冷却水/i;
  const COOL_AIR = /air[\s-]*cool|风冷|luftgek/i;
  // Bộ làm mát khí nạp ghi kèm kiểu làm mát động cơ ("Water-cooled, turbocharged, air to air intercooled"): bỏ cụm intercooler /
  // aftercooler trước khi đọc, để chữ "air to air" của nó không đẩy cả ô sang Khác (soát #1668 điểm 2, Khoa 14/12/2026).
  const COOL_IC = /\b(?:air|water|oil)[\s-]*(?:to|[-/])[\s-]*(?:air|water)[\s-]*(?:charge[\s-]*)?(?:inter|after)[\s-]*cool\w*/gi;
  // Cụm làm mát khí nạp "charge air cooled / cooler / cooling" ("Jacket Water and Charge Air Cooled", Hyundai P126TI): cũng bỏ trước
  // khi đọc, để chữ "air cooled" của nó không thêm "Không khí" cho động cơ làm mát bằng nước (sua-nho-1512-2 PR 2, Khoa 15/12/2026).
  const COOL_CAC = /\bcharge[\s-]*air[\s-]*cool\w*/gi;
  function coolOf(text) {
    const t = nf(text).replace(COOL_IC, " ").replace(COOL_CAC, " "), out = [];
    if (COOL_MIX.test(t)) return [OTHER];
    if (COOL_WATER.test(t)) out.push("water");
    if (COOL_AIR.test(t)) out.push("air");
    return out.length ? out : [OTHER];
  }
  const START = { e12: "Điện 12 V", e24: "Điện 24 V", e: "Điện, không ghi điện áp", air: "Khí nén", recoil: "Đề tay / giật nổ" };
  // Điện áp ghi ở ô ("24V", "DC24V", "24 volt", "12V/24V options", "12/24V options"): một hệ khởi động có điện áp là khởi động điện.
  const V12 = /(?<![\d.])12\s*(?:v\b|vdc\b|volts?\b|\/\s*24\s*v)|dc\s*12\s*v/i;
  const V24 = /(?<![\d.])24\s*(?:v\b|vdc\b|volts?\b)|dc\s*24\s*v|12\s*v?\s*\/\s*24\s*v/i;
  const S_ELEC = /electr|电启动|电起动|电|battery|starter|\bmotor\b|key\s*start/i;
  const S_AIR = /air[\s-]*(?:start|motor)|pneumatic|气动|压缩空气/i;
  // Cụm khởi động khí nén ("Air starter", "Air motor start"): bỏ trước khi tìm chữ của khởi động điện (starter / motor), để không
  // xếp khí nén vào Điện (soát #1668 điểm 1, Khoa 14/12/2026).
  const S_AIR_PHRASE = /\b(?:air|pneumatic)[\s-]*(?:start(?:er|ing)?(?:[\s-]*motor)?|motor(?:[\s-]*start(?:er|ing)?)?)\b/gi;
  const S_RECOIL = /recoil|manual|hand\s*start|手/i;
  function startOf(text) {
    const t = nf(text), out = [];
    const v12 = V12.test(t), v24 = V24.test(t);
    if (v12) out.push("e12");
    if (v24) out.push("e24");
    if (!v12 && !v24 && S_ELEC.test(t.replace(S_AIR_PHRASE, " "))) out.push("e");
    if (S_AIR.test(t)) out.push("air");
    if (S_RECOIL.test(t)) out.push("recoil");
    return out.length ? out : [OTHER];
  }

  // ---------- Nạp khí: ba giá trị của bản chuẩn ----------
  // Nhãn như chi tiết tổ máy (to-may.js). Luật: "turbo" / "增压" / "supercharged" / mã TA, TAA, LTA, TTA = tăng áp (như aspKind của
  // suppliers/spec-wants.mjs, luật hút khí tự nhiên #1671); thêm chữ làm mát khí nạp (aftercooled, intercooled, charge air cooled,
  // air-to-air, water/air, A2A, CAC, low temperature, 中冷, 后冷) = "Tăng áp, làm mát khí nạp"; "No-Intercooling" = tăng áp.
  // "Natural" / "自然" / NA = hút khí tự nhiên ("natural cooled" là làm mát, không phải nạp khí). Không đoán (như bản chuẩn): ô nêu cả tự nhiên và tăng áp, ô chỉ ghi làm mát khí nạp ("Aftercooled"), ô bị cắt cụt
  // ("Turbocharged and", "Turbocharged with", "Turbo,") = Khác.
  const ASP = { natural: "Hút khí tự nhiên", turbo: "Tăng áp", turbo_aftercooled: "Tăng áp, làm mát khí nạp" };
  const ASP_CODE = /\b[LT]?TAA?\b|\bT\s*C\s*A\b/;
  const ASP_TURBO = /turbo|增压|super[\s-]*charg/i;
  const ASP_NOIC = /\b(?:no|non)[\s-]*(?:inter|after)[\s-]*cool\w*/gi;
  const ASP_IC = /(?:inter|after|iner)[\s-]*coo|charg\w*[\s-]*air[\s-]*cool|charge[\s-]*(?:air[\s-]*)?cool|chargecool|air[\s-]*(?:to|[-/])[\s-]*(?:air|water)|water[\s-]*[-/][\s-]*air|\bA2[AW]\b|\bCAC\b|low[\s-]*temperat|中冷|后冷/i;
  const ASP_NAT = /natur(?!al[\s-]*cool)|自然|\bNA\b|non[\s-]*turbo/i;
  const ASP_CUT = /(?:\band|&|﹠|\bwith|[,，、]|\bair|\bcharge|\blow|\bto|-)\s*$/i;
  function aspOf(text) {
    const raw = nf(text), t = raw.replace(ASP_NOIC, " ").trim(), noic = t !== raw.trim(), code = ASP_CODE.test(t), turbo = code || ASP_TURBO.test(t), nat = ASP_NAT.test(t);
    if (turbo && nat) return [OTHER];
    if (nat) return ["natural"];
    if (!turbo) return [OTHER];
    if (ASP_IC.test(t) || code) return ["turbo_aftercooled"];
    return !noic && ASP_CUT.test(t) ? [OTHER] : ["turbo"];
  }

  // ---------- Khí thải: thang + mức của spec-norm ----------
  const ROMAN = ["", "I", "II", "III", "IV", "V", "VI"];
  const SCALES = ["EPA Tier", "EU Stage", "CN", "Euro", "IMO"];
  // Mức spec-norm ("3", "3A", "4F", "4i") → chữ hiện.
  const lvRoman = (lv) => { const m = String(lv).match(/^(\d)(.*)$/); return m ? ROMAN[Number(m[1])] + m[2] : String(lv); };
  const lvTier = (lv) => String(lv).replace(/F$/, " Final").replace(/i$/, " Interim");
  function emisLabel(id) {
    if (id === "exempt") return "Miễn (không áp tiêu chuẩn)";
    if (id === OTHER) return "Khác";
    const [scale, lv] = id.split("|");
    if (scale === "EPA Tier") return `EPA Tier ${lvTier(lv)}`;
    if (scale === "EU Stage") return `EU Stage ${lvRoman(lv)}`;
    if (scale === "CN") return `China ${lv}`;
    if (scale === "Euro") return `Euro ${lvRoman(lv)}`;
    if (scale === "IMO") return `IMO ${lvRoman(lv)}`;
    if (scale === "?tier") return `Tier ${lvTier(lv)} (không rõ thang)`;
    if (scale === "?stage") return `Stage ${lvRoman(lv)} (không rõ thang)`;
    return `Mức ${lvRoman(lv)} (không rõ thang)`;
  }
  // Một ô khí thải { label, value } → [id]. Mức không kèm thang: chữ nguồn ghi "Tier" / "T3" → "?tier", "Stage" → "?stage".
  function emisOf(v) {
    const r = SN() && SN().normalize({ key: "emission", label: v.label, value: v.value });
    if (!r) return [OTHER];
    const out = [];
    if (r.cond && r.cond.exempt) out.push("exempt");
    for (const x of r.enum || []) {
      const word = /tier|^t\s*\d/i.test(x.text) ? "?tier" : /stage/i.test(x.text) ? "?stage" : "?";
      const id = `${x.scale || word}|${x.level}`;
      if (!out.includes(id)) out.push(id);
    }
    return out.length ? out : [OTHER];
  }

  // ---------- Số: tỉ số nén, xi lanh, tốc độ (đường cũ: chữ e.specs qua spec-norm) ----------
  // Dải chỉ chặn chữ hỏng, cùng dải của bản chuẩn (spec-std.js READ_COMPR / cylOf / speedOf).
  const okCompr = (n) => Number.isFinite(n) && n >= 4 && n <= 30;
  const okCyl = (n) => Number.isInteger(n) && n >= 1 && n <= 40;
  const okSpeed = (n) => Number.isFinite(n) && n >= 300 && n <= 6000;
  const norm = (key, v) => (SN() ? SN().normalize({ key, label: v.label, value: v.value }) : null);
  const add = (a, x) => { if (!a.includes(x)) a.push(x); };
  function oldNums(key, v) {
    const r = norm(key, v);
    if (!r) return [];
    if (key === "cyl") return r.count != null && okCyl(r.count) ? [r.count] : [];
    const ok = key === "compr" ? okCompr : okSpeed;
    // Tốc độ "3000 3600" / "1500/1800" (options) và "3000~3600" (khoảng): mỗi số nguồn ghi là một giá trị.
    const xs = r.num != null ? [r.num] : r.options || r.range || [];
    return xs.filter(ok);
  }

  // GIÁ TRỊ CHÍNH của một nhóm e.specs (điều phối 14/12/2026, soát ảnh #1668): giá trị danh sách in đậm = values[0] (catalog.js sắp theo
  // số NCC rồi số dòng) cùng mọi giá trị NGANG số NCC với nó. Dùng cho hằng số của động cơ (xi lanh, bố trí, tỉ số nén); tốc độ, khí
  // thải, điều tốc, làm mát, khởi động giữ mọi giá trị (một động cơ có nhiều phiên bản thật).
  const nSup = (v) => (Array.isArray(v.suppliers) ? v.suppliers.length : Number(v.suppliers) || 0);
  const mainOf = (vals) => (vals.length ? vals.filter((v) => nSup(v) === nSup(vals[0])) : vals);
  const MAIN_KEYS = new Set(["cyl", "compr"]);
  // Nạp khí: giá trị chính đếm theo GIÁ TRỊ ĐÃ XẾP (như bản chuẩn đếm NCC mỗi giá trị chuẩn, như bố trí `layOf`): NCC khác nhau ghi
  // mỗi nhóm, nhóm nhiều NCC nhất, bằng thì cả hai. Ô Khác (cắt cụt, không đọc được) chỉ ra Khác khi không ô nào của model đọc được.
  function aspMain(vals) {
    const by = new Map();
    for (const v of vals) for (const x of aspOf(v.value)) {
      const s = by.get(x) || { ids: new Set(), n: 0 };
      if (Array.isArray(v.suppliers)) v.suppliers.forEach((y) => s.ids.add(y)); else s.n += Number(v.suppliers) || 0;
      by.set(x, s);
    }
    const ok = [...by].filter(([x]) => x !== OTHER), pool = ok.length ? ok : [...by];
    const cnt = pool.map(([x, s]) => [x, s.ids.size + s.n]), best = Math.max(0, ...cnt.map(([, n]) => n));
    return cnt.filter(([, n]) => n === best).map(([x]) => x);
  }
  // Bố trí xi lanh đọc RIÊNG khỏi số xi lanh (soát #1668, Khoa 14/12/2026): giá trị chính của số xi lanh thường là "16" không ghi
  // bố trí, còn "16V" của nguồn khác mới ghi; lấy theo values[0] thì mất bố trí (1.045 / 1.670 model khi chưa có bản chuẩn). Luật
  // như bản chuẩn (withStd / topLayouts): trong MỌI giá trị có ghi bố trí, bố trí có nhiều NCC nhất (NCC khác nhau đếm một lần),
  // bằng thì cả hai.
  function layOf(vals) {
    const by = new Map();
    for (const v of vals) {
      const lay = norm("cyl", v)?.cond?.layout;
      if (lay !== "L" && lay !== "V") continue;
      const s = by.get(lay) || { ids: new Set(), n: 0 };
      if (Array.isArray(v.suppliers)) v.suppliers.forEach((x) => s.ids.add(x)); else s.n += Number(v.suppliers) || 0;
      by.set(lay, s);
    }
    const cnt = [...by].map(([l, s]) => [l, s.ids.size + s.n]);
    const best = Math.max(0, ...cnt.map(([, n]) => n));
    return cnt.filter(([, n]) => n === best).map(([l]) => l);
  }
  // Khoá lọc của một model theo e.specs (chữ nguyên văn của danh mục).
  function keysOf(e) {
    const k = {};
    const put = (f, x) => add((k[f] ||= []), x);
    for (const g of (e && e.specs) || []) {
      const vals = MAIN_KEYS.has(g.key) ? mainOf(g.values || []) : g.values || [];
      if (g.key === "compr" || g.key === "speed") for (const v of vals) { const ns = oldNums(g.key, v); if (ns.length) ns.forEach((n) => put(g.key, n)); else put(g.key, OTHER); }
      else if (g.key === "cyl") {
        for (const v of vals) { const ns = oldNums("cyl", v); if (ns.length) ns.forEach((n) => put("cyl", n)); else put("cyl", OTHER); }
        layOf(g.values || []).forEach((x) => put("lay", x));
      }
      else if (g.key === "emission") for (const v of vals) emisOf(v).forEach((x) => put("emis", x));
      else if (g.key === "gov") for (const v of vals) govOf(v.value).forEach((x) => put("gov", x));
      else if (g.key === "cooling") for (const v of vals) coolOf(v.value).forEach((x) => put("cool", x));
      else if (g.key === "start") for (const v of vals) startOf(v.value).forEach((x) => put("start", x));
      else if (g.key === "asp") aspMain(g.values || []).forEach((x) => put("asp", x));
    }
    for (const f of ["compr", "cyl", "speed"]) if (k[f]) k[f].sort((a, b) => (a === OTHER) - (b === OTHER) || a - b);
    return k;
  }

  // Thay xi lanh / tỉ số nén / tốc độ bằng nhóm bản chuẩn mà chi tiết đang hiện (`groups` = catGroups(e): nhóm có `std`). Xi lanh / tỉ số
  // nén: chỉ GIÁ TRỊ CHÍNH = `std.top` (số chi tiết / danh sách in đậm, bằng phiếu thì cả hai); tỉ số nén gộp làm tròn: số đại diện + các
  // số nguồn ghi cùng giá trị (`members`). Tốc độ: mọi số. Bố trí xi lanh (trường riêng `layouts`): bố trí nhiều NCC nhất (bằng thì cả).
  const LAY = { inline: "L", V: "V" };
  function topLayouts(list) {
    const ok = list.filter((l) => LAY[l.value]), sup = ok.filter((l) => !l.oneSource), pool = sup.length ? sup : ok;
    const best = Math.max(0, ...pool.map((l) => Number(l.suppliers) || 0));
    return pool.filter((l) => !sup.length || (Number(l.suppliers) || 0) === best);
  }
  function withStd(k, groups) {
    let out = null;
    for (const g of groups || []) {
      if (!g || !g.std || !["compr", "cyl", "speed"].includes(g.key)) continue;
      out ||= { ...k };
      const ns = [], top = g.key === "speed" ? null : new Set(g.std.top || []);
      for (const v of g.values || []) {
        if (top && !top.has(v.n)) continue;
        if (Number.isFinite(v.n)) add(ns, v.n);
        // Ô hai tốc độ / khoảng của bản chuẩn (`nums`, dong-co-chuan-hoa-43): mỗi số nguồn ghi là một giá trị, như đường cũ (`oldNums`).
        for (const x of v.nums || []) if (Number.isFinite(x)) add(ns, x);
        for (const m of v.members || []) if (Number.isFinite(m.n)) add(ns, m.n);
      }
      ns.sort((a, b) => a - b);
      if (ns.length) out[g.key] = ns; else delete out[g.key];
      if (g.key === "cyl") { const ls = []; for (const l of topLayouts(g.std.layouts || [])) add(ls, LAY[l.value]); if (ls.length) out.lay = ls; else delete out.lay; }
    }
    return out || k;
  }

  // ---------- Số của HÃNG (man-dong-co-3, Khoa duyệt 14/12/2026) ----------
  // Chi tiết động cơ in đậm SỐ CỦA HÃNG khi có (catEngOwnHtml, tách bằng makerSplit / makerSplitOld của spec-std.js); ô lọc theo đúng
  // số đó: nhóm nào có số hãng thì khoá của trường đó = MỌI số hãng (chi tiết in đậm hết), bố trí = layOf / layouts của phần hãng;
  // nhóm không có số hãng, hoặc không tách được (thiếu ids, tách làm mất một chữ đang hiện: chi tiết cũng hiện như cũ) → khoá như cũ.
  // `makers` = Set id NCC hãng của doc (null / rỗng = chưa biết hoặc không có NCC hãng → không đổi gì).
  const GK = { cyl: "cyl", compr: "compr", speed: "speed", emission: "emis", gov: "gov", cooling: "cool", start: "start", asp: "asp" };
  const stdShown = (c) => (c ? [...c.values.flatMap((v) => (v.written ? v.written.map((w) => w.label) : [v.label])), ...(c.layouts || []).map((l) => `bố trí ${l.vi}`)] : []);
  // Khoá của một nhóm đường cũ từ một tập giá trị catalog (mọi giá trị, không lọc giá trị chính).
  function oldKeys(key, vals) {
    const k = {}, put = (f, x) => add((k[f] ||= []), x);
    if (key === "compr" || key === "speed") for (const v of vals) { const ns = oldNums(key, v); if (ns.length) ns.forEach((n) => put(key, n)); else put(key, OTHER); }
    else if (key === "cyl") { for (const v of vals) { const ns = oldNums("cyl", v); if (ns.length) ns.forEach((n) => put("cyl", n)); else put("cyl", OTHER); } layOf(vals).forEach((x) => put("lay", x)); }
    else if (key === "emission") for (const v of vals) emisOf(v).forEach((x) => put("emis", x));
    else if (key === "gov") for (const v of vals) govOf(v.value).forEach((x) => put("gov", x));
    else if (key === "cooling") for (const v of vals) coolOf(v.value).forEach((x) => put("cool", x));
    else if (key === "start") for (const v of vals) startOf(v.value).forEach((x) => put("start", x));
    else if (key === "asp") aspMain(vals).forEach((x) => put("asp", x));
    return k;
  }
  // Khoá của một nhóm bản chuẩn (kết quả groupOf) lấy MỌI giá trị (`nums` của ô hai tốc độ, `members` khi gộp làm tròn).
  function stdKeys(key, c) {
    const k = {}, ns = [];
    for (const v of c.values || []) { if (Number.isFinite(v.n)) add(ns, v.n); for (const x of v.nums || []) if (Number.isFinite(x)) add(ns, x); for (const m of v.members || []) if (Number.isFinite(m.n)) add(ns, m.n); }
    if (ns.length) k[key] = ns.sort((a, b) => a - b);
    if (key === "cyl") { const ls = []; for (const l of c.layouts || []) if (LAY[l.value]) add(ls, LAY[l.value]); if (ls.length) k.lay = ls; }
    return k;
  }
  // → khoá đã thay theo số hãng (object mới) hoặc `k` nguyên vẹn. `groups` = catGroups(e) (nhóm bản chuẩn có std / sname / fields).
  // `more` = { keys: Set khoá danh mục có số hãng (`makerKeys`), sheet: { trường: [{ value, unit, ids }] } } của lượt ?makers=1:
  // nhóm đường cũ mà giá trị catalog không có NCC hãng nhưng tờ hãng có ghi (dòng "tờ của hãng có ghi" — chi tiết nay hiện số của
  // tờ) → khoá theo chữ của tờ (cùng bộ đọc govOf / coolOf / startOf / aspOf). Khí thải không có ở `sheet`: giữ như cũ.
  const SHEET_FIELD = { gov: "governor", cooling: "cooling", start: "starting", asp: "aspiration" };
  function withMakers(k, groups, makers, more = null) {
    const S = root.GenbidSpecStd;
    if (!S || !makers || !makers.size) return k;
    let out = null;
    for (const g of groups || []) {
      if (!g || !GK[g.key] || g.scope === "genset") continue;
      let mk = null;
      if (!g.std) {
        const sp = S.makerSplitOld(g.values, makers);
        if (sp.mk.length) mk = oldKeys(g.key, sp.mk);
        else if (SHEET_FIELD[g.key] && more && more.keys && more.keys.has(g.key) && more.sheet) {
          const vals = (more.sheet[SHEET_FIELD[g.key]] || []).map((it) => ({ value: `${it.value}${it.unit ? ` ${it.unit}` : ""}`, label: "", suppliers: (it.ids || []).filter((id) => makers.has(id)) })).filter((v) => v.suppliers.length);
          if (vals.length) mk = oldKeys(g.key, vals);
        }
      } else {
        const def = S.GROUPS[g.sname], sp = def && S.makerSplit(g.fields, def.fields, makers);
        if (!sp || !Object.keys(sp.mk).length) continue;
        const mg = S.groupOf(g.sname, sp.mk, String, null, { part: true }), ng = Object.keys(sp.ncc).length ? S.groupOf(g.sname, sp.ncc, String, g.unread, { part: true }) : null;
        // Cùng chốt của chi tiết (catEngSplit): tách làm mất một chữ đang hiện thì chi tiết hiện như cũ → khoá như cũ. So bằng nhãn số
        // String (không theo dấu phẩy của trang): cùng một tập số nên kết quả như nhau.
        const before = stdShown(S.groupOf(g.sname, g.fields, String, g.unread)), after = new Set([...stdShown(mg), ...stdShown(ng)]);
        if (!mg || !before.every((t) => after.has(t))) continue;
        mk = stdKeys(g.key, mg);
      }
      if (!mk) continue;
      const f = GK[g.key];
      out ||= { ...k };
      if ((mk[f] || []).length) out[f] = mk[f]; else delete out[f];
      // Bố trí là một thông số riêng (soát #1668): hãng không ghi bố trí thì bố trí giữ như cũ (không có số hãng → như cũ).
      if (g.key === "cyl" && (mk.lay || []).length) out.lay = mk.lay;
    }
    if (out) for (const f of ["compr", "cyl", "speed"]) if (out[f]) out[f] = [...out[f]].sort((a, b) => (a === OTHER) - (b === OTHER) || a - b);
    return out || k;
  }

  // ---------- Lọc ----------
  // f: { comprFrom, comprTo, comprNone (true = "Chưa ghi"), cyl, lay, emis, gov, cool, start, speed, asp } ("" = không lọc; "none" =
  // chưa ghi; số / id khác = có giá trị đó). Một model nhiều nguồn ghi khác nhau: khớp khi BẤT KỲ giá trị nào khớp.
  const SEL = ["cyl", "lay", "emis", "gov", "cool", "start", "speed", "asp"];
  const numIn = (s) => { const t = String(s == null ? "" : s).trim().replace(",", "."); if (!t) return null; const n = Number(t); return Number.isFinite(n) ? n : null; };
  function on(f) {
    if (!f) return 0;
    let n = 0;
    if (f.comprNone || numIn(f.comprFrom) != null || numIn(f.comprTo) != null) n++;
    for (const s of SEL) if (f[s]) n++;
    return n;
  }
  function matches(k, f) {
    if (!f) return true;
    k = k || {};
    const lo = numIn(f.comprFrom), hi = numIn(f.comprTo);
    if (f.comprNone) { if (k.compr && k.compr.length) return false; }
    else if (lo != null || hi != null) {
      if (!(k.compr || []).some((n) => typeof n === "number" && (lo == null || n >= lo) && (hi == null || n <= hi))) return false;
    }
    for (const s of SEL) {
      const want = f[s];
      if (!want) continue;
      const have = k[s] || [];
      if (want === NONE) { if (have.length) return false; continue; }
      if (!have.some((x) => String(x) === String(want))) return false;
    }
    return true;
  }
  // Số model mỗi giá trị của từng ô chọn (trên `keys`, mảng khoá lọc): { cyl: [[id, n]], …, none: { cyl: n, … }, compr: n có số }.
  function facets(keys) {
    const c = {}, none = {};
    for (const s of SEL) { c[s] = new Map(); none[s] = 0; }
    let compr = 0, comprNone = 0;
    for (const k of keys) {
      for (const s of SEL) { const xs = (k && k[s]) || []; if (!xs.length) none[s]++; for (const x of xs) c[s].set(x, (c[s].get(x) || 0) + 1); }
      if (k && k.compr && k.compr.some((n) => typeof n === "number")) compr++;
      if (!(k && k.compr && k.compr.length)) comprNone++;
    }
    const out = { none, compr, comprNone };
    for (const s of SEL) out[s] = [...c[s]].sort((a, b) => order(s, a[0], b[0]));
    return out;
  }
  const MAIN_SPEED = [1500, 1800, 3000, 3600];
  const idOrder = (list, x) => { const i = list.indexOf(x); return i < 0 ? 99 : i; };
  function order(s, a, b) {
    if ((a === OTHER) !== (b === OTHER)) return a === OTHER ? 1 : -1;
    if (s === "cyl") return a - b;
    if (s === "speed") return idOrder(MAIN_SPEED, a) - idOrder(MAIN_SPEED, b) || a - b;
    if (s === "lay") return idOrder(["L", "V"], a) - idOrder(["L", "V"], b);
    if (s === "gov") return idOrder(Object.keys(GOV), a) - idOrder(Object.keys(GOV), b);
    if (s === "cool") return idOrder(Object.keys(COOL), a) - idOrder(Object.keys(COOL), b);
    if (s === "start") return idOrder(Object.keys(START), a) - idOrder(Object.keys(START), b);
    if (s === "asp") return idOrder(Object.keys(ASP), a) - idOrder(Object.keys(ASP), b);
    if (s === "emis") {
      const sc = (id) => { if (id === "exempt") return 90; const x = id.split("|")[0]; const i = SCALES.indexOf(x); return i >= 0 ? i : x === "?tier" ? 10 : x === "?stage" ? 11 : 12; };
      const lv = (id) => String(id.split("|")[1] || "");
      return sc(a) - sc(b) || lv(a).localeCompare(lv(b), "en", { numeric: true });
    }
    return String(a).localeCompare(String(b));
  }
  function labelOf(s, id) {
    if (id === NONE) return "Chưa ghi";
    if (id === OTHER) return s === "emis" ? "Khác" : s === "cyl" || s === "speed" ? "Khác (chữ chưa đọc ra số)" : "Khác";
    if (s === "cyl") return String(id);
    if (s === "speed") return `${id} vòng/phút`;
    if (s === "lay") return id === "L" ? "Thẳng hàng" : "Chữ V";
    if (s === "emis") return emisLabel(id);
    if (s === "gov") return GOV[id] || id;
    if (s === "cool") return COOL[id] || id;
    if (s === "start") return START[id] || id;
    if (s === "asp") return ASP[id] || id;
    return String(id);
  }

  root.GenbidLocDongCo = { FIELDS, SEL, OTHER, NONE, govOf, coolOf, startOf, aspOf, emisOf, emisLabel, keysOf, withStd, withMakers, matches, on, facets, labelOf, numIn };
})(typeof window !== "undefined" ? window : globalThis);

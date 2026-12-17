// Tab "Tổ máy" của Danh mục và mục Tổ máy ở màn Nhà cung cấp (tab-to-may, Khoa duyệt 12/12/2026). Hàm thuần, không gọi mạng,
// không đọc DOM: index.html gọi để dựng danh sách / chi tiết rồi tự gắn sự kiện; Node (suppliers/tab-to-may-so.mjs, test) gọi
// lại để so số hiện trên màn với bản chuẩn trên MỌI model.
// Hai nguồn, không trộn trong cùng một ô:
//   - DANH SÁCH (tìm, lọc, bảng) dựng từ danh mục đã có trên máy (web/catalog.js build, catalog-worker.js giữ ở IndexedDB): 0 byte tải
//     thêm. `indexOf` đi các dòng y như bản chuẩn đi (suppliers/spec-standard.mjs standardOf, phần "Genset rows"): cùng khoá
//     "<NCC>|gensetKeyOf(tên)" (keyOf giữ dấu chấm giữa hai chữ số; model nhiều động cơ thêm "@<động cơ>", xem configsOf), cùng cách đếm một dòng một lần, cùng mục công suất / tần số / động cơ / đầu phát. Số trên danh sách =
//     số của bản chuẩn (kiểm bằng suppliers/tab-to-may-so.mjs trên mọi model, khi bản chuẩn cùng dấu với dữ liệu NCC).
//   - CHI TIẾT đọc bản chuẩn spec_std (doc `genset:<NCC>`) của ĐÚNG một model qua api/specstd.js ?part=genset&sid=&key= (tải theo
//     model, không tải cả bản chuẩn: Supabase Free, egress 5 GB / tháng). Mọi trường của bộ trường tổ máy (suppliers/spec-fields.json),
//     trường không có giá trị để trống, mỗi giá trị kèm nguồn [n] của NCC.
// Không câu trích, không chữ nguồn (SHOW_SRC của index.html): chỉ số nguồn [n] + link trang nguồn, như "Nguồn [n]" của chi tiết Danh mục.
(function (root) {
  "use strict";

  // Bộ trường tổ máy: BẢN SAO thứ tự / id / nhãn / đơn vị của suppliers/spec-fields.json `parts.genset` (trang không đọc được tệp
  // đó: nằm ngoài web/). Test suppliers/tab-to-may.test.mjs so hai bản: sửa spec-fields.json thì sửa ở đây.
  const FIELDS = [
    ["supplier", "Nhà cung cấp"], ["model", "Model tổ máy"], ["series", "Dòng máy"], ["brand", "Thương hiệu tổ máy"], ["brand_country", "Thương hiệu ở đâu (nước, nhóm)"],
    ["made_in", "Nơi sản xuất / lắp ráp"], ["engine_model", "Động cơ lắp kèm"], ["alternator_model", "Đầu phát lắp kèm"], ["controller_model", "Bộ điều khiển lắp kèm"],
    ["power", "Công suất"], ["frequency", "Tần số", "Hz"], ["voltage", "Điện áp", "V"], ["phases", "Số pha"], ["power_factor", "Hệ số công suất"],
    ["current", "Dòng điện định mức", "A"], ["freq_regulation", "Ổn định tần số", "%"], ["voltage_adjust_range", "Dải chỉnh điện áp", "%"], ["fuel", "Nhiên liệu"],
    ["fuel_100", "Tiêu hao nhiên liệu 100% tải", "L/h"], ["fuel_75", "Tiêu hao nhiên liệu 75% tải", "L/h"], ["fuel_50", "Tiêu hao nhiên liệu 50% tải", "L/h"],
    ["tank", "Bồn nhiên liệu", "L"], ["speed", "Tốc độ quay", "rpm"], ["runtime", "Thời gian chạy với bồn", "h"], ["dimensions", "Kích thước D × R × C", "mm"],
    ["weight", "Khối lượng", "kg"], ["noise", "Độ ồn", "dB(A)"], ["genset_type", "Loại máy (máy trần / máy có vỏ giảm thanh, cố định / di động)"], ["application", "Loại: máy phát điện / tàu"], ["overload", "Khả năng quá tải"],
    ["load_step", "Nhận tải một bước", "%"], ["iso8528_class", "Cấp vận hành ISO 8528-5"], ["ambient", "Nhiệt độ môi trường, độ cao"], ["breaker", "Áp-tô-mát đầu ra"],
    ["battery", "Ắc quy"], ["standards", "Tiêu chuẩn, chứng nhận"],
  ].map(([id, vi, unit]) => ({ id, vi, ...(unit ? { unit } : {}) }));
  const FIELD = Object.fromEntries(FIELDS.map((f) => [f.id, f]));
  // Khối của chi tiết (mỗi trường đúng một khối; test kiểm).
  const SECTIONS = [
    ["Nhận dạng", ["model", "supplier", "series", "brand", "brand_country", "made_in", "genset_type", "application"]],
    ["Bộ phận lắp kèm", ["engine_model", "alternator_model", "controller_model"]],
    ["Điện", ["power", "frequency", "voltage", "phases", "power_factor", "current", "freq_regulation", "voltage_adjust_range", "speed"]],
    ["Nhiên liệu", ["fuel", "fuel_100", "fuel_75", "fuel_50", "tank", "runtime"]],
    ["Kích thước, khối lượng, độ ồn (theo máy trần / máy có vỏ giảm thanh)", ["dimensions", "weight", "noise"]],
    ["Vận hành, phụ kiện", ["overload", "load_step", "iso8528_class", "ambient", "breaker", "battery", "standards"]],
  ];
  // Mức công suất: cùng chữ CAT_RATING của index.html (bảng "Các dòng bảng ghi model này", hồ sơ NCC); "continuous" có trong
  // spec-fields.json nhưng bộ đọc ghi COP / continuous là "rated" (catalog.js PRIME_RATE), hôm nay 0 mục.
  const RATING = { prime: "Liên tục (prime)", standby: "Dự phòng (standby)", rated: "Không ghi loại", continuous: "Liên tục (continuous)" };
  const RATING_ORDER = ["prime", "standby", "rated", "continuous"];
  const FUEL = { diesel: "Diesel", gas: "Khí", gasoline: "Xăng", dual: "Xăng + khí" };
  // Loại (may-tau-phan-loai, trường đề xuất `application`, chờ Khoa duyệt tên): bản chuẩn chỉ ghi "marine".
  const APPLICATION = { generator: "Máy phát điện", marine: "Tàu" };
  // Máy trần / máy có vỏ giảm thanh (cond.enclosure của spec-norm encOf): chữ trên màn (Khoa 12/12/2026; khoá dữ liệu giữ open / enclosed).
  const ENCLOSURE = { open: "Máy trần", enclosed: "Máy có vỏ giảm thanh" };
  const ENC_NONE = "Không ghi máy trần hay máy có vỏ giảm thanh";
  const ENC_FIELDS = new Set(["dimensions", "weight", "tank", "noise"]);
  // Ghi chú thiếu (missing của bản chuẩn): câu đúng sự thật, không đoán.
  const MISSING = { unit: "nguồn không ghi đơn vị", enclosure: "nguồn không ghi máy trần hay máy có vỏ giảm thanh", hz: "nguồn không ghi tần số", load: "nguồn không ghi mức tải",
    rating: "nguồn không ghi mức công suất", order: "nguồn không ghi thứ tự D × R × C", basis: "nguồn không ghi khối lượng tịnh / tổng", distance: "nguồn không ghi khoảng cách đo",
    voltage: "nguồn không ghi ở điện áp nào", ambiguous: "ô ghi nhiều số, chưa rõ số nào", "number-text": "chữ nguồn, chưa đọc ra số", enum: "chữ nguồn, chưa chuẩn hoá",
    confirm: "cần xác nhận", layout: "nguồn không ghi bố trí", number: "chưa đọc chắc được số" };

  const VIA_RANK = { "dòng bảng": 3, "tiêu đề cột": 2, "hãng sản xuất": 2, "tên trang": 1 }; // = CAT_VIA_RANK của index.html
  const NFKC = (s) => String(s ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
  // Như joinKey của suppliers/spec-standard.mjs (Bag gộp chữ theo khoá này): hai cách viết một model là MỘT mục.
  const joinKey = (s) => NFKC(s).replace(/(\d)\s*[×xX*]\s*(?=\d)/g, "$1 × ").toLowerCase().replace(/(?<=\p{L})\s*(?:&|\+|\/|,|\band\b)\s*(?=\p{L})/gu, " & ").replace(/\s+/g, " ").trim();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const num = (n) => (typeof n === "number" && Number.isFinite(n) ? n.toLocaleString("vi-VN", { maximumFractionDigits: 6 }) : String(n));

  // ---------- Danh sách: từ danh mục trên máy ----------
  // cat = { engines, alternators, gensets } của GenbidCatalog.build; keyOf = GenbidCatalog.gensetKeyOf (khoá tổ máy). Trả mảng dòng, thứ tự khoá.
  // Một dòng nguồn (NCC, n, bảng, dòng, tên tổ máy) đếm MỘT lần dù có cả bản ghi động cơ lẫn đầu phát; bản ghi vai kia chỉ thêm
  // model của vai đó (như `seen` của standardOf).
  // A rating read with kVA only (kw null) when another reading of the same set gives the same rating, kVA and Hz WITH its kW is the same
  // figure read short (no-nho-bo-doc 12/12/2026, soát #1523 N1: teksan TJ15PE6 "| Standby (ESP) | kVA | 16" whose "| kW | 12.8" line is not
  // in the stored table): it is left out. BẢN SAO luật `dropHalfPower` của suppliers/spec-standard.mjs (genset `power`): sửa cả hai.
  function dropHalfPower(list, get) {
    const full = new Set(list.map(get).filter((p) => p && p.kva != null && p.kw != null).map((p) => `${p.rating} ${p.kva} ${p.hz}`));
    return list.filter((x) => { const p = get(x); return !(p && p.kva != null && p.kw == null && full.has(`${p.rating} ${p.kva} ${p.hz}`)); });
  }
  // Một dòng tổ máy = NCC + model + động cơ (to-may-tach-dong-co, Khoa 12/12/2026): khoá động cơ của MỘT dòng nguồn là các khoá
  // bản ghi động cơ (catalog.js keyOf, đã gộp cách viết) đọc từ đúng dòng đó, xếp và nối bằng "+" ("" = dòng không có bản ghi động cơ:
  // bảng không ghi mã, ô động cơ không đọc ra mã). Model có từ 2 khoá động cơ khác nhau thì mỗi khoá một dòng, khoá `<model>@<động cơ>`,
  // dòng không có động cơ thành `<model>@-`; model chỉ một (hoặc không) khoá động cơ giữ khoá cũ `<model>` và gộp chung như trước.
  // BẢN SAO luật của suppliers/spec-standard.mjs (phần "Genset rows"): sửa một bên thì sửa bên kia, chạy suppliers/tab-to-may-so.mjs.
  const NO_ENGINE = "-";
  // Chữ của cấu hình gom dòng không có bản ghi động cơ: dòng có thể ghi động cơ mà bộ đọc chưa ra mã (kaichen KCC350GF: ô
  // "Chongqing Cummins NTA855-G2A" ở cột đầu phát), nên không viết "nguồn không ghi động cơ".
  const NO_ENGINE_TEXT = "Không có mã động cơ đọc được";
  const NO_ENGINE_TIP = "Các dòng bảng của model này không ghi mã động cơ, hoặc ô động cơ chưa đọc ra mã: để riêng, không gán vào động cơ nào";
  const rowIdOf = (u, name) => JSON.stringify([u.supplierId, u.n ?? null, u.table ?? null, u.row ?? null, name]);
  // items: [[bản ghi, use, fromGensets, tên tổ máy, id dòng, khoá model]] của mọi use có tên tổ máy (tính id / khoá MỘT lần).
  // → cfgOf(item) = { key (khoá cấu hình trong NCC), eng (khoá động cơ, "" = không có), split (model có > 1 cấu hình), n (số cấu hình) }
  // (Một lượt tra Map mỗi use: tab dựng danh sách trên luồng trang, máy chậm.)
  // Tờ PDF của dòng web ghi hai mã động cơ (PDF câu 8 (d), catalog.js sheetConfigs): use mang `cfgRow` = dòng web đó → lấy động cơ
  // của dòng web, tờ vào đúng cấu hình của dòng (không thành cấu hình riêng). BẢN SAO ở spec-standard.mjs.
  const cfgRowId = (it) => (it[1].cfgRow ? rowIdOf({ supplierId: it[1].supplierId, ...it[1].cfgRow }, it[1].cfgRow.name) : it[4]);
  function configsOf(items) {
    const rowEng = new Map(), byModel = new Map();
    for (const it of items) if (it[1].kind === "engine") { const s = rowEng.get(it[4]); if (!s) rowEng.set(it[4], [it[0].key]); else if (!s.includes(it[0].key)) s.push(it[0].key); }
    for (const it of items) {
      const s = rowEng.get(cfgRowId(it)), mk = `${it[1].supplierId}|${it[5]}`;
      const eng = !s ? "" : s.length === 1 ? s[0] : s.slice().sort().join("+");
      let m = byModel.get(mk);
      if (!m) byModel.set(mk, (m = { engs: new Set(), none: false }));
      if (eng) m.engs.add(eng); else m.none = true;
      it[6] = eng; it[7] = m;
    }
    return (it) => {
      const eng = it[6], m = it[7];
      if (m.engs.size <= 1) return { key: it[5], eng, split: false, n: 1 };
      return { key: `${it[5]}@${eng || NO_ENGINE}`, eng, split: true, n: m.engs.size + (m.none ? 1 : 0) };
    };
  }
  // Bộ điều khiển của tổ máy (cot-bo-dieu-khien, Khoa 13/12/2026): ô "controller" của dòng nguồn, đúng nguồn của trường controller_model
  // trong bản chuẩn (chi tiết). text = chữ nguồn (hiện ở cột); tags = tên để lọc: "<hãng> <model>" theo controllersIn của catalog.js,
  // mã chưa biết hãng giữ chữ nguồn ("RUIFEN6120"), ô ghi nhiều bộ điều khiển có nhiều tên.
  // Đuôi đời / hậu tố viết CÁCH hoặc trong ngoặc ngay sau chữ model controllersIn nhận ("Deepsea 6120 MKII", "HGM 6120 U",
  // "DSE7320 (MK2)", "HGM6110 CAN"; soát #1631 lỗi 2): controllersIn (dùng chung với ô lọc, không đổi) bỏ phần đó, nên chi tiết từng lấy
  // doc của đời KHÁC và nói "không ghi đời". Ở đây đọc đuôi đó để chi tiết chỉ nhận doc của đúng model + đuôi (ctlPick). Trong ngoặc chỉ
  // nhận dạng MK ("(AMF + ATS)" là chức năng); viết cách là 1–3 chữ HOA trọn từ ("Control System" không phải đuôi).
  const SUFFIX_RE = [/^\s*\(\s*(MK\s?(?:III|II|I|[1-3]))\s*\)/i, /^\s+(MK\s?(?:III|II|I|[1-3]))(?![A-Za-z0-9])/i, /^\s+([A-Z]{1,3})(?![A-Za-z0-9.])/];
  const suffixAfter = (text, at) => { const rest = text.slice(at); for (const re of SUFFIX_RE) { const m = rest.match(re); if (m) return m[1].replace(/\s+/g, "").toUpperCase(); } return null; };
  // Phần của ô ghi nhiều bộ ("DSE7320 / EMCP4.4") mà controllersIn không nhận ra gì nhưng có dạng mã (chữ + số): vẫn là MỘT bộ của ô
  // (soát #1631 lỗi 1: "một trong hai", không giấu bộ thứ hai). Tách theo "/", "+", "," ngoài ngoặc; phần trong ngoặc bỏ.
  const segsOf = (text) => String(text).replace(/\([^()]*\)/g, " ").split(/[\/+,]|\s(?:or|hoặc)\s/i).map((x) => x.trim()).filter(Boolean);
  function ctlOf(text) {
    const C = root.GenbidCatalog;
    const found = C?.controllersIn ? C.controllersIn(`controller ${text}`) : [];
    const tags = found.length === 1 && !found[0].model ? [] : found.map((c) => (c.model ? `${c.brand} ${c.model}` : c.brand));
    // models: các model controllersIn nhận ra trong ô (chi tiết tìm doc bản chuẩn theo khoá danh mục `key`; `suffix` = đuôi viết cách,
    // `key` khi đó là khoá model + đuôi, `base` là khoá không đuôi); brands: hãng ghi mà không có model (Mebay 6120); unknown: phần
    // ô không nhận ra mà có dạng mã ("EMCP4.4"). Ô hai bộ ("HGM6110/DSE7320") có hai mục: một trong hai, theo nguồn.
    const keyOf = C?.keyOf || ((s) => String(s));
    const src = `controller ${text}`, models = [], brands = [], used = new Set();
    for (const c of found) {
      if (!c.model) { if (!brands.includes(c.brand)) brands.push(c.brand); continue; }
      // controllersIn trả theo thứ tự hãng, nên tìm chữ model từ đầu ô (cùng chữ xuất hiện hai lần thì lấy lần sau lần đã dùng).
      let at = c.text ? src.indexOf(c.text) : -1;
      while (at >= 0 && used.has(at)) at = src.indexOf(c.text, at + 1);
      if (at >= 0) used.add(at);
      const suffix = at >= 0 ? suffixAfter(src, at + c.text.length) : null;
      const base = keyOf(c.model), key = suffix ? keyOf(`${c.model}${suffix}`) : base;
      if (!models.some((m) => m.key === key)) models.push({ brand: c.brand, model: c.model, key, ...(suffix ? { suffix, base } : {}), at: at < 0 ? 1e9 : at });
    }
    // Thứ tự như ô nguồn ghi ("HGM6110/DSE7320": HGM6110 trước), không theo thứ tự hãng của CONTROLLERS.
    models.sort((a, b) => a.at - b.at);
    for (const m of models) delete m.at;
    const unknown = found.length ? segsOf(text).filter((x) => /[A-Za-z]/.test(x) && /\d/.test(x) && !(C?.controllersIn ? C.controllersIn(`controller ${x}`) : []).length) : [];
    return { text, tags: tags.length ? [...new Set(tags)] : [text], models, brands, unknown };
  }
  // Doc bản chuẩn cho một model của ô (to-may-bdk; trang tải `cands` rồi gọi lại với `has` = doc có số):
  //   có đuôi nguồn ghi → CHỈ doc đúng model + đuôi (cách viết MK2 = MKII), không lấy đời / biến thể khác;
  //   không đuôi → GenbidSpecStd.ctlDocsOf (đúng khoá có số, rồi các đời GENERATION có số).
  // → { keys, gen, kind: "đời" (MKII / MKIII) | "biến thể" (HGM6120 → HGM6120N, AMF25 → InteliLite 4 AMF25), cands, noData: khoá
  // đời / biến thể khác có trong hệ thống mà chưa có số }.
  function ctlCands(m, keys) {
    const S = root.GenbidSpecStd;
    if (!S || !m?.key) return [];
    if (m.suffix) { const ks = new Set(keys); return [...new Set([m.key, S.ctlAlias(m.key)])].filter((k) => ks.has(k)); }
    return S.ctlDocCandidates(m.key, keys);
  }
  function ctlPick(m, keys, has) {
    const S = root.GenbidSpecStd, cands = ctlCands(m, keys);
    if (m.suffix) { const k = cands.find((x) => has(x)); return { keys: k ? [k] : [], gen: false, kind: null, cands, noData: [] }; }
    const res = S.ctlDocsOf(m.key, cands, has);
    const kind = res.gen ? (res.keys.every((k) => /MK(II|III)$/.test(k)) ? "đời" : "biến thể") : null;
    return { ...res, kind, cands, noData: res.gen ? cands.filter((k) => k !== m.key && !res.keys.includes(k) && !has(k)) : [] };
  }
  // Hãng đầu phát của một dòng để lọc: NO_PART = dòng không có đầu phát, NO_MAKE = có mã đầu phát mà chưa rõ hãng.
  const NO_PART = "—", NO_MAKE = "?";
  const altTags = (r) => (r.alternators.length ? [...new Set(r.alternators.flatMap((x) => (x.make ? x.make.split(" / ").filter(Boolean) : [NO_MAKE])))] : [NO_PART]);
  const ctlTags = (r) => (r.controllers.length ? [...new Set(r.controllers.flatMap((x) => x.tags))] : [NO_PART]);
  // Loại của một dòng (may-tau-phan-loai, Khoa 15/12/2026): "marine" khi có dòng nguồn loại tàu, "generator" (máy phát điện) khi có dòng
  // nguồn không phải tàu; dòng gộp cả hai (cùng NCC + model ở trang tàu lẫn trang trên bờ) có cả hai nhãn, lọc loại nào cũng hiện.
  const USE_VI = { generator: "Máy phát điện", marine: "Tàu" };
  const useTags = (r) => { const m = r.marineRows || 0; return m === 0 ? ["generator"] : m >= r.rows ? ["marine"] : ["generator", "marine"]; };
  // Ô "Loại" của tab Tổ máy (loc-dien-ap-nhien-lieu, Khoa 17/12/2026: "tách máy phát điện ra thành 2 loại chạy xăng và dầu"): máy phát
  // điện tách theo nhiên liệu catalog.js ghi cho dòng nguồn (`u.fuel`, CHỈ khi trang tự ghi: diesel / gas / gasoline / dual = xăng + khí).
  // Dòng không ghi nhiên liệu (đa số, trang không có chữ xăng / khí nào) xếp vào "chạy dầu": ô chọn nói rõ điều này. "Chạy khí" là loại
  // thứ ba vì trang có ghi (không xếp vào dầu, cũng không phải xăng); dual vào cả xăng lẫn khí. Dòng tàu giữ loại "Tàu" (useTags).
  // useTags giữ nguyên (tab Động cơ dùng chung).
  const TYPE_VI = { diesel: "Máy phát điện chạy dầu", gasoline: "Máy phát điện chạy xăng", gas: "Máy phát điện chạy khí", marine: "Tàu" };
  const typeMemo = new WeakMap();
  function typeTags(r) {
    let t = typeMemo.get(r);
    if (t) return t;
    const use = useTags(r), fuels = new Set();
    for (const u of r.uses || []) if (u.use !== "marine" && u.fuel) for (const f of u.fuel === "dual" ? ["gasoline", "gas"] : [u.fuel]) fuels.add(f);
    t = [];
    if (use.includes("generator")) t.push(...(fuels.size ? Object.keys(TYPE_VI).filter((k) => fuels.has(k)) : ["diesel"]));
    if (use.includes("marine")) t.push("marine");
    typeMemo.set(r, t);
    return t;
  }
  // Điện áp (loc-dien-ap-nhien-lieu): đọc ô `voltage` của dòng nguồn (catalog.js) theo ĐÚNG cách của spec-norm.js `voltage()` (bản chuẩn
  // của chi tiết; spec-norm.js không nạp sẵn trên trang nên đọc lại ở đây, suppliers/loc-dien-ap.test.mjs so hai bộ đọc trên mọi ô thật):
  // bỏ số pha, phần trong ngoặc, số Hz; "a/b" là các số của một hệ; "a-b" / "a~b" là dải (khớp mọi mức trong dải); "400-230V" (giảm,
  // cách nhau √3) không đọc; kV nhân 1000. Chỉ giữ số 100–1.000 V hoặc 3–35 kV ("1500RPM", "2208 / 120V" gõ nhầm không thành mức).
  const VOLT_OK = (v) => (v >= 100 && v <= 1000) || (v >= 3000 && v <= 35000);
  function voltOf(label, value) {
    const L = String(label ?? "").normalize("NFKC"), V = String(value ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
    const out = { nums: [], ranges: [] };
    if (/hz|频率|\bfre\b/i.test(L) && !/\//.test(V)) return out;
    const kv = /\d\s*kv\b/i.test(V), mixed = kv && /\d\s*v\b/i.test(V.replace(/\d\s*kv\b/gi, ""));
    const k = kv && !mixed ? 1000 : 1;
    const vt = V.replace(/(?<![\d.])[13]\s*-?\s*(?:phases?|ph)\b/gi, " ").replace(/\(.*?\)/g, " ").replace(/\d+(\.\d+)?\s*hz/gi, " ").replace(/(\d)\s*(k?v|vac|volts?)\b/gi, "$1").replace(/\s*\/\s*/g, "/").replace(/\/\s*$/, "").replace(/^\s*\//, "");
    const groups = vt.split(/[,;，、]|\bor\b|\band\b/i).map((g) => g.trim()).filter((g) => /\d/.test(g));
    const nums = [];
    let range = null;
    for (const g of groups) {
      const rg = g.match(/^(\d+)\s*v?\s*(?:-|~|～|to)\s*(\d+)\s*v?\b/i);
      if (rg && Number(rg[1]) > Number(rg[2]) && Math.abs(Number(rg[1]) / Number(rg[2]) / Math.sqrt(3) - 1) <= 0.02) return out;
      if (rg) { range = [Number(rg[1]) * k, Number(rg[2]) * k]; continue; }
      for (const m of g.matchAll(/\d+(?:[.,·]\d+)*/g)) {
        const t = m[0];
        if (/^\d{1,3}(,\d{3})+$/.test(t) || /[,·].*\./.test(t)) return { nums: [], ranges: [] };
        nums.push(Number(t.replace(/[,·]/g, ".")) * k);
      }
    }
    out.nums = [...new Set(nums.map((v) => Math.round(v)).filter(VOLT_OK))];
    if (range && range.every(VOLT_OK)) out.ranges.push(range);
    return out;
  }
  const voltMemo = new WeakMap();
  function voltsOf(r) {
    let v = voltMemo.get(r);
    if (v) return v;
    const nums = new Set(), ranges = [];
    for (const u of r.uses || []) for (const x of u.specs || []) if (x.key === "voltage") { const o = voltOf(x.label, x.value); o.nums.forEach((n) => nums.add(n)); ranges.push(...o.ranges); }
    v = { nums: [...nums].sort((a, b) => a - b), ranges };
    voltMemo.set(r, v);
    return v;
  }
  const NO_VOLT = "—";
  const voltHas = (v, x) => v.nums.includes(x) || v.ranges.some(([a, b]) => x >= Math.min(a, b) && x <= Math.max(a, b));
  const voltText = (x) => (x >= 1000 ? `${num(x / 1000)} kV` : `${num(x)} V`);
  const voltMatch = (r, f) => { const v = voltsOf(r); return f === NO_VOLT ? !v.nums.length && !v.ranges.length : voltHas(v, Number(f)); };
  // Lựa chọn của ô Điện áp: mọi mức nguồn ghi (số đơn, số của hệ "a/b", hai đầu dải), tăng dần; số = số MODEL khớp (dải đếm cho mọi mức
  // trong dải); cuối cùng "—" (không ghi điện áp đọc được).
  function voltFacets(rows) {
    const levels = new Set();
    for (const r of rows) { const v = voltsOf(r); v.nums.forEach((x) => levels.add(x)); v.ranges.forEach(([a, b]) => { levels.add(a); levels.add(b); }); }
    const ls = [...levels].sort((a, b) => a - b), cnt = new Map(), seen = new Set();
    for (const r of rows) {
      const mid = r.mid || r.id, v = voltsOf(r);
      const tags = v.nums.length || v.ranges.length ? ls.filter((x) => voltHas(v, x)) : [NO_VOLT];
      for (const t of tags) if (!seen.has(`${mid}\u0000${t}`)) { seen.add(`${mid}\u0000${t}`); cnt.set(t, (cnt.get(t) || 0) + 1); }
    }
    return [...ls.map((x) => [String(x), cnt.get(x) || 0]), [NO_VOLT, cnt.get(NO_VOLT) || 0]];
  }
  function indexOf(cat, keyOf) {
    const sets = new Map(), seen = new Map(), items = [];
    for (const [list, from] of [[cat.engines, false], [cat.alternators, false], [cat.gensets, true]]) for (const e of list || []) for (const u of e.uses) {
      const name = u.kind === "genset" ? u.model : u.genset;
      if (name) items.push([e, u, from, name, rowIdOf(u, name), keyOf(name)]);
    }
    const cfgOf = configsOf(items);
    const pushUniq = (list, x, k) => { if (!list.some((y) => k(y) === k(x))) list.push(x); };
    const role = (r, e, u) => {
      if (!(u.kind !== "genset" && u.model)) return;
      const list = u.kind === "engine" ? r.engines : r.alternators;
      pushUniq(list, { model: u.model, key: e.key, make: e.make || "" }, (y) => joinKey(y.model));
    };
    const add = (it) => {
      const [e, u, fromGensets, name, id, mkey] = it;
      const c = cfgOf(it), key = c.key, sk = `${u.supplierId}|${key}`, vai = u.kind !== "genset" && u.model ? u.kind : null;
      if (seen.has(id)) {
        if (vai && !seen.get(id).has(vai)) { seen.get(id).add(vai); role(sets.get(sk), e, u); }
        return;
      }
      seen.set(id, new Set([vai]));
      let r = sets.get(sk);
      // mkey / mid: khoá MODEL (không động cơ) — link cũ `<NCC>|<model>` mở các cấu hình của model; eng: khoá động cơ của cấu hình;
      // split: model có nhiều cấu hình; configs: số cấu hình của model; noEngine: cấu hình gom dòng không có động cơ của model đã tách.
      if (!r) sets.set(sk, (r = { id: sk, sid: u.supplierId, key, mkey, mid: `${u.supplierId}|${mkey}`, eng: c.eng, split: c.split, configs: c.n, noEngine: c.split && !c.eng, model: name, power: [], freq: [], engines: [], alternators: [], controllers: [], engineMakes: [], rows: 0, noCode: false, uses: [] }));
      r.rows++;
      r.uses.push(u); // dòng nguồn của tổ máy (chi tiết: "Các dòng bảng ghi tổ máy này"); không chép
      // Loại tàu (may-tau-phan-loai): số dòng nguồn `use: "marine"` (catalog.js useTags, theo chữ nguồn marine[] của hồ sơ NCC).
      if (u.use === "marine") r.marineRows = (r.marineRows || 0) + 1;

      for (const [rating, p] of Object.entries(u.power || {})) pushUniq(r.power, { rating, kva: p.kVA ?? null, kw: p.kW ?? null, hz: u.freq ?? null }, (y) => `${y.rating} ${y.kva} ${y.kw} ${y.hz}`);
      // cong-suat-ghi-sai (Khoa 14/12/2026): dòng nguồn có ô công suất sửa / bỏ trống theo ngoại lệ `fixpower` → dấu "đã sửa" ở cột Công suất.
      if (u.powerFixed?.length) r.powerFixed = true;
      if (u.freq != null && !r.freq.includes(u.freq)) r.freq.push(u.freq);
      for (const x of u.specs || []) if (x.key === "controller") { const t = NFKC(x.value); if (t && !r.controllers.some((y) => joinKey(y.text) === joinKey(t))) r.controllers.push(ctlOf(t)); }
      role(r, e, u);
      // Tổ máy của bảng không ghi mã động cơ (catalog.js gensetsOf): hãng động cơ là của bảng (e.make), không có model động cơ.
      if (fromGensets) {
        r.noCode = true;
        for (const m of String(e.make || "").split(" / ").filter(Boolean)) if (!r.engineMakes.includes(m)) r.engineMakes.push(m);
        // Hãng ghi ở mức nào ("theo dòng bảng" / "tiêu đề cột" / "tên trang"), như catVia của index.html (ô "Hãng động cơ" cũ của hồ sơ NCC).
        const via = (e.makes || []).filter((x) => String(e.make || "").split(" / ").includes(x.name)).sort((a, b) => (VIA_RANK[b.via] || 0) - (VIA_RANK[a.via] || 0))[0]?.via;
        if (via) r.makeVia = via;
      }
    };
    items.forEach(add);
    const out = [...sets.values()];
    for (const r of out) {
      r.power = dropHalfPower(r.power, (p) => p);
      for (const m of r.engines) for (const x of m.make.split(" / ").filter(Boolean)) if (!r.engineMakes.includes(x)) r.engineMakes.push(x);
      r.freq.sort((a, b) => a - b);
    }
    return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }
  // Ô chọn: NCC, hãng động cơ ("—" = nguồn không ghi hãng / không có động cơ), hãng đầu phát (altTags), bộ điều khiển (ctlTags).
  // Số đếm là số MODEL (NCC + model, không tính động cơ), không phải số dòng cấu hình: một model hai động cơ đếm một.
  function facetsOf(rows) {
    const sup = new Map(), make = new Map(), alt = new Map(), ctl = new Map(), use = new Map(), seenSup = new Set(), seenMake = new Set(), seenAlt = new Set(), seenCtl = new Set(), seenUse = new Set();
    const tally = (m, seen, mid, tags) => { for (const t of tags) if (!seen.has(`${mid}\u0000${t}`)) { seen.add(`${mid}\u0000${t}`); m.set(t, (m.get(t) || 0) + 1); } };
    for (const r of rows) {
      const mid = r.mid || r.id;
      if (!seenSup.has(mid)) { seenSup.add(mid); sup.set(r.sid, (sup.get(r.sid) || 0) + 1); }
      tally(make, seenMake, mid, r.engineMakes.length ? r.engineMakes : ["—"]);
      tally(alt, seenAlt, mid, altTags(r));
      tally(ctl, seenCtl, mid, ctlTags(r));
      tally(use, seenUse, mid, useTags(r));
    }
    const last = (k) => (k === NO_PART ? 2 : k === NO_MAKE ? 1 : 0);
    const by = (m) => [...m].sort((a, b) => last(a[0]) - last(b[0]) || b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    // uses: luôn đủ hai loại, thứ tự cố định (máy phát điện, tàu), 0 khi không có.
    // types (ô Loại tab Tổ máy, loc-dien-ap-nhien-lieu): đủ bốn loại, thứ tự cố định; volts: voltFacets.
    const type = new Map(), seenType = new Set();
    for (const r of rows) tally(type, seenType, r.mid || r.id, typeTags(r));
    return { suppliers: by(sup), makes: by(make), alts: by(alt), ctls: by(ctl), uses: Object.keys(USE_VI).map((k) => [k, use.get(k) || 0]), types: Object.keys(TYPE_VI).map((k) => [k, type.get(k) || 0]), volts: voltFacets(rows) };
  }
  // Hai con số của một danh sách: model (NCC + model) và dòng cấu hình (NCC + model + động cơ).
  const countsOf = (rows) => ({ models: new Set(rows.map((r) => r.mid || r.id)).size, configs: rows.length });
  // Số trên danh sách: chỉ số model (Khoa 13/12/2026: bỏ số cấu hình theo động cơ).
  const countText = (rows) => `${countsOf(rows).models} model`;
  // Bộ lọc: q (model tổ máy / động cơ / đầu phát), sup, make, alt (altTags), ctl (ctlTags), freq, power + unit ("kva" | "kw") + rating ("" | "prime" | "standby"):
  // tổ máy có mức công suất (cùng đơn vị, không quy đổi) từ mức cần đến cao hơn 35 %, như ô "Tổ máy cần" của Danh mục.
  function matches(r, f) {
    const q = String(f.q || "").trim().toLowerCase();
    if (q && ![r.model, ...r.engines.map((x) => x.model), ...r.alternators.map((x) => x.model)].some((x) => String(x).toLowerCase().includes(q))) return false;
    if (f.sup && r.sid !== f.sup) return false;
    if (f.make && !(f.make === "—" ? !r.engineMakes.length : r.engineMakes.includes(f.make))) return false;
    if (f.alt && !altTags(r).includes(f.alt)) return false;
    if (f.ctl && !ctlTags(r).includes(f.ctl)) return false;
    if (f.freq && !r.freq.includes(Number(f.freq))) return false;
    // f.use: loại của ô Loại tab Tổ máy (typeTags: diesel / gasoline / gas / marine); "generator" (cũ) vẫn theo useTags.
    if (f.use && !(f.use === "generator" ? useTags(r) : typeTags(r)).includes(f.use)) return false;
    if (f.volt && !voltMatch(r, f.volt)) return false;
    const v = Number(String(f.power ?? "").replace(",", "."));
    const u = f.unit === "kW" ? "kw" : "kva";
    if (v > 0 && !r.power.some((p) => (!f.rating || p.rating === f.rating) && p[u] != null && p[u] >= v && p[u] <= v * 1.35)) return false;
    return true;
  }
  const low = (r, u) => { const v = r.power.map((p) => p[u]).filter((x) => x != null); return v.length ? Math.min(...v) : Infinity; };
  // Công suất nhỏ nhất (low) và tên NCC tính MỘT lần mỗi dòng, không mỗi lần so (tang-toc-to-may 12/12/2026: 43.423 dòng, sắp theo
  // công suất ~1,7 s → ~0,4 s với CPU chậm 4 lần). Phép so, thứ tự so và sort ổn định như cũ nên kết quả giống từng dòng (so với
  // cách cũ trên mọi bộ lọc × kiểu sắp: dieu-phoi nghiem-thu/tang-toc-to-may.md).
  function sortRows(rows, sort, supName = (x) => x) {
    const s = rows.slice();
    if (sort === "model") return s.sort((a, b) => a.model.localeCompare(b.model, "vi") || (a.id < b.id ? -1 : 1));
    if (sort === "sup") {
      const names = new Map();
      for (const r of rows) if (!names.has(r.sid)) names.set(r.sid, String(supName(r.sid)));
      return s.sort((a, b) => names.get(a.sid).localeCompare(names.get(b.sid), "vi") || a.model.localeCompare(b.model, "vi"));
    }
    const keyed = rows.map((r) => ({ r, kva: low(r, "kva"), kw: low(r, "kw") }));
    keyed.sort((x, y) => x.kva - y.kva || x.kw - y.kw || x.r.model.localeCompare(y.r.model, "vi") || (x.r.id < y.r.id ? -1 : 1));
    return keyed.map((x) => x.r);
  }
  // Danh sách đang hiện của tab Tổ máy (tang-toc-to-may, điều phối 12/12/2026): = sortRows(rows.filter((r) => matches(r, f)), sort,
  // supName), từng dòng, nhưng không lọc / sắp lại 43.423 dòng mỗi phím gõ. lister(rows) nhớ (1) danh sách đã sắp theo từng kiểu
  // (lọc giữ thứ tự, sort ổn định → lọc trên bản đã sắp = sắp bản đã lọc), kiểu "sup" kèm tên các NCC lúc sắp (tên đổi thì sắp lại);
  // (2) chữ thường của model / động cơ / đầu phát mỗi dòng (ô tìm của matches); (3) kết quả lần trước: chữ tìm mới chứa chữ cũ và
  // mọi thứ khác như cũ thì chỉ lọc lại kết quả cũ. Các điều kiện khác vẫn do matches xét (q để trống). rows không được sửa sau đó.
  function lister(rows) {
    const sorted = new Map(), hay = new Map();
    let last = null, sids = null;
    // Chữ thường của các ô tìm nối bằng NUL: includes(q) trên chuỗi nối = some(ô.includes(q)) khi q không có NUL (q có NUL thì xét
    // từng ô như matches).
    const cellsOf = (r) => [r.model, ...r.engines.map((x) => x.model), ...r.alternators.map((x) => x.model)].map((x) => String(x).toLowerCase());
    const hit = (r, q) => {
      if (q.includes("\u0000")) return cellsOf(r).some((x) => x.includes(q));
      let h = hay.get(r);
      if (h === undefined) hay.set(r, (h = cellsOf(r).join("\u0000")));
      return h.includes(q);
    };
    const sortedOf = (sort, supName) => {
      const names = sort === "sup" ? (sids ||= [...new Set(rows.map((r) => r.sid))]).map((s) => String(supName(s))).join("\n") : "";
      const k = sort === "model" || sort === "sup" ? sort : "power";
      const c = sorted.get(k);
      if (c && c.names === names) return c.list;
      const list = sortRows(rows, sort, supName);
      sorted.set(k, { names, list });
      return list;
    };
    const list = (f, sort, supName = (x) => x) => {
      const base = sortedOf(sort, supName);
      const q = String(f.q || "").trim().toLowerCase();
      const rest = { ...f, q: "" }, restKey = JSON.stringify([rest.sup, rest.make, rest.alt, rest.ctl, rest.freq, rest.use, rest.volt, rest.power, rest.unit, rest.rating]);
      const from = last && last.base === base && last.restKey === restKey && q.includes(last.q) ? last.out : base;
      // Không bộ lọc nào khác (matches(r, rest) luôn đúng): không gọi.
      const none = !rest.sup && !rest.make && !rest.alt && !rest.ctl && !rest.freq && !rest.use && !rest.volt && !(Number(String(rest.power ?? "").replace(",", ".")) > 0);
      const out = from.filter((r) => (!q || hit(r, q)) && (none || matches(r, rest)));
      last = { base, restKey, q, out };
      return out;
    };
    // Tính trước chữ tìm của dòng from … from + n - 1 (index.html gọi từng mẻ nhỏ sau khi danh sách hiện, để phím gõ đầu tiên không
    // phải tính cho cả 43.423 dòng); trả số dòng còn lại. Không đổi kết quả: hit() tính dòng còn thiếu khi cần.
    list.warm = (from, n) => {
      for (let i = from; i < Math.min(rows.length, from + n); i++) if (!hay.has(rows[i])) hay.set(rows[i], cellsOf(rows[i]).join("\u0000"));
      return Math.max(0, rows.length - from - n);
    };
    return list;
  }
  // Dấu công suất đã sửa theo ngoại lệ tường minh (cong-suat-ghi-sai, Khoa 14/12/2026): không in số / câu của nguồn (SHOW_SRC).
  const FIXED_TEXT = "công suất đã sửa";
  const FIXED_TIP = "Trang nhà cung cấp ghi sai công suất ở dòng này; số hiện là số đã sửa (hoặc ô đã bỏ trống) theo ngoại lệ Khoa duyệt 14/12/2026";
  const FIXED_NOTE = "đã sửa theo ngoại lệ, Khoa duyệt 14/12/2026";
  // Công suất của một dòng danh sách: mỗi mức một dòng "Liên tục (prime): 180 kVA / 145 kW" (nhiều số: khoảng nhỏ–lớn mỗi đơn vị).
  const range = (vs, u) => { const v = vs.filter((x) => x != null); if (!v.length) return ""; const a = Math.min(...v), b = Math.max(...v); return a === b ? `${num(a)} ${u}` : `${num(a)}–${num(b)} ${u}`; };
  function powerLines(power) {
    return RATING_ORDER.map((k) => {
      const ps = power.filter((p) => p.rating === k);
      if (!ps.length) return null;
      const t = [range(ps.map((p) => p.kva), "kVA"), range(ps.map((p) => p.kw), "kW")].filter(Boolean).join(" / ");
      return t ? { rating: k, label: RATING[k], text: t } : null;
    }).filter(Boolean);
  }

  // ---------- Bảng danh sách (dùng chung tab Tổ máy và mục Tổ máy của màn NCC: cùng cột, cùng chữ) ----------
  // env: { supName(sid), showSup (cột NCC), open: "tab" (dòng mở chi tiết trong tab: data-catitem) | "link" (từ màn NCC: data-catopen) }
  function listHtml(rows, env) {
    const showSup = env.showSup !== false;
    const head = `<tr><th>Model tổ máy</th>${showSup ? "<th>Nhà cung cấp</th>" : ""}<th>Công suất</th><th>Tần số</th><th>Động cơ</th><th>Đầu phát</th><th>Bộ điều khiển</th></tr>`;
    const tr = (r) => {
      const open = env.open === "link" ? `data-catopen="genset" data-catkey="${esc(r.id)}" data-catitem="${esc(r.id)}"` : env.open === "none" ? "" : `data-catitem="${esc(r.id)}"`;
      const pw = powerLines(r.power);
      const eng = r.engines.length ? r.engines.map((m) => `<div>${m.make ? `${esc(m.make)} ` : ""}<b>${esc(m.model)}</b></div>`).join("")
        : r.engineMakes.length ? `<div>${esc(r.engineMakes.join(", "))}</div>${r.makeVia ? `<div class="muted small">theo ${esc(r.makeVia)}</div>` : ""}`
        : r.noCode ? '<span class="muted">Nguồn không ghi hãng</span>' : '<span class="muted">—</span>';
      const engCell = r.noEngine ? `<div class="muted" title="${esc(NO_ENGINE_TIP)}">${esc(NO_ENGINE_TEXT)}</div>${r.engineMakes.length ? `<div class="small">${esc(r.engineMakes.join(", "))}</div>` : ""}` : eng;
      return `<tr class="tmrow" ${open}><td><b class="hlname">${esc(r.model)}</b>${r.noCode ? '<div><span class="chip mut" title="Bảng của nhà cung cấp ghi tổ máy mà không ghi mã động cơ: chỉ để xem, Gợi ý cấu hình chưa dùng">bảng không ghi mã động cơ</span></div>' : ""}</td>`
        + (showSup ? `<td data-l="Nhà cung cấp" class="small">${esc(env.supName ? env.supName(r.sid) : r.sid)}</td>` : "")
        + `<td data-l="Công suất" class="small">${pw.length ? pw.map((x) => `<div>${esc(x.label)}: <b>${esc(x.text)}</b></div>`).join("") : '<span class="muted">bảng không ghi công suất</span>'}${r.powerFixed ? `<div><span class="chip mut tmfixed" title="${esc(FIXED_TIP)}">${esc(FIXED_TEXT)}</span></div>` : ""}</td>`
        + `<td data-l="Tần số" class="small">${r.freq.length ? esc(r.freq.map((x) => `${x} Hz`).join(", ")) : "—"}</td>`
        + `<td data-l="Động cơ" class="small">${engCell}</td>`
        + `<td data-l="Đầu phát" class="small">${r.alternators.length ? r.alternators.map((m) => `<div>${m.make ? `${esc(m.make)} ` : ""}<b>${esc(m.model)}</b></div>`).join("") : '<span class="muted">—</span>'}</td>`
        + `<td data-l="Bộ điều khiển" class="small">${r.controllers.length ? r.controllers.map((x) => `<div><b>${esc(x.text)}</b></div>`).join("") : '<span class="muted">—</span>'}</td></tr>`;
    };
    return `<div class="tablewrap"><table class="suptable supcards tmtable"><thead>${head}</thead><tbody>${rows.map(tr).join("")}</tbody></table></div>`;
  }

  // ---------- Chi tiết: từ bản chuẩn ----------
  const CONDS = [
    ["rating", (v) => RATING[v] || v], ["load", (v) => `${num(v)}% tải`], ["enclosure", (v) => (ENCLOSURE[v] || v).toLowerCase()],
    ["distance_m", (v) => `đo ở ${num(v)} m`], ["measure", (v) => `${v}`], ["basis", (v) => ({ net: "khối lượng tịnh", gross: "khối lượng tổng", dry: "khối lượng khô" })[v] || v],
    ["order", (v) => (v === "L×W×H" ? "D × R × C" : v)], ["tank", (v) => (v === "excluded" ? "không gồm bồn" : v)], ["type", (v) => (v === "base" ? "bồn đặt dưới đế" : v)],
    ["count", (v) => `${num(v)} bồn`], ["runtime_h", (v) => `chạy ${Array.isArray(v) ? v.map(num).join("–") : num(v)} giờ`], ["kind", (v) => (v === "line-line" ? "điện áp dây" : v)],
    ["choice", (v) => (v ? "các mức để chọn" : "")], ["phase", (v) => `${num(v)} pha`], ["wires", (v) => `${(Array.isArray(v) ? v : [v]).map(num).join(" / ")} dây`],
    ["freq", (v) => `${num(v)} Hz`], ["lagging", (v) => (v ? "trễ" : "")], ["adjustable", (v) => (v ? "chỉnh được" : "")], ["minimum", (v) => (v ? "tối thiểu" : "")],
    ["voltage", (v) => `ở ${num(v)} V`], ["rpm", (v) => `${num(v)} v/p`],
  ];
  // Khoá chỉ nói bộ đọc lấy điều kiện từ đâu: không hiện.
  const COND_SKIP = new Set(["distanceFrom", "loadFrom", "unitFrom", "op", "pm"]);
  function condText(cond) {
    if (!cond || typeof cond !== "object") return [];
    const out = [];
    for (const [k, f] of CONDS) if (cond[k] != null && cond[k] !== false) { const t = f(cond[k]); if (t) out.push(t); }
    for (const [k, v] of Object.entries(cond)) if (!COND_SKIP.has(k) && !CONDS.some(([c]) => c === k) && v != null) out.push(`${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`);
    return out;
  }
  // Chữ của MỘT giá trị (không đơn vị, không điều kiện). `env.country(code)` = tên nước.
  function valueText(fid, v, env = {}) {
    if (v == null) return "";
    if (fid === "power" && typeof v === "object") return [v.kva != null ? `${num(v.kva)} kVA` : "", v.kw != null ? `${num(v.kw)} kW` : ""].filter(Boolean).join(" / ");
    if (fid === "brand_country" && typeof v === "object") return `${env.country ? env.country(v.country) : v.country}${v.groups?.length ? ` (nhóm ${v.groups.map((g) => String(g).toUpperCase()).join(", ")})` : ""}`;
    if (fid === "supplier") return env.supName ? env.supName(v) : String(v);
    if (fid === "fuel") return FUEL[v] || String(v);
    if (fid === "application") return APPLICATION[v] || String(v);
    if (Array.isArray(v)) return v.map((x) => (Array.isArray(x) ? x.map(num).join("/") : num(x))).join(" / ");
    if (typeof v === "object" && v.min != null && v.max != null) return `${num(v.min)}–${num(v.max)}`;
    if (typeof v === "boolean") return v ? "Có" : "Không";
    if (typeof v === "number") return num(v);
    if (typeof v === "object") return JSON.stringify(v);
    return String(v);
  }
  // Dấu so sánh nguồn ghi (cond.op, cond.pm): "≥ ±5 %".
  const opText = (cond) => `${cond?.op ? `${cond.op} ` : ""}${cond?.pm ? "±" : ""}`;
  // Mỗi mục của bản chuẩn → một dòng hiện: { head (mức / bản), text (số + đơn vị), notes (điều kiện + thiếu), src }. Thứ tự: mức công
  // suất, rồi máy trần → máy có vỏ giảm thanh → không ghi (trường có điều kiện trần / vỏ), rồi thứ tự bản chuẩn.
  function itemsOf(fid, items, env = {}) {
    const list = (items || []).map((it, i) => {
      const cond = it.cond || {};
      let head = "";
      if (fid === "power" && it.value && typeof it.value === "object") head = RATING[it.value.rating] || String(it.value.rating || "");
      else if (ENC_FIELDS.has(fid)) head = cond.enclosure ? ENCLOSURE[cond.enclosure] || cond.enclosure : (it.missing || []).includes("enclosure") ? ENC_NONE : "";
      const unit = it.unit ? ` ${it.unit}` : "";
      const text = `${opText(cond)}${valueText(fid, it.value, env)}${unit}`;
      const notes = [
        ...(fid === "power" && it.value?.hz != null ? [`${num(it.value.hz)} Hz`] : []),
        ...condText(Object.fromEntries(Object.entries(cond).filter(([k]) => !(ENC_FIELDS.has(fid) && k === "enclosure")))),
        ...(it.missing || []).filter((m) => !(ENC_FIELDS.has(fid) && m === "enclosure")).map((m) => MISSING[m] || `thiếu: ${m}`),
        ...(it.origin === "one-source" ? ["giá trị một nguồn internet, cần xác nhận"] : []),
        ...(fid === "power" && it.fixed ? [FIXED_NOTE] : []),
      ];
      const rank = fid === "power" ? RATING_ORDER.indexOf(it.value?.rating) : ENC_FIELDS.has(fid) ? (cond.enclosure === "open" ? 0 : cond.enclosure === "enclosed" ? 1 : 2) : 0;
      return { head, text, notes, src: it.src || null, value: it.value, rank: rank < 0 ? 9 : rank, i };
    });
    return list.sort((a, b) => a.rank - b.rank || a.i - b.i);
  }
  // env: { supName, country, srcUrl(sid, n), link(kind, model) → khoá danh mục | null, sid }
  function detailHtml(row, std, env = {}) {
    const fields = std?.fields || {};
    const srcHtml = (s) => {
      if (!s || s.n == null) return "";
      const u = String((env.srcUrl ? env.srcUrl(env.sid || row?.sid, s.n) : "") ?? "").trim();
      const url = /^https?:\/\/[^\s]/i.test(u) ? u : "";   // như safeUrl của trang: chỉ http(s) mới thành link
      return url ? ` <a class="tmsrc small" href="${esc(url)}" target="_blank" rel="noopener" title="${esc(url)}">Nguồn [${esc(s.n)}]</a>` : ` <span class="tmsrc small muted">Nguồn [${esc(s.n)}]</span>`;
    };
    const PART = { engine_model: "engine", alternator_model: "alternator", controller_model: "controller" };
    const line = (fid, x) => {
      const kind = PART[fid], key = kind && env.link ? env.link(kind, x.value) : null;
      const val = key ? `<a href="#" data-catopen="${kind}" data-catkey="${esc(key)}" title="Xem thông số">${esc(x.text)}</a>` : `<b>${esc(x.text)}</b>`;
      const make = kind && env.makeOf ? env.makeOf(kind, key) : "";
      return `<div class="tmval">${x.head ? `${esc(x.head)}: ` : ""}${val}${make ? ` <span class="muted small">(${esc(make)})</span>` : ""}${x.notes.length ? ` <span class="muted small">(${esc(x.notes.join("; "))})</span>` : ""}${srcHtml(x.src)}</div>`;
    };
    // Trường không có giá trị gom vào mục gập ở cuối khối (Khoa 13/12/2026, thay "không gập" của PR 2 to-may-tach-dong-co); mục
    // mà mọi trường đều trống thì không vẽ. Riêng ô động cơ của cấu hình không mã giữ tại chỗ vì nó nói lý do.
    const none = [];
    let noEng = 0;
    const secs = SECTIONS.map(([title, ids]) => {
      const dl = ids.map((fid) => {
        const xs = itemsOf(fid, fields[fid], env);
        // Cấu hình gom dòng không có mã động cơ (env.noEngine): ô động cơ ghi đúng lý do, không "nguồn không ghi".
        if (!xs.length && fid === "engine_model" && env.noEngine) { noEng = 1; return emptyRow(fid, FIELD[fid].vi, "data-tmf", NO_ENGINE_TEXT); }
        if (!xs.length) { none.push(emptyRow(fid, FIELD[fid].vi)); return ""; }
        return `<dt data-tmf="${fid}">${esc(FIELD[fid].vi)}</dt><dd data-tmf="${fid}">${xs.map((x) => line(fid, x)).join("")}</dd>`;
      }).join("");
      return dl ? `<h4>${esc(title)}</h4><dl class="kv kvd tmkv">${dl}</dl>` : "";
    }).join("");
    return `<div class="small muted tmcount">${FIELDS.length - none.length - noEng} / ${FIELDS.length} trường có giá trị.</div>` + secs + emptyFold(none);
  }
  // Trường không có giá trị trong bản chuẩn: chữ cố định, không đoán lý do (nguồn không ghi hoặc bộ đọc chưa đọc được).
  // "Chưa có số" (điều phối 12/12/2026, câu 4 của báo cáo): trống có thể do bộ đọc chưa đọc được, không chỉ do nguồn không ghi.
  const NO_VALUE = "Chưa có số";
  const emptyRow = (fid, vi, attr = "data-tmf", text = NO_VALUE) => `<dt ${attr}="${fid}" class="tmnone">${esc(vi)}</dt><dd ${attr}="${fid}" class="tmnone"><span class="muted" title="Bản chuẩn không có giá trị cho trường này: nguồn không ghi, hoặc bộ đọc chưa đọc được">${esc(text)}</span></dd>`;

  const emptyFold = (rows) => (rows.length ? `<details class="tmempty"><summary>${NO_VALUE}: ${rows.length} trường</summary><dl class="kv kvd tmkv">${rows.join("")}</dl></details>` : "");

  // ---------- Thông số chuẩn của động cơ / đầu phát / BĐK lắp kèm (PR 2 to-may-tach-dong-co, Khoa 12/12/2026) ----------
  // Doc `engine:<khoá>` / `alternator:<khoá>` / `controller:<khoá>` của bản chuẩn (api/specstd.js ?part=&key=): số của MODEL bộ phận,
  // gộp từ mọi NCC và tờ hãng, KHÔNG phải số NCC ghi cho tổ máy này; khối có tiêu đề riêng, không trộn với khối tổ máy.
  // Bộ trường: BẢN SAO id / nhãn / đơn vị của suppliers/spec-fields.json `parts.<part>` (test so).
  const PART_FIELDS = {
    engine: [["brand", "Hãng động cơ"], ["model", "Model động cơ"], ["brand_country", "Thương hiệu ở đâu (nước, nhóm)"], ["made_in", "Nơi sản xuất (ghi ở dòng nguồn)"], ["power_kwm", "Công suất cơ"], ["power_hp", "Công suất (HP / PS)"], ["genset_power", "Công suất điện của tổ máy mà nguồn ghi cho động cơ"], ["cylinders", "Số xi lanh"], ["cyl_layout", "Bố trí xi lanh"], ["bore_stroke", "Đường kính × hành trình", "mm"], ["displacement", "Dung tích xi lanh", "L"], ["compression", "Tỷ số nén"], ["engine_type", "Kiểu động cơ (4 kỳ, diesel)"], ["application", "Loại: máy phát điện / tàu"], ["aspiration", "Nạp khí"], ["charge_cooling", "Làm mát khí nạp"], ["governor", "Điều tốc"], ["governing_class", "Lớp ổn tần theo ISO 8528-5 (điều tốc động cơ)"], ["fuel_system", "Hệ thống phun nhiên liệu"], ["cooling", "Làm mát động cơ"], ["starting", "Khởi động"], ["electrical_vdc", "Điện áp hệ thống điện", "VDC"], ["coolant_capacity", "Dung tích nước làm mát", "L"], ["oil_capacity", "Dung tích dầu bôi trơn", "L"], ["speed", "Tốc độ quay", "rpm"], ["emission", "Tiêu chuẩn khí thải"], ["exhaust_temp", "Nhiệt độ khí xả", "°C"], ["exhaust_flow", "Lưu lượng khí xả", "m³/min"], ["exhaust_back_pressure", "Áp suất ngược khí xả cho phép", "kPa"], ["intake_air_flow", "Lưu lượng khí nạp (khí cháy)", "m³/min"], ["cooling_air_flow", "Lưu lượng gió làm mát (két nước / quạt két)", "m³/min"], ["starter_power", "Công suất đề", "kW"], ["charging_current", "Dòng sạc ắc quy", "A"], ["ambient", "Nhiệt độ môi trường làm việc (điều kiện chuẩn nguồn ghi cho động cơ)"]],
    alternator: [["brand", "Hãng đầu phát"], ["model", "Model đầu phát"], ["brand_country", "Thương hiệu ở đâu (nước, nhóm)"], ["made_in", "Nơi sản xuất"], ["ratings", "Thông số điện theo từng điện áp"], ["insulation", "Cấp cách điện"], ["winding_pitch", "Bước quấn dây"], ["wires", "Số đầu dây"], ["phases", "Số pha"], ["ip", "Cấp bảo vệ"], ["altitude", "Độ cao làm việc", "m"], ["ambient", "Nhiệt độ môi trường làm việc"], ["overspeed", "Tốc độ vượt", "rpm"], ["overload", "Khả năng quá tải của đầu phát"], ["air_flow", "Lưu lượng gió làm mát", "m3/s"], ["short_circuit", "Dòng ngắn mạch duy trì"], ["excitation", "Hệ kích từ"], ["brushless", "Không chổi than"], ["avr", "Loại AVR"], ["voltage_regulation", "Ổn định điện áp", "%"], ["voltage_adjust_range", "Dải chỉnh điện áp", "%"], ["thd_no_load", "THD không tải", "%"], ["thd_linear_load", "THD tải tuyến tính", "%"], ["tif", "TIF"], ["thf", "THF", "%"], ["poles", "Số cực"], ["bearing", "Ổ đỡ"], ["type", "Kiểu (không chổi than, tự kích)"], ["cooling", "Làm mát"], ["standards", "Tiêu chuẩn"]],
    controller: [["brand", "Hãng bộ điều khiển"], ["model", "Model"], ["order_code", "Mã đặt hàng"], ["brand_country", "Thương hiệu ở đâu (nước, nhóm)"], ["made_in", "Nơi sản xuất"], ["kind", "Loại"], ["auto_start_stop", "Tự khởi động / dừng theo lưới"], ["mains_failure", "Phát hiện mất lưới (AMF)"], ["remote_start", "Khởi động từ xa"], ["scheduler", "Hẹn giờ chạy"], ["prot_earth_fault", "Bảo vệ chạm đất"], ["prot_reverse_power", "Bảo vệ công suất ngược"], ["prot_overcurrent", "Bảo vệ quá dòng"], ["prot_mains_decoupling", "Bảo vệ mất lưới khi hoà"], ["emergency_stop", "Dừng khẩn"], ["ecu_support", "Hỗ trợ động cơ điện tử (ECU, J1939)"], ["protections", "Danh mục bảo vệ chi tiết"], ["alarms", "Danh mục cảnh báo"], ["display", "Kiểu màn hình"], ["measure_voltage", "Dải đo điện áp", "V"], ["measure_frequency", "Dải đo tần số", "Hz"], ["measure_current", "Dải đo dòng điện", "A"], ["accuracy", "Độ chính xác đo"], ["usb", "USB"], ["rs232", "RS232"], ["rs485", "RS485"], ["ethernet", "Ethernet"], ["can", "CAN"], ["modbus_rtu", "Modbus RTU"], ["modbus_tcp", "Modbus TCP"], ["snmp", "SNMP"], ["remote_monitoring", "Giám sát từ xa"], ["cellular_sms", "4G / GSM / SMS"], ["event_log", "Nhật ký sự kiện (số sự kiện)"], ["data_logging", "Ghi dữ liệu"], ["plc", "PLC lập trình"], ["synchronising", "Hoà đồng bộ"], ["load_sharing", "Chia tải"], ["load_demand", "Chạy theo nhu cầu tải"], ["dead_bus", "Đóng thanh cái chết"], ["max_sets", "Số tổ máy hoà tối đa"], ["governor_avr_control", "Điều khiển governor / AVR"], ["languages", "Ngôn ngữ hiển thị"], ["dc_supply", "Nguồn DC", "V"], ["front_ip", "Cấp bảo vệ mặt trước"], ["operating_temp", "Nhiệt độ làm việc", "°C"], ["dimensions", "Kích thước", "mm"], ["io", "Số ngõ vào / ra"], ["ul", "Chứng nhận UL"]],
  };
  for (const p of Object.keys(PART_FIELDS)) PART_FIELDS[p] = PART_FIELDS[p].map(([id, vi, unit]) => ({ id, vi, ...(unit ? { unit } : {}) }));
  const PART_VI = { engine: "động cơ", alternator: "đầu phát", controller: "bộ điều khiển" };
  // Nhãn của giá trị enum (spec-fields.json `values`; self_excited có `labels` "Tự kích"); mã không có ở đây hiện nguyên văn.
  const ENUM_VI = {
    application: { generator: "Máy phát điện", marine: "Tàu" }, cyl_layout: { inline: "Thẳng hàng", V: "Chữ V" }, aspiration: { natural: "Hút khí tự nhiên", turbo: "Tăng áp", turbo_aftercooled: "Tăng áp, làm mát khí nạp" },
    governor: { electronic: "Điện tử", mechanical: "Cơ khí", ecu: "ECU" }, excitation: { self_excited: "Tự kích", shunt: "Shunt", arep: "AREP", pmg: "PMG", aux_winding: "Cuộn phụ" },
    kind: { manual_start: "Khởi động tay", auto_start: "Tự khởi động", amf: "Tự khởi động khi mất lưới (AMF)", sync: "Hoà đồng bộ", ats: "Chuyển nguồn (ATS)", bus_tie: "Liên lạc thanh cái", remote_display: "Màn hình từ xa" },
  };
  const IO_VI = { digital_in: "Vào số", digital_out: "Ra số", analogue_in: "Vào tương tự", analogue_out: "Ra tương tự" }; // = IO_KINDS của spec-std.js
  const DUTY_VI = { continuous: "liên tục (continuous)", standby: "dự phòng (standby)", prime: "liên tục (prime)" };
  const range2 = (v) => (Array.isArray(v) ? v.map(num).join(" / ") : v && typeof v === "object" && v.min != null && v.max != null ? `${num(v.min)}–${num(v.max)}` : num(v));
  // Điều kiện / ghi chú thiếu chỉ có ở doc bộ phận (thêm vào CONDS / MISSING của khối tổ máy khi hiện).
  const PART_COND = { hp: (v) => `nguồn ghi kèm ${num(v)} HP`, ratings: (v) => `các mức ${(Array.isArray(v) ? v : [v]).map((x) => RATING[x] || x).join(" / ")}`, exempt: (v) => (v ? "nguồn ghi miễn áp dụng" : ""), application: (v) => String(v) };
  const PART_MISSING = { speed: "nguồn không ghi tốc độ", scale: "nguồn không ghi thang tiêu chuẩn", stroke: "nguồn không ghi hành trình", excitation: "nguồn không ghi hệ kích từ" };
  // Một mục của doc bộ phận → { head, text, notes } (không đơn vị mặc định của trường: chỉ đơn vị của mục).
  function partItem(part, fid, it, env = {}) {
    const v = it.value, unit = it.unit ? ` ${it.unit}` : "", cond = { ...(it.cond || {}) };
    let head = "", text, notes = [];
    if (fid === "power_kwm" && v && typeof v === "object") {
      const fig = v.kwm ?? v.figure;
      head = v.rating ? RATING[v.rating] || v.rating : ""; delete cond.rating;
      text = `${range2(fig)}${unit}`;
      if (v.rpm != null && cond.rpm == null) notes.push(`${num(v.rpm)} v/p`);
      // Tờ hãng ghi tần số / gross-net của công suất (so-hang-con-thieu, cond.hz / cond.output): chữ như màn Thông số động cơ.
      if (cond.hz != null) { notes.push(`${num(cond.hz)} Hz`); delete cond.hz; }
      if (cond.output === "gross" || cond.output === "net") { notes.push(`công suất ${cond.output}`); delete cond.output; }
      if (v.figure != null && v.kwm == null) notes.push("nguồn không ghi kW hay HP");
    } else if (fid === "power_hp" && v && typeof v === "object") {
      head = v.rating ? RATING[v.rating] || v.rating : ""; delete cond.rating;
      text = `${range2(v.hp)} ${/^bhp$/i.test(String(it.unit || "")) ? "bhp" : "HP"}`; // "bhp" như nguồn ghi (so-hang-con-thieu)
      if (v.rpm != null && cond.rpm == null) notes.push(`${num(v.rpm)} v/p`);
    } else if (fid === "ratings" && v && typeof v === "object") {
      head = [v.voltage != null ? `${num(v.voltage)} V` : "", v.hz != null ? `${num(v.hz)} Hz` : "", v.phases != null ? `${num(v.phases)} pha` : ""].filter(Boolean).join(" · ");
      text = [v.kva != null ? `${num(v.kva)} kVA` : "", v.kw != null ? `${num(v.kw)} kW` : ""].filter(Boolean).join(" / ") || "—";
      notes = [v.duty ? DUTY_VI[v.duty] || v.duty : "", v.connection || "", v.insulation_rise ? `tăng nhiệt ${v.insulation_rise}` : "", v.efficiency_pct != null ? `hiệu suất ${num(v.efficiency_pct)}%` : "",
        v.rpm != null ? `${num(v.rpm)} v/p` : "", v.winding ? `dây quấn ${v.winding}` : "", v.ambient_c != null ? `môi trường ${num(v.ambient_c)} °C` : ""].filter(Boolean);
    } else if (fid === "emission" && Array.isArray(v)) {
      // Thang null: chữ nguồn giữ ở `word` ("Tier" / "Stage", loc-dong-co-tiep C2) hiện trước mức, KHÔNG gán thang EPA / EU
      // (Khoa duyệt 15/12/2026, C1 của cau-hoi/loc-dong-co-tiep.md); ghi chú "nguồn không ghi thang tiêu chuẩn" giữ nguyên.
      const W = { Tier: "Tier", Stage: "Stage" };
      text = v.map((x) => (x && typeof x === "object" ? [x.scale ?? W[x.word] ?? null, x.level].filter((y) => y != null && y !== "").join(" ") : String(x))).join(", ");
    } else if (fid === "io" && v && typeof v === "object") {
      head = IO_VI[v.kind] || String(v.kind || ""); text = num(v.count);
    } else if (fid === "made_in") {
      text = v === "?" ? "Không rõ" : env.country ? env.country(v) : String(v);
    } else if (ENUM_VI[fid] && typeof v === "string") {
      text = ENUM_VI[fid][v] || v;
    } else text = `${opText(cond)}${valueText(fid, v, env)}${unit}`;
    const own = Object.keys(PART_COND).filter((k) => cond[k] != null).map((k) => PART_COND[k](cond[k])).filter(Boolean);
    for (const k of Object.keys(PART_COND)) delete cond[k];
    notes = [...notes, ...own, ...condText(cond), ...(it.missing || []).map((m) => MISSING[m] || PART_MISSING[m] || `thiếu: ${m}`),
      ...(typeof it.suppliers === "number" && it.suppliers > 0 ? [`${it.suppliers} NCC ghi`] : []), ...(it.origin === "one-source" ? ["giá trị một nguồn internet, cần xác nhận"] : [])];
    return { head, text, notes };
  }
  // Khối thông số chuẩn của MỘT bộ phận: mọi trường của bộ trường, trường trống nằm trong mục gập ở cuối. doc null = bản chuẩn không có model này.
  function partHtml(part, doc, env = {}) {
    const fields = doc?.fields || {}, none = [];
    const rows = PART_FIELDS[part].map((f) => {
      const xs = (fields[f.id] || []).map((it) => partItem(part, f.id, it, env));
      if (!xs.length) { none.push(emptyRow(f.id, f.vi, "data-tmp")); return ""; }
      return `<dt data-tmp="${f.id}">${esc(f.vi)}</dt><dd data-tmp="${f.id}">${xs.map((x) => `<div class="tmval">${x.head ? `${esc(x.head)}: ` : ""}<b>${esc(x.text)}</b>${x.notes.length ? ` <span class="muted small">(${esc(x.notes.join("; "))})</span>` : ""}</div>`).join("")}</dd>`;
    }).join("");
    const n = PART_FIELDS[part].filter((f) => (fields[f.id] || []).length).length;
    return `<div class="small muted tmcount">${n} / ${PART_FIELDS[part].length} trường có giá trị.</div>${rows ? `<dl class="kv kvd tmkv tmpart" data-tmpart="${part}">${rows}</dl>` : ""}${emptyFold(none)}`;
  }
  // Tiêu đề khối: nói rõ đây là số của model bộ phận (mọi NCC + tờ hãng), không phải số NCC ghi cho tổ máy.
  const partTitle = (part, model, make) => `Thông số ${PART_VI[part]} ${make ? `${make} ` : ""}${model}`;
  const PART_NOTE = (part) => `Số của model ${PART_VI[part]} trong bản chuẩn, gộp từ mọi nhà cung cấp và tờ của hãng; không phải số nhà cung cấp ghi cho tổ máy này.`;
  const partShownCount = (part, doc) => PART_FIELDS[part].reduce((a, f) => a + (doc?.fields?.[f.id] || []).length, 0);


  // ---------- ba-viec-man-hinh (Khoa duyệt 12/12/2026): hàm mới đặt riêng, gắn vào api ở cuối tệp ----------
  // (1) Tờ riêng của một dòng tổ máy: dòng nguồn không có `line` (bảng thông số MỘT model, catalog.js đọc cả tờ: u.row = null) là
  // tờ s.specTables[u.table] của NCC (đúng n). Trả null khi tờ không còn / khác n (không đoán tờ khác). Danh mục trên máy đã có
  // specTables của NCC (state.supplier), nên mở chi tiết không tải thêm byte nào.
  function sheetOf(s, u) {
    if (!s || !u || u.line || u.table == null) return null;
    const t = (s.specTables || [])[u.table];
    return t && t.n === u.n ? t : null;
  }
  // Các dòng của tờ (header rồi rows), chép nguyên văn: ô đầu là nhãn, các ô sau nối " | " là giá trị; dòng một ô chiếm cả hàng.
  // cells = cách tách ô của trang (supCells của index.html: bỏ ô rỗng đầu / cuối của dòng "|"). Dòng không có chữ nào thì bỏ.
  function sheetLines(t, cells) {
    return [...(t.header || []).map((l) => [l, true]), ...(t.rows || []).map((l) => [l, false])]
      .map(([l, head]) => ({ cells: cells(l).map((c) => String(c ?? "").trim()), head }))
      .filter((x) => x.cells.some(Boolean))
      .map((x) => (x.cells.length > 1 ? { label: x.cells[0], value: x.cells.slice(1).join(" | "), head: x.head } : { label: "", value: x.cells[0], head: x.head }));
  }
  // HTML của tờ: `limit` dòng đầu hiện sẵn, phần còn lại trong <details> "Mở hết" (tờ dài tới 85 dòng; trung vị 19).
  const SHEET_LIMIT = 12;
  function sheetHtml(t, env = {}) {
    const xs = sheetLines(t, env.cells || ((l) => String(l).split("|"))), lim = env.limit ?? SHEET_LIMIT;
    const kv = (list) => `<dl class="tmsheetkv">${list.map((x) => (x.label ? `<dt${x.head ? ' class="tmsheethead"' : ""}>${esc(x.label)}</dt><dd>${esc(x.value)}</dd>` : `<dd class="tmsheetfull${x.head ? " tmsheethead" : ""}">${esc(x.value)}</dd>`)).join("")}</dl>`;
    const head = `<div class="small"><span class="muted">Bảng thông số một model:</span> <b>${esc(t.title || "")}</b> <span class="muted">· ${xs.length} dòng, chép nguyên văn</span></div>`;
    if (xs.length <= lim + 2) return `<div class="tmsheet" data-tmsheet="${xs.length}">${head}${kv(xs)}</div>`;
    return `<div class="tmsheet" data-tmsheet="${xs.length}">${head}${kv(xs.slice(0, lim))}<details class="tmsheetmore"><summary class="small">Mở hết ${xs.length} dòng (còn ${xs.length - lim} dòng)</summary>${kv(xs.slice(lim))}</details></div>`;
  }
  // (2) Dòng Tổ máy của một tổ máy tham chiếu (Gợi ý cấu hình): q = { sid, model, engine?, line? }; keyOf = gensetKeyOf (khoá tổ
  // máy), engKeyOf = keyOf (khoá động cơ). Trả id để mở (catView.open) hoặc null (không tìm được: trang giữ cách cũ, mở hồ sơ NCC).
  // Khoá model trước; tên khác khoá thì dòng nguồn trùng nguyên văn. Một model nhiều dòng (một dòng = NCC + model + động cơ, khi
  // nhánh tách theo động cơ đã vào) thì chọn theo động cơ (r.eng / r.engines), rồi theo dòng nguồn; còn nhiều thì trả khoá model
  // `<NCC>|<model>` (`mid`: trang hiện các cấu hình của model), chưa có mid thì dòng đầu.
  function findRow(rows, q, keyOf, engKeyOf) {
    if (!q || !q.sid || !q.model) return null;
    const mid = `${q.sid}|${keyOf(q.model)}`, has = (r, line) => r.uses.some((u) => u.line === line);
    let hit = rows.filter((r) => r.sid === q.sid && (r.mid || r.id) === mid);
    if (!hit.length && q.line) hit = rows.filter((r) => r.sid === q.sid && has(r, q.line));
    if (hit.length <= 1) return hit[0]?.id ?? null;
    if (q.engine && engKeyOf) {
      // Khớp theo khoá động cơ của dòng (r.eng) HOẶC chữ ghi (keyOf của tên khác e.key ở 19 tên). Dòng CHỈ một động cơ khớp
      // thắng dòng ô hai mã "A + B" chứa nó (victory V220C: 6LTAA8.9-G2 và 6LTAA8.9-G2 + G3; to-may-tach-dong-co PR 2).
      const k = engKeyOf(q.engine), keysOf = (r) => [...(r.eng ? String(r.eng).split("+") : []), ...r.engines.map((m) => engKeyOf(m.model))];
      const e = hit.filter((r) => keysOf(r).includes(k)), only = e.filter((r) => new Set(r.eng ? String(r.eng).split("+") : r.engines.map((m) => engKeyOf(m.model))).size === 1);
      if (e.length === 1) return e[0].id;
      if (only.length === 1) return only[0].id;
      if (e.length) hit = e;
    }
    if (q.line) { const l = hit.filter((r) => has(r, q.line)); if (l.length === 1) return l[0].id; }
    return hit.every((r) => r.mid === hit[0].mid) && hit[0].mid ? hit[0].mid : hit[0].id;
  }
  const extra = { SHEET_LIMIT, sheetOf, sheetLines, sheetHtml, findRow };

  // ---------- man-dong-co-3 (Khoa duyệt 14/12/2026): phần động cơ của chi tiết Tổ máy tách số của hãng / số NCC ----------
  // CÙNG cách với mục "Thông số động cơ" của Danh mục (catEngOwnHtml): "chính hãng" = cờ `maker` của mục + id NCC hãng của doc
  // (`makers`, lượt ?makers=1 của bản chuẩn); tách bằng GenbidSpecStd.makerSplit (hàm có sẵn, không luật thứ hai). Mỗi trường: số hãng
  // in đậm + "(số của hãng <tên>)"; không có thì "Không có thông tin chính thức từ hãng"; MỌI số NCC (cả trùng số hãng) + giá trị một
  // nguồn trong khối gập sẵn "Số liệu từ Nhà Cung Cấp: N giá trị · M NCC". Cả doc không có số hãng → một câu + MỘT khối gập.
  // Trường định danh (hãng, model, nước thương hiệu, nơi sản xuất) không phải số NCC ghi cho thông số: hiện như cũ, không tách.
  // makers = null (lượt makers chưa tải / lỗi / rỗng, mục có cờ thiếu `ids` = kho trên máy cũ): KHÔNG tách, hiện như partHtml + câu
  // "Chưa tách được…" (chốt soát #1704: không nói "không có thông tin chính thức" khi chưa biết NCC hãng).
  const MK_NONE = "Không có thông tin chính thức từ hãng";
  const MK_NOSPLIT = "Chưa tách được số của hãng khỏi số nhà cung cấp (bản chuẩn chưa dùng được ở đây): dưới đây là mọi số nguồn ghi.";
  const ID_FIELDS = new Set(["brand", "model", "brand_country", "made_in"]);
  const nccFold = (sum, body) => `<details class="ctlfold nccfold"><summary><span class="chev" aria-hidden="true">▸</span>Số liệu từ Nhà Cung Cấp: ${esc(sum)}</summary><div class="ctlfoldb">${body}</div></details>`;
  const nccSum = (n, ids, one) => [`${n} giá trị`, ids ? `${ids} NCC` : "", one ? `${one} giá trị một nguồn internet` : ""].filter(Boolean).join(" · ");
  const valHtml = (x, cls = "") => `<div class="tmval${cls}">${x.head ? `${esc(x.head)}: ` : ""}<b>${esc(x.text)}</b>${x.notes.length ? ` <span class="muted small">(${esc(x.notes.join("; "))})</span>` : ""}</div>`;
  // → { mk: [mục], ncc: [mục] } theo từng trường, hoặc null (không tách được).
  function partSplit(doc, makers) {
    const S = root.GenbidSpecStd, fields = doc?.fields || {};
    if (!S || !makers || !makers.size) return null;
    const names = PART_FIELDS.engine.map((f) => f.id).filter((id) => !ID_FIELDS.has(id));
    return S.makerSplit(fields, names, makers);
  }
  // Khoá danh mục (catalog.js) của từng trường động cơ: BẢN SAO `key` của spec-fields.json parts.engine + MAKER_KEY_EXTRA của
  // spec-standard.mjs (power_hp → engPower, cyl_layout → cyl), tức đúng cách bản chuẩn ghi `makerKeys` (test so).
  const ENGINE_CAT_KEY = { power_kwm: "engPower", power_hp: "engPower", cylinders: "cyl", cyl_layout: "cyl", bore_stroke: "bore", displacement: "disp", compression: "compr", engine_type: "engType", aspiration: "asp", charge_cooling: "aircool", governor: "gov", governing_class: "govClass", fuel_system: "fuelsys", cooling: "cooling", starting: "start", electrical_vdc: "elecv", coolant_capacity: "coolant", oil_capacity: "oil", speed: "speed", emission: "emission", exhaust_temp: "exhTemp", exhaust_flow: "exhFlow", exhaust_back_pressure: "backPress", intake_air_flow: "intakeAir", cooling_air_flow: "coolAir", starter_power: "starterKw", charging_current: "chargeA", ambient: "engAmbient" };
  // Số của TỜ HÃNG cho một nhóm danh mục (catKey) của Danh mục mà màn chưa hiện được (dòng "Tờ của hãng có ghi mục này…", man-dong-co-3):
  // mục có cờ của các trường cùng khoá, tách bằng makerSplit, chữ như partItem. → [{ html }] (mỗi số một dòng in đậm) | null (không tách được).
  function partSheetVals(doc, catKey, makers, env = {}) {
    const S = root.GenbidSpecStd, ids = Object.keys(ENGINE_CAT_KEY).filter((f) => ENGINE_CAT_KEY[f] === catKey);
    if (!S || !makers || !makers.size || !ids.length) return null;
    const sp = S.makerSplit(doc?.fields || {}, ids, makers);
    if (!sp) return null;
    const name = env.makerName || ((xs) => xs.join(", "));
    return ids.flatMap((f) => (sp.mk[f] || []).filter((it) => it && typeof it === "object").map((it) => {
      const { suppliers, ...rest } = it, x = partItem("engine", f, rest, env), vi = PART_FIELDS.engine.find((y) => y.id === f)?.vi;
      x.notes = [`số của hãng ${name(it.ids || [])}`, ...(ids.length > 1 && vi ? [vi] : []), ...x.notes];
      return { label: `${x.head ? `${x.head}: ` : ""}${x.text}`, note: x.notes.join("; ") };
    }));
  }
  // ---------- gop-nhan-dong-co (Khoa 15/12/2026 đáp C2 soát #1696: "làm gộp nhãn luôn") ----------
  // Số HÃNG của nhóm công suất trên mục "Thông số động cơ" (catEngSplit): CÙNG một số mà các tờ hãng ghi hai đơn vị cùng nghĩa — "kWm"
  // (catalog perkins-power-selector, theo Hz) và "kW" công suất NET (tờ perkins.com, theo rpm) — thành MỘT ô "<số> kWm"; chữ của từng
  // tờ giữ trong ghi chú ("tờ hãng ghi: 41 kWm (…); 41 kW (…)"). Chỉ gộp khi: một số (không khoảng, không hai số), cùng một mức (prime
  // hoặc standby, mọi mục của cả hai ô cùng mức, mức có ghi), mục "kW" đều ghi net, mục "kWm" không ghi gross, và tần số / tốc độ
  // không trái nhau (50 Hz ↔ 1500 rpm, 60 Hz ↔ 1800 rpm; mục không ghi cả hai không chặn). Còn lại để riêng như trước. Chỉ màn hiện:
  // bản chuẩn, Gợi ý cấu hình, ô lọc không đổi (web/spec-std.js nằm trong dấu bản chuẩn nên luật ở đây).
  // values: `values` của GenbidSpecStd.groupOf("power", phần hãng, …); fields: phần hãng (makerSplit().mk) → [{ label, note, merged? }].
  const FREQ_OF_RPM = { 1500: 50, 1800: 60 };
  // `noteOf` (tuỳ chọn): chữ điều kiện của ô KHÔNG gộp ({ note, lines? }); màn truyền `mkNote` của catEngSplit (dòng "•", tach-dieu-kien).
  function mkPowerMerge(values, fields, noteOf) {
    const S = root.GenbidSpecStd, condNote = (v) => (v.conds?.some((c) => c.label) ? `điều kiện: ${v.conds.map((c) => c.label).filter(Boolean).join(", ")}` : "");
    const plain = (v) => ({ label: v.label, ...(noteOf ? noteOf(v) : { note: condNote(v) }) });
    if (!S || !Array.isArray(values)) return [];
    const entries = S.powerEntries(fields || {}), unitOf = (e) => (e.unit === "kWm" ? "kWm" : "kW");
    // Mục của một ô: cùng cột kwm, cùng số, cùng cờ một nguồn, cùng chữ đơn vị (đúng khoá của powerOf).
    const of = (v) => entries.filter((e) => e.col === "kwm" && !e.range && e.nums.length === 1 && v.nums?.length === 1 && e.nums[0] === v.nums[0] && !!e.oneSource === !!v.oneSource && v.label === `${String(e.nums[0]).replace(".", ",")} ${unitOf(e)}`);
    const freq = (e) => { const a = e.hz || null, b = e.rpm ? FREQ_OF_RPM[e.rpm] || `r${e.rpm}` : null; return a && b && a !== b ? "x" : a || b; };
    const ok = (mw, kw) => {
      const all = [...mw, ...kw], rs = new Set(all.map((e) => e.rating)), fs = new Set(all.map(freq).filter((x) => x != null));
      return mw.length && kw.length && rs.size === 1 && !rs.has(null) && kw.every((e) => e.basis === "net") && mw.every((e) => e.basis !== "gross") && !fs.has("x") && fs.size <= 1;
    };
    const used = new Set(), out = [];
    for (const v of values) {
      if (used.has(v)) continue;
      const mate = v.col === "kwm" && !v.range && v.nums?.length === 1 ? values.find((w) => w !== v && !used.has(w) && w.col === "kwm" && !w.range && w.nums?.length === 1 && w.nums[0] === v.nums[0] && !!w.oneSource === !!v.oneSource && w.label !== v.label) : null;
      const [mv, kv] = mate ? (/ kWm$/.test(v.label) ? [v, mate] : [mate, v]) : [];
      if (!mate || !/ kWm$/.test(mv.label) || !/ kW$/.test(kv.label) || !ok(of(mv), of(kv))) { out.push(plain(v)); continue; }
      used.add(mate);
      const w = (x) => `${x.label}${x.conds?.some((c) => c.label) ? ` (${x.conds.map((c) => c.label).filter(Boolean).join(", ")})` : ""}`;
      out.push({ label: mv.label, note: `cùng số, tờ hãng ghi: ${w(mv)}; ${w(kv)}`, merged: [mv.label, kv.label] });
    }
    return out;
  }
  function partEngineHtml(doc, makers, env = {}) {
    const sp = makers ? partSplit(doc, makers) : null;
    if (!sp) return `<div class="muted small tmmknosplit">${esc(MK_NOSPLIT)}</div>` + partHtml("engine", doc, env);
    const fields = doc?.fields || {}, none = [], name = env.makerName || ((ids) => ids.join(", "));
    const items = (o, id) => (o[id] || []).filter((it) => it && typeof it === "object");
    const anyMk = PART_FIELDS.engine.some((f) => items(sp.mk, f.id).length);
    const idRows = [], rows = [];
    let nAll = 0, oneAll = 0;
    const idsAll = new Set();
    for (const f of PART_FIELDS.engine) {
      if (ID_FIELDS.has(f.id)) {
        const xs = (fields[f.id] || []).map((it) => partItem("engine", f.id, it, env));
        if (!xs.length) none.push(emptyRow(f.id, f.vi, "data-tmp")); else idRows.push(`<dt data-tmp="${f.id}">${esc(f.vi)}</dt><dd data-tmp="${f.id}">${xs.map((x) => valHtml(x)).join("")}</dd>`);
        continue;
      }
      const mk = items(sp.mk, f.id), ncc = items(sp.ncc, f.id);
      if (!mk.length && !ncc.length) { none.push(emptyRow(f.id, f.vi, "data-tmp")); continue; }
      // Mục hãng: số NCC của mục là số NCC HÃNG, không in "N NCC ghi" (thay bằng "số của hãng <tên>").
      const own = mk.map((it) => { const { suppliers, ...rest } = it, x = partItem("engine", f.id, rest, env); x.notes = [`số của hãng ${name(it.ids || [])}`, ...x.notes]; return valHtml(x, " mkval"); }).join("");
      const ids = new Set(ncc.filter((it) => it.origin !== "one-source").flatMap((it) => it.ids || [])), one = ncc.filter((it) => it.origin === "one-source").length;
      const body = ncc.map((it) => valHtml(partItem("engine", f.id, it, env))).join("");
      nAll += ncc.length; oneAll += one; ids.forEach((x) => idsAll.add(x));
      rows.push({ f, own, body, n: ncc.length, ids: ids.size, one });
    }
    const n = PART_FIELDS.engine.filter((f) => (fields[f.id] || []).length).length;
    const count = `<div class="small muted tmcount">${n} / ${PART_FIELDS.engine.length} trường có giá trị.</div>`;
    const dl = (html) => (html ? `<dl class="kv kvd tmkv tmpart" data-tmpart="engine">${html}</dl>` : "");
    const head = (f) => `<dt data-tmp="${f.id}">${esc(f.vi)}</dt>`;
    if (!anyMk) {
      const fold = rows.length ? nccFold(`${rows.length} thông số · ${nccSum(nAll, idsAll.size, oneAll)}`, dl(rows.map((r) => head(r.f) + `<dd data-tmp="${r.f.id}">${r.body}</dd>`).join(""))) : "";
      return count + dl(idRows.join("")) + `<div class="note mkno">${esc(MK_NONE)} cho động cơ này: mọi số dưới đây do nhà cung cấp ghi.</div>` + fold + emptyFold(none);
    }
    return count + dl(idRows.join("") + rows.map((r) => head(r.f) + `<dd data-tmp="${r.f.id}">${r.own || `<div class="muted small mkno">${esc(MK_NONE)}</div>`}${r.n ? nccFold(nccSum(r.n, r.ids, r.one), r.body) : ""}</dd>`).join("")) + emptyFold(none);
  }

  // ---------- tach-dieu-kien (Khoa 15/12/2026, C1 cau-hoi/sua-1742) ----------
  // Một số công suất mà các mục ghi với một hay nhiều bộ điều kiện (`conds` của GenbidSpecStd.powerOf: mỗi bộ = mức, tốc độ, tần số, gross / net
  // của một hay nhiều mục, chữ nối ", " ở `powerCond`): mỗi bộ một DÒNG, các phần trong bộ nối " · ", chữ từng phần giữ nguyên. Chỉ chữ
  // hiển thị (bản chuẩn, Gợi ý, ô lọc không đổi; spec-std.js nằm trong dấu bản chuẩn nên tách ở đây). Không có chữ thì "" (trang thay
  // bằng câu của nó). Khoa 15/12/2026 (C1, C2 cau-hoi/tach-dieu-kien): ô chỉ MỘT bộ cũng xuống dòng như ô nhiều bộ, trang bỏ chữ
  // "điều kiện:" khỏi ngoặc; giữ "công suất net / gross". → null khi không có bộ nào | [chuỗi], cùng thứ tự `labels`.
  const COND_PART_SEP = ", ";
  function condLines(labels) {
    const xs = Array.isArray(labels) ? labels.map((l) => String(l ?? "")) : [];
    return xs.length ? xs.map((l) => l.split(COND_PART_SEP).join(" · ")) : null;
  }

  // Số giá trị bản chuẩn mà chi tiết vẽ (mỗi mục một dòng): suppliers/tab-to-may-so.mjs so với số mục của doc trên mọi model.
  const shownCount = (std) => FIELDS.reduce((a, f) => a + itemsOf(f.id, std?.fields?.[f.id]).length, 0);

  const api = { FIELDS, SECTIONS, RATING, ENCLOSURE, ENC_NONE, MISSING, NO_ENGINE, NO_ENGINE_TEXT, NO_VALUE, PART_FIELDS, PART_VI, partItem, partHtml, partTitle, PART_NOTE, partShownCount, joinKey, dropHalfPower, configsOf, indexOf, facetsOf, countsOf, countText, matches, sortRows, powerLines, listHtml, condText, valueText, itemsOf, detailHtml, shownCount, esc, num };
  root.GenbidToMay = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  Object.assign(api, extra); // ba-viec-man-hinh: dòng riêng, không sửa dòng `api` (nhánh khác cũng sửa dòng đó)
  Object.assign(api, { USE_VI, useTags }); // may-tau-phan-loai: dòng riêng như trên
  Object.assign(api, { lister }); // tang-toc-to-may: dòng riêng như trên
  Object.assign(api, { ctlOf, ctlCands, ctlPick }); // to-may-bdk: dòng riêng như trên
  Object.assign(api, { MK_NONE, MK_NOSPLIT, ENGINE_CAT_KEY, partSplit, partEngineHtml, partSheetVals }); // man-dong-co-3: dòng riêng như trên
  Object.assign(api, { mkPowerMerge }); // gop-nhan-dong-co: dòng riêng như trên
  Object.assign(api, { condLines }); // tach-dieu-kien: dòng riêng như trên
  Object.assign(api, { TYPE_VI, typeTags, voltOf, voltsOf, voltText, voltFacets, NO_VOLT }); // loc-dien-ap-nhien-lieu: dòng riêng như trên
})(typeof window !== "undefined" ? window : globalThis);

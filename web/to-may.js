// Tab "Tổ máy" của Danh mục và mục Tổ máy ở màn Nhà cung cấp (tab-to-may, Khoa duyệt 12/12/2026). Hàm thuần, không gọi mạng,
// không đọc DOM: index.html gọi để dựng danh sách / chi tiết rồi tự gắn sự kiện; Node (suppliers/tab-to-may-so.mjs, test) gọi
// lại để so số hiện trên màn với bản chuẩn trên MỌI model.
// Hai nguồn, không trộn trong cùng một ô:
//   - DANH SÁCH (tìm, lọc, bảng) dựng từ danh mục đã có trên máy (web/catalog.js build, catalog-worker.js giữ ở IndexedDB): 0 byte tải
//     thêm. `indexOf` đi các dòng y như bản chuẩn đi (suppliers/spec-standard.mjs standardOf, phần "Genset rows"): cùng khoá
//     "<NCC>|gensetKeyOf(tên)" (keyOf giữ dấu chấm giữa hai chữ số), cùng cách đếm một dòng một lần, cùng mục công suất / tần số / động cơ / đầu phát. Số trên danh sách =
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
    ["weight", "Khối lượng", "kg"], ["noise", "Độ ồn", "dB(A)"], ["genset_type", "Loại máy (máy trần / máy có vỏ giảm thanh, cố định / di động)"], ["overload", "Khả năng quá tải"],
    ["load_step", "Nhận tải một bước", "%"], ["iso8528_class", "Cấp vận hành ISO 8528-5"], ["ambient", "Nhiệt độ môi trường, độ cao"], ["breaker", "Áp-tô-mát đầu ra"],
    ["battery", "Ắc quy"], ["standards", "Tiêu chuẩn, chứng nhận"],
  ].map(([id, vi, unit]) => ({ id, vi, ...(unit ? { unit } : {}) }));
  const FIELD = Object.fromEntries(FIELDS.map((f) => [f.id, f]));
  // Khối của chi tiết (mỗi trường đúng một khối; test kiểm).
  const SECTIONS = [
    ["Nhận dạng", ["model", "supplier", "series", "brand", "brand_country", "made_in", "genset_type"]],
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
  function indexOf(cat, keyOf) {
    const sets = new Map(), seen = new Map();
    const pushUniq = (list, x, k) => { if (!list.some((y) => k(y) === k(x))) list.push(x); };
    const role = (r, e, u) => {
      if (!(u.kind !== "genset" && u.model)) return;
      const list = u.kind === "engine" ? r.engines : r.alternators;
      pushUniq(list, { model: u.model, key: e.key, make: e.make || "" }, (y) => joinKey(y.model));
    };
    const add = (e, u, fromGensets) => {
      const name = u.kind === "genset" ? u.model : u.genset;
      if (!name) return;
      const id = JSON.stringify([u.supplierId, u.n ?? null, u.table ?? null, u.row ?? null, name]);
      const key = keyOf(name), sk = `${u.supplierId}|${key}`, vai = u.kind !== "genset" && u.model ? u.kind : null;
      if (seen.has(id)) {
        if (vai && !seen.get(id).has(vai)) { seen.get(id).add(vai); role(sets.get(sk), e, u); }
        return;
      }
      seen.set(id, new Set([vai]));
      let r = sets.get(sk);
      if (!r) sets.set(sk, (r = { id: sk, sid: u.supplierId, key, model: name, power: [], freq: [], engines: [], alternators: [], engineMakes: [], rows: 0, noCode: false, uses: [] }));
      r.rows++;
      r.uses.push(u); // dòng nguồn của tổ máy (chi tiết: "Các dòng bảng ghi tổ máy này"); không chép

      for (const [rating, p] of Object.entries(u.power || {})) pushUniq(r.power, { rating, kva: p.kVA ?? null, kw: p.kW ?? null, hz: u.freq ?? null }, (y) => `${y.rating} ${y.kva} ${y.kw} ${y.hz}`);
      if (u.freq != null && !r.freq.includes(u.freq)) r.freq.push(u.freq);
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
    for (const e of cat.engines || []) for (const u of e.uses) add(e, u, false);
    for (const e of cat.alternators || []) for (const u of e.uses) add(e, u, false);
    for (const e of cat.gensets || []) for (const u of e.uses) add(e, u, true);
    const out = [...sets.values()];
    for (const r of out) {
      for (const m of r.engines) for (const x of m.make.split(" / ").filter(Boolean)) if (!r.engineMakes.includes(x)) r.engineMakes.push(x);
      r.freq.sort((a, b) => a - b);
    }
    return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }
  // Ô chọn: NCC (số model), hãng động cơ (số model; "—" = nguồn không ghi hãng / không có động cơ).
  function facetsOf(rows) {
    const sup = new Map(), make = new Map();
    for (const r of rows) {
      sup.set(r.sid, (sup.get(r.sid) || 0) + 1);
      for (const m of r.engineMakes.length ? r.engineMakes : ["—"]) make.set(m, (make.get(m) || 0) + 1);
    }
    const by = (m) => [...m].sort((a, b) => (a[0] === "—") - (b[0] === "—") || b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    return { suppliers: by(sup), makes: by(make) };
  }
  // Bộ lọc: q (model tổ máy / động cơ / đầu phát), sup, make, freq, power + unit ("kva" | "kw") + rating ("" | "prime" | "standby"):
  // tổ máy có mức công suất (cùng đơn vị, không quy đổi) từ mức cần đến cao hơn 35 %, như ô "Tổ máy cần" của Danh mục.
  function matches(r, f) {
    const q = String(f.q || "").trim().toLowerCase();
    if (q && ![r.model, ...r.engines.map((x) => x.model), ...r.alternators.map((x) => x.model)].some((x) => String(x).toLowerCase().includes(q))) return false;
    if (f.sup && r.sid !== f.sup) return false;
    if (f.make && !(f.make === "—" ? !r.engineMakes.length : r.engineMakes.includes(f.make))) return false;
    if (f.freq && !r.freq.includes(Number(f.freq))) return false;
    const v = Number(String(f.power ?? "").replace(",", "."));
    const u = f.unit === "kW" ? "kw" : "kva";
    if (v > 0 && !r.power.some((p) => (!f.rating || p.rating === f.rating) && p[u] != null && p[u] >= v && p[u] <= v * 1.35)) return false;
    return true;
  }
  const low = (r, u) => { const v = r.power.map((p) => p[u]).filter((x) => x != null); return v.length ? Math.min(...v) : Infinity; };
  function sortRows(rows, sort, supName = (x) => x) {
    const s = rows.slice();
    if (sort === "model") return s.sort((a, b) => a.model.localeCompare(b.model, "vi") || (a.id < b.id ? -1 : 1));
    if (sort === "sup") return s.sort((a, b) => String(supName(a.sid)).localeCompare(String(supName(b.sid)), "vi") || a.model.localeCompare(b.model, "vi"));
    return s.sort((a, b) => low(a, "kva") - low(b, "kva") || low(a, "kw") - low(b, "kw") || a.model.localeCompare(b.model, "vi") || (a.id < b.id ? -1 : 1));
  }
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
    const head = `<tr><th>Model tổ máy</th>${showSup ? "<th>Nhà cung cấp</th>" : ""}<th>Công suất</th><th>Tần số</th><th>Động cơ lắp kèm</th><th>Đầu phát lắp kèm</th><th>Số dòng</th></tr>`;
    const tr = (r) => {
      const open = env.open === "link" ? `data-catopen="genset" data-catkey="${esc(r.id)}" data-catitem="${esc(r.id)}"` : env.open === "none" ? "" : `data-catitem="${esc(r.id)}"`;
      const pw = powerLines(r.power);
      const eng = r.engines.length ? r.engines.map((m) => `<div>${m.make ? `${esc(m.make)} ` : ""}<b>${esc(m.model)}</b></div>`).join("")
        : r.engineMakes.length ? `<div>${esc(r.engineMakes.join(", "))}</div>${r.makeVia ? `<div class="muted small">theo ${esc(r.makeVia)}</div>` : ""}`
        : r.noCode ? '<span class="muted">Nguồn không ghi hãng</span>' : '<span class="muted">—</span>';
      return `<tr class="tmrow" ${open}><td><b class="hlname">${esc(r.model)}</b>${r.noCode ? '<div><span class="chip mut" title="Bảng của nhà cung cấp ghi tổ máy mà không ghi mã động cơ: chỉ để xem, Gợi ý cấu hình chưa dùng">bảng không ghi mã động cơ</span></div>' : ""}</td>`
        + (showSup ? `<td data-l="Nhà cung cấp" class="small">${esc(env.supName ? env.supName(r.sid) : r.sid)}</td>` : "")
        + `<td data-l="Công suất" class="small">${pw.length ? pw.map((x) => `<div>${esc(x.label)}: <b>${esc(x.text)}</b></div>`).join("") : '<span class="muted">bảng không ghi công suất</span>'}</td>`
        + `<td data-l="Tần số" class="small">${r.freq.length ? esc(r.freq.map((x) => `${x} Hz`).join(", ")) : "—"}</td>`
        + `<td data-l="Động cơ" class="small">${eng}</td>`
        + `<td data-l="Đầu phát" class="small">${r.alternators.length ? r.alternators.map((m) => `<div>${m.make ? `${esc(m.make)} ` : ""}<b>${esc(m.model)}</b></div>`).join("") : '<span class="muted">—</span>'}</td>`
        + `<td data-l="Số dòng" class="small">${r.rows}</td></tr>`;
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
    const empty = [];
    const secs = SECTIONS.map(([title, ids]) => {
      const dl = ids.map((fid) => {
        const xs = itemsOf(fid, fields[fid], env);
        if (!xs.length) { empty.push(FIELD[fid].vi); return ""; }
        return `<dt data-tmf="${fid}">${esc(FIELD[fid].vi)}</dt><dd data-tmf="${fid}">${xs.map((x) => line(fid, x)).join("")}</dd>`;
      }).join("");
      return dl ? `<h4>${esc(title)}</h4><dl class="kv tmkv">${dl}</dl>` : "";
    }).join("");
    const none = empty.length ? `<details class="tmempty"><summary class="small muted">Trường chưa có giá trị (${empty.length}): để trống</summary><div class="small muted">${esc(empty.join(", "))}</div></details>` : "";
    return secs + none;
  }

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
      const k = engKeyOf(q.engine), e = hit.filter((r) => (r.eng != null ? String(r.eng).split("+").includes(k) : r.engines.some((m) => engKeyOf(m.model) === k)));
      if (e.length === 1) return e[0].id;
      if (e.length) hit = e;
    }
    if (q.line) { const l = hit.filter((r) => has(r, q.line)); if (l.length === 1) return l[0].id; }
    return hit.every((r) => r.mid === hit[0].mid) && hit[0].mid ? hit[0].mid : hit[0].id;
  }
  const extra = { SHEET_LIMIT, sheetOf, sheetLines, sheetHtml, findRow };

  // Số giá trị bản chuẩn mà chi tiết vẽ (mỗi mục một dòng): suppliers/tab-to-may-so.mjs so với số mục của doc trên mọi model.
  const shownCount = (std) => FIELDS.reduce((a, f) => a + itemsOf(f.id, std?.fields?.[f.id]).length, 0);

  const api = { FIELDS, SECTIONS, RATING, ENCLOSURE, ENC_NONE, MISSING, joinKey, indexOf, facetsOf, matches, sortRows, powerLines, listHtml, condText, valueText, itemsOf, detailHtml, shownCount, esc, num };
  root.GenbidToMay = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  Object.assign(api, extra); // ba-viec-man-hinh: dòng riêng, không sửa dòng `api` (nhánh khác cũng sửa dòng đó)
})(typeof window !== "undefined" ? window : globalThis);

// Màn Chủ đầu tư (Khoa 12/12/2026: "làm luôn 1 màn hình Chủ Đầu Tư, anh cần xem các thông tin chi tiết của Chủ đầu tư").
// Hai phần:
//  1. Hàm thuần (GenbidInvestor.build / detail / dupes...): gom gói theo chủ đầu tư và tính số liệu mô tả từ lịch sử thầu
//     (bidhist, đã tải cho màn Nhà thầu) + gói trong danh sách của trang. Không tải thêm gì. Test: web/test/investor.test.mjs.
//  2. Màn hình (GenbidInvestor.screen(env)): index.html đưa vào các hàm vẽ / mở của nó (env), tệp này vẽ danh sách + chi tiết.
// Nguyên tắc (brief điều phối 12/12/2026): không bịa, không suy ra; mỗi số bấm được tới gói nguồn; dưới MIN_N phần thì không
// hiện tỉ lệ / trung vị / khoảng; chỗ nguồn không có thì ghi không có. Chỉ thống kê mô tả, không khẳng định thông thầu.
// Gộp tên: CHỈ theo khoá tên đã có (GenbidBidprice.invKeyOf) hoặc cùng MST (investorCode dạng 10 số / 10-3 số). Mã "z…" của
// muasamcong KHÔNG gộp: đo 12/12/2026 trên 1.623 gói, 9 mã z… dùng chung cho nhiều chi nhánh khác nhau (Vietcombank Bình Tây
// / Sài Gòn Chợ Lớn, Điện lực Phú Thọ / Thuận An), nên chỉ hiện là gợi ý "có thể cùng chủ đầu tư".
(function (root) {
  "use strict";
  const BP = () => root.GenbidBidprice || {}, CAT = () => root.GenbidCatalog || null;
  const MIN_N = 3; // ít hơn số phần này: không hiện tỉ lệ, trung vị, khoảng (chỉ liệt kê từng giá trị)
  const SOON_DAYS = 7; // gói đang mở đóng thầu trong ngần này ngày: "sắp đóng"
  const RATIO_LO = 0.3, RATIO_HI = 1.02; // giá trúng / giá gói dùng cho thống kê: như compRows của bidprice.js
  const DAY = 864e5;

  const fold = (v) => String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  const invKeyOf = (v) => (BP().invKeyOf ? BP().invKeyOf(v) : fold(v).replace(/[^a-z0-9]+/g, " ").trim());
  const mstOf = (c) => { const s = String(c || "").trim(); return /^\d{10}(-\d{3})?$/.test(s) ? s : ""; };
  // "#cdt/100%" gõ tay: decodeURIComponent ném URIError (soát #1488 mục 6) → dùng chữ như gõ.
  const decodeHash = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
  const timeOf = (v) => { const t = v ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : null; };
  // Năm theo giờ Việt Nam.
  const yearOf = (iso) => { const t = timeOf(iso); return t == null ? "" : String(new Date(t + 7 * 36e5).getUTCFullYear()); };
  const PROV_PREFIX = /^(tỉnh|thành\s*phố|tp\.?)\s+/i;
  // Tỉnh để hiện: cùng cách chọn phần như provinceOf của bidprice.js ("Xã A, Huyện B, Tỉnh C" → C), giữ dấu.
  // "Toàn quốc" / "Cả nước" không phải một tỉnh (soát #1488 mục 4): không tỉnh, không vào ô lọc.
  const NOT_PROV = /^(toàn\s*quốc|cả\s*nước|nhiều\s*tỉnh)$/iu;
  function provName(loc) {
    const parts = String(loc || "").split(/\s*[,;]\s*/).map((x) => x.trim()).filter(Boolean);
    const p = (parts.find((x) => PROV_PREFIX.test(x)) || parts[parts.length - 1] || "").replace(PROV_PREFIX, "").trim();
    return NOT_PROV.test(p) ? "" : p;
  }
  const provKeyOf = (loc) => (!provName(loc) ? "" : BP().provinceOf ? BP().provinceOf(loc) : invKeyOf(provName(loc)));
  const median = (xs) => { const a = [...xs].sort((x, y) => x - y), n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; };
  const countBy = (items, keyOf) => {
    const m = new Map();
    for (const it of items) for (const k of [].concat(keyOf(it)).filter((x) => x != null && x !== "")) { const e = m.get(k) || { key: k, n: 0, ids: [] }; e.n++; e.ids.push(it.id ?? it.key); m.set(k, e); }
    return [...m.values()].sort((a, b) => b.n - a.n || String(a.key).localeCompare(String(b.key)));
  };

  // ---------- Một gói, một phần (lô) ----------
  // Lý do nhà thầu không trúng / bị loại theo chữ nguồn ghi (thứ tự quyết định: câu "không đánh giá do xếp thứ 3" là xếp hạng).
  const REASONS = [
    // Soát #1488 (mục 1): "Không đánh giá", "Không phải giá chào thấp nhất", "Giá chào cao hơn nhà thầu trúng", "đánh giá theo
    // quy trình 02", "XH 3" là lý do về giá / thứ hạng, trước đây rơi vào "khác".
    ["rank", "Không xét tiếp vì giá / xếp hạng", new RegExp([
      String.raw`xếp\s*(hạng|thứ)|(?<![\p{L}])XH\s*\d`,
      String.raw`^\s*không\s*(được\s*)?(xem\s*xét\s*)?(tiến\s*hành\s*|thực\s*hiện\s*)?(đánh\s*giá|xét)(?!\s*(đạt|đáp))`,
      String.raw`không\s*(được\s*)?(xem\s*xét|đánh\s*giá)\s*(tiếp|do|vì)`,
      String.raw`(không|chưa)\s*(phải|đạt|xếp)?\s*(là\s*)?(nhà\s*thầu\s*có\s*)?(giá|gía)\s*(dự\s*thầu\s*|chào\s*(thầu\s*)?)?thấp\s*nhất`,
      String.raw`(giá|gía)[^.;]{0,60}(không\s*(phải|xếp|đạt)[^.;]{0,20}thấp\s*nhất|cao\s*hơn|(chưa|không|kém)\s*cạnh\s*tranh|vượt\s*giá)`,
      String.raw`(cạnh\s*tranh|yêu\s*cầu)\s*về\s*giá|quy\s*trình\s*0?2`,
    ].join("|"), "iu")],
    ["tech", "Không đạt kỹ thuật", /kỹ\s*thuật|E-?HSĐXKT|\bYCKT\b|chương\s*V\b/i],
    ["cap", "Không đạt năng lực, kinh nghiệm", /năng\s*lực|kinh\s*nghiệm|hợp\s*đồng\s*tương\s*tự|doanh\s*thu|tài\s*chính/i],
    ["valid", "Hồ sơ không hợp lệ", /hợp\s*lệ|bảo\s*đảm|bảo\s*lãnh|tư\s*cách/i],
    ["other", "Lý do khác", /[^\s]/],
  ];
  // Câu nói thẳng là trượt kỹ thuật thì là kỹ thuật dù có chữ xếp hạng / không đánh giá tiếp ("Không xếp hạng (do không đáp ứng
  // yêu cầu kỹ thuật …)", "… không đáp ứng … về kỹ thuật nên không được đánh giá tiếp").
  const TECH_FAIL = /không\s*(đáp\s*ứng|đạt)[^.;]{0,60}kỹ\s*thuật/iu;
  const reasonKind = (s) => (TECH_FAIL.test(String(s || "")) ? "tech" : (REASONS.find(([, , re]) => re.test(String(s || ""))) || REASONS[REASONS.length - 1])[0]);
  // Yêu cầu kỹ thuật hay gặp: đọc ở bản tóm tắt Chương V do bot đọc (bidhist config.text) và cột "xuất xứ yêu cầu" của
  // dòng hàng (goods.reqOrigin). Chỉ là chữ có mặt, không suy ra.
  const REQS = [
    ["g7", "Xuất xứ / thương hiệu G7", /(?<![\p{L}\p{N}])G\s*7(?![\p{L}\p{N}])/iu],
    ["eu", "Châu Âu / EU", /(?:[cC]hâu|CHÂU)\s*(?:[âÂ]u|ÂU)|(?<![\p{L}\p{N}])(?:EU|E\.U\.|Europe(?:an)?|EUROPE)(?![\p{L}\p{N}])/u],
    ["cn", "Nêu Trung Quốc", /trung\s*qu[ốô]c|(?<![\p{L}])china(?![\p{L}])/iu],
    ["vn", "Nêu Việt Nam (xuất xứ)", /xuất\s*xứ[^.;\n]{0,40}việt\s*nam|việt\s*nam[^.;\n]{0,20}xuất\s*xứ/iu],
  ];
  // Gói ĐANG MỞ chưa có lịch sử thầu nên không có Chương V bot đọc: lấy chữ từ Phân tích (Khoa duyệt 12/12/2026), bản rút gọn
  // trang đã tải sẵn (api/lite.js: đủ tóm tắt, điểm cần chú ý, điều khoản hạn chế; bảng thông số chỉ còn dòng công suất), không
  // tải thêm. Bỏ "recommendation" và câu hỏi làm rõ: là lời khuyên của Agent, không phải chữ của HSMT. Phân tích chưa xong / lỗi
  // / rỗng: "" (màn ghi "chưa có Phân tích", không suy ra).
  const ANA_SPEC_KEYS = ["item", "requirement", "quote"], ANA_HL_KEYS = ["title", "detail", "quote"];
  function anaTextOf(a) {
    const r = a && a.status === "done" && a.result && typeof a.result === "object" && !Array.isArray(a.result) ? a.result : null;
    if (!r) return "";
    const s = (v) => (typeof v === "string" ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : "");
    const rows = (list, keys) => (Array.isArray(list) ? list : []).map((x) => (x && typeof x === "object" ? keys.map((k) => s(x[k])).filter(Boolean).join(" — ") : s(x))).filter(Boolean);
    return [s(r.summary), s(r.keyInfo?.generatorCapacity), ...rows(r.generatorSets, ["quote"]), ...rows(r.technicalSpecs, ANA_SPEC_KEYS),
      ...rows(r.highlights, ANA_HL_KEYS), ...rows(r.restrictiveClauses, [])].filter(Boolean).join("\n");
  }

  // Giá trúng / giá gói và đ/kVA (soát #1488 B1, điều phối 12/12/2026): chỉ phần lĩnh vực Hàng hoá (bidhist `field` = HH) thật
  // sự mua máy phát. Bỏ xây lắp / hỗn hợp / phi tư vấn (tên gói có chữ "máy phát điện" nhưng giá trúng là cả công trình: 62,5 tỷ
  // cho "Nhà để máy phát điện…"), phần sửa chữa / di dời (bidKind), và phần mà hàng trúng có dòng không phải tổ máy hay phụ kiện
  // của nó (máy điều hoà, xe thang, máy chính tàu…; dòng không tên mà có giá cũng là chưa rõ). đ/kVA thêm: số máy phải đọc được từ
  // dòng hàng trúng (`setsOf`), không mặc định 1 máy (phần "máy phát 12 kVA giao tại kho" trúng 76,8 tỷ không có dòng hàng), kVA
  // đọc từ dòng tổ máy rồi tên phần, bỏ dung sai sau "±" trước khi đọc ("7±0,5KVA" là 7 kVA, như noTolerance của Cột Công Suất).
  // Luật riêng màn này: không đổi kvaOf / setsOf dùng chung nên Gợi ý giá không đổi. Không cắt số bằng trần nào.
  // Dòng của tổ máy: có chữ máy phát / tổ máy / ATS ở bất kỳ đâu. Phụ kiện: dòng MỞ ĐẦU bằng chữ phụ kiện (sau "Cung cấp / Lắp
  // đặt…"); xét cả dòng thì "Máy điều hoà … nối ống gió", "Ống thép đen đúc D114" lọt (thử 12/12/2026).
  const SET_CTX = /m[áa]y\s*ph[áa]t|t[ổo]\s*m[áa]y|genset|generator|m[áa]y\s*n[ổo]|\bATS\b|chuy[ểe]n\s*(đ[ổo]i\s*)?ngu[ồo]n/iu;
  const LEAD = /^(?:\s|[-–:,.;*•]|cung\s*c[ấa]p|l[ắa]p\s*đ[ặa]t|mua\s*s[ắa]m|trang\s*b[ịi]|v[àa]\b|h[ệe]\s*th[ốo]ng)+/iu;
  // `\b` của JS không coi "ỏ", "ủ" là chữ ("vỏ cách âm" từng không khớp `v[ỏo]\b`): ranh giới chữ viết bằng (?![\p{L}\p{N}]).
  // Không có: máy biến áp, UPS, thang máy, xe, máy điều hoà, ống thép / ống cấp nước (hàng khác, đắt).
  const ACCESSORY = /^(?:(?:t[ủu]|c[áa]p|v[ỏo]|b[ểe]|t[ée]c|b[ệe]|co|cb|mcb|mccb|acb|accu|quạt|xăng|diesel|disel|louver)(?![\p{L}\p{N}])|d[âa]y|c[áa]ch\s*[âa]m|ch[ốo]ng\s*[ồo]n|b[ồo]n|th[ùu]ng\s*(d[ầa]u|nhi[êe]n)|d[ầa]u|nhi[êe]n\s*li[ệe]u|dung\s*d[ịi]ch|[ốo]ng\s*(kh[óo]i|x[ảa]|tho[áa]t|b[ôo]|ti[êe]u|nh[ựu]a|hdpe|g[âa]n|xo[ắa]n|lu[ồo]n)|kh[óo]i|h[ộo]p\s*(tho[áa]t|c[ầa]u\s*dao)|c[ửu]a\s*(tho[áa]t|l[ấa]y)\s*gi[óo]|k[ée]t\s*n[ưu][ớo]c|(b[ộo]\s*)?sinh\s*h[àa]n|b[ảa]ng\s*đi[ềe]u\s*khi[ểe]n|b[ộo]\s*đi[ềe]u\s*t[ốo]c|đ[èe]n\s*b[áa]o|đ[ầa]u\s*(c[ốo]t|cos|c[ựu]c)|đ[ấa]u\s*n[ốo]i|d[ịi]ch\s*v[ụu]|c[ôo]ng\s*(v[ậa]n|l[ắa]p|nh[âa]n)|th[áa]o\s*(g[ỡo]|d[ỡo])|g[óo]i\s*v[ậa]t|c[áa]c\s*(ph[ụu]|d[ịi]ch|v[ậa]t)|b[ìi]nh\s*([ắa]c|acc)|b[ộo]\s*l[ọo]c|nghi[ệe]m\s*thu|gom\s*nhi[ệe]t|p[ôo](?![\p{L}\p{N}])|h[ộo]p|l[òo]\s*xo|gi[ảa]m\s*ch[ấa]n|c[ầa]u\s*ch[ìi]|k[ẹe]p|c[ọo]c\s*(th[ée]p|ti[ếe]p)|kh[íi]\s*th[ảa]i|thu\s*gi[óo]|container\s*c[áa]ch|ki[ểe]m\s*đ[ịi]nh|th[ôo]ng\s*gi[óo]|gi[ảa]m\s*(thanh|[âa]m)|ti[êe]u\s*[âa]m|[ắa]c\s*quy|acquy|battery|s[ạa]c|b[ơo]m\s*(d[ầa]u|nhi[êe]n)|v[ậa]n\s*chuy[ểe]n|nh[âa]n\s*c[ôo]ng|th[ửu]\s*(t[ảa]i|nghi[ệe]m)|t[ảa]i\s*gi[ảa]|đ[àa]o\s*t[ạa]o|chuy[ểe]n\s*giao|b[ảa]o\s*(h[àa]nh|d[ưu][ỡo]ng|tr[ìi])|m[óo]ng|b[ệe]\b|gi[áa]\s*đ[ỡo]|khung|ph[ụu]\s*ki[ệe]n|v[ậa]t\s*t[ưu]|chi\s*ph[íi]|aptomat|mccb|acb|c[ầa]u\s*dao|thanh\s*c[áa]i|ti[ếe]p\s*đ[ịi]a|ch[ốo]ng\s*s[ée]t|đ[ồo]ng\s*h[ồo]|b[ộo]\s*đi[ềe]u\s*khi[ểe]n|h[òo]a\s*đ[ồo]ng\s*b[ộo]|m[áa]ng|thang\s*c[áa]p|l[ọo]c|nh[ớo]t|n[ưu][ớo]c\s*l[àa]m\s*m[áa]t|ph[ầa]n\s*m[ềe]m|t[àa]i\s*li[ệe]u)/iu;
  // Phụ kiện thêm (điều phối 12/12/2026 sau soát #1488: các dòng này làm bỏ oan phần mua máy phát): phao báo mức dầu, bộ sạc ắc
  // quy, nước giải nhiệt, cao su giảm chấn / chống rung / kê chân máy, bọc cách nhiệt pô, ống khói / dẫn khí thải / thoát nhiệt /
  // dẫn gió, chụp thoát gió, cút, đường ống nhiên liệu / dầu. "Ô" của "Ống" viết thiếu dấu ("Ông thoát khói") cũng nhận.
  const ACCESSORY2 = /^(?:phao|b[ộo]\s*s[ạa]c|n[ưu][ớo]c\s*gi[ảa]i\s*nhi[ệe]t|cao\s*su\s*(?:gi[ảa]m|ch[ốo]ng|k[êe])|b[ọo]c\s*c[áa]ch\s*nhi[ệe]t|[ốôo]ng\s*(?:tho[áa]t\s*kh[óo]i|d[ẫa]n\s*(?:kh[íi]|gi[óo]))|tho[áa]t\s*nhi[ệe]t|d[ẫa]n\s*gi[óo]|ch[ụu]p\s*tho[áa]t|c[úu]t(?![\p{L}\p{N}])|đ[ưu][ờo]ng\s*[ốôo]ng\s*(?:nhi[êe]n|d[ầa]u|c[ấa]p\s*d[ầa]u))/iu;
  // Hàng khác máy phát dù đứng cạnh tổ máy (điều phối 12/12/2026): dòng riêng chống sét, dầu diesel / nhiên liệu, xăng, bộ lọc
  // riêng → phần đó không vào thống kê giá. Xét trước SET_CTX ("Dầu diesel cho máy phát" vẫn là dầu); "dầu bôi trơn / nhớt" giữ phụ kiện.
  const NOT_ACCESSORY = /^(?:ch[ốo]ng\s*s[ée]t|c[ắa]t\s*l[ọo]c\s*s[ée]t|d[ầa]u\s*(?:diesel|disel|d\.?o(?![\p{L}\p{N}])|nhi[êe]n)|diesel|disel|x[ăa]ng|nhi[êe]n\s*li[ệe]u|(?:b[ộo]\s*)?l[ọo]c(?![\p{L}\p{N}]))/iu;
  const FIELD_VI ={ HH: "Hàng hoá", XL: "Xây lắp", PTV: "Phi tư vấn", TV: "Tư vấn", HON_HOP: "Hỗn hợp" };
  const noTol = (s) => String(s || "").replace(/\s*(?:±|\+\/-|\+-)\s*\d+(?:[.,]\d+)?\s*%?/g, "");
  const kvaIn = (s) => (BP().kvaOf && s ? BP().kvaOf(noTol(s)) : null);
  // Dòng hàng trúng không phải tổ máy hay phụ kiện của nó: phần hỗn hợp, không tính giá.
  const otherGoods = (goods) => goods.filter((g) => {
    const t = [g.name, g.code].filter(Boolean).join(" ").trim();
    if (!t) return Number(g.unitPrice) > 0 || Number(g.qty) > 0;
    const s = t.normalize("NFC"), lead = s.replace(LEAD, "");
    if (BP().wonSetRow ? BP().wonSetRow(g) : false) return false;
    // "Hệ thống nhiên liệu …" là phụ kiện (đường ống, bồn): chữ "hệ thống" không bóc trước khi xét hàng khác.
    if (!/^(?:\s|[-–:,.;*•])*h[ệe]\s*th[ốo]ng/iu.test(s.replace(/^(?:\s|[-–:,.;*•]|cung\s*c[ấa]p|l[ắa]p\s*đ[ặa]t|mua\s*s[ắa]m|trang\s*b[ịi]|v[àa]\b)+/iu, "")) && NOT_ACCESSORY.test(lead)) return true;
    return !SET_CTX.test(s) && !ACCESSORY.test(lead) && !ACCESSORY2.test(lead);
  });
  function lotRowsOf(key, d, ownTax) {
    const B = BP(), lots = d?.lots || [], multi = lots.length > 1, genset = B.isGensetName ? B.isGensetName(d.bidName) : true;
    const hh = String(d?.field || "") === "HH";
    return lots.map((lot, i) => {
      const bs = lot.bidders || [], name = (multi && lot.lotName) || d.bidName || "";
      const price = Number(lot.price ?? (multi ? null : d.estimatedPrice)) || null;
      const w = bs.find((b) => b.won), wp = w ? Number(w.winPrice ?? (B.bdPrice ? B.bdPrice(w) : w.bidPrice)) || null : null;
      const supply = !B.bidKind || B.bidKind(name) === "supply";
      const raw = price > 0 && wp > 0 ? wp / price : null;
      const goods = B.lotGoods ? B.lotGoods(lot) : lot.goods || [];
      const kva = kvaIn(lot.lotName) || (multi ? null : kvaIn(d.bidName)) || (B.cfgKva ? B.cfgKva(d, multi) : null) || null;
      const others = otherGoods(lot.goods || []);
      // Vì sao phần có giá trúng mà không vào thống kê giá (hiện ở bảng Lịch sử gói).
      const priceWhy = !wp ? "" : !hh ? `lĩnh vực ${FIELD_VI[d?.field] || d?.field || "không ghi"}, không phải hàng hoá` : !genset || !supply ? "không phải mua sắm máy phát (sửa chữa, di dời…)"
        : others.length ? `hàng trúng có hàng khác máy phát (${String(others[0].name || "dòng không tên").slice(0, 40)}${others.length > 1 ? ` và ${others.length - 1} dòng khác` : ""})` : "";
      let perKva = null, units = null, kvaWhy = "";
      if (wp && !priceWhy && B.setsOf) {
        const sets = B.setsOf(goods, wp);
        units = sets.units || null;
        const setRows = goods.filter((g) => (B.wonSetRow ? B.wonSetRow(g) : true) && Number(g.qty) > 0);
        const ks = setRows.map((g) => kvaIn([g.name, g.code, g.desc].join(" "))).filter(Boolean);
        // Dòng tổ máy không ghi kVA: chỉ kVA trong TÊN phần / gói; không lấy cỡ lớn nhất của bản tóm tắt HSMT (cfgKva): IB2300177056
        // là 5 máy 1 pha 40,9 triệu / máy mà HSMT tóm tắt ghi 58 kVA (0,7 triệu/kVA vô lý).
        const nameKva = kvaIn(lot.lotName) || (multi ? null : kvaIn(d.bidName));
        const K = ks.length ? (Math.max(...ks) <= Math.min(...ks) * 1.15 ? ks[0] : null) : nameKva;
        if (!units) kvaWhy = "hàng trúng không ghi số máy";
        else if (sets.unsized) kvaWhy = "các máy khác cỡ, không đọc đủ công suất";
        else if (sets.kva) perKva = wp / sets.kva;
        else if (K) perKva = wp / (K * units);
        else kvaWhy = ks.length ? "các dòng tổ máy ghi công suất khác nhau" : "không đọc được công suất";
      }
      const tax = (b) => (B.taxKey ? B.taxKey(b) : String(b.taxCode || "").replace(/\D/g, "") || String(b.name || "").trim().toUpperCase());
      const own = ownTax ? bs.filter((b) => String(b.taxCode || "").replace(/\D/g, "") === ownTax) : [];
      // Hàng trúng: chỉ dòng là tổ máy (wonSetRow), hãng / nhãn hiệu / mã / xuất xứ như nguồn ghi; động cơ / đầu phát / bộ điều
      // khiển đọc từ ô cấu hình bằng catalog.js partsIn (như màn Nhà thầu).
      const sets = w ? goods.filter((g) => (B.wonSetRow ? B.wonSetRow(g) : true)).map((g) => {
        const parts = CAT()?.partsIn ? CAT().partsIn([g.code, g.desc].filter(Boolean).join(" | ")) : [];
        const part = (k) => { const p = parts.find((x) => x.kind === k); return p ? { make: p.make || "", model: p.model || "" } : null; };
        return { name: g.name || "", maker: String(g.maker || "").trim(), label: String(g.label || "").trim(), code: String(g.code || "").trim(), origin: String(g.origin || "").trim(), qty: g.qty ?? null,
          engine: part("engine"), alternator: part("alternator"), controller: part("controller") };
      }) : [];
      return {
        id: `${key}|${i}`, key, i, lotNo: lot.lotNo || "", lotName: multi ? lot.lotName || "" : "", multi, name, price, wp, nb: bs.length, supply, genset,
        ratioRaw: raw, ratio: raw && raw >= RATIO_LO && raw <= RATIO_HI && !priceWhy ? raw : null, kva, units, perKva, priceWhy, kvaWhy, field: d?.field || "",
        winner: w ? { name: w.name || "", id: tax(w), venture: w.venture || "" } : null,
        bidders: bs.map((b) => ({ name: b.name || "", id: tax(b), price: Number(B.bdPrice ? B.bdPrice(b) : b.bidPrice) || null, won: !!b.won, reason: String(b.reason || "").trim() })),
        reqOrigins: (lot.goods || []).map((g) => String(g.reqOrigin || "").trim()).filter(Boolean),
        sets, own: own.length ? { won: own.some((b) => b.won) } : null, final: !!d.final,
      };
    });
  }

  // t: một gói của trang ({ _key, notifyNo, bidName, investorName, location, publicDate, bidCloseDate, estimatedPrice, bidForm,
  // field, open, cancelled }); d: bidhist/<key> (có thể không có).
  // ana: Phân tích (lite) của gói; analysesReady false: trang chưa tải xong Phân tích. Điều phối 12/12/2026: gói Phân tích lúc còn
  // mở thì sau khi đóng vẫn dùng Phân tích đó (cả bản `specs` bot đọc Chương V của gói cũ); gói đã đóng không có Phân tích thì
  // không ghi "chưa có Phân tích" (nguồn của gói đã đóng là Chương V / xuất xứ yêu cầu của lịch sử thầu).
  // rq: reqtext/<TBMT> (Chương V trong thông báo mời thầu mà Sync đã đọc, gói MỚI; bản gọn cỡ config.text): dùng khi bidhist chưa có chữ.
  function tenderOf(t, d, ownTax, ana = null, analysesReady = true, analysesFailed = false, rq = null, reqFailed = false) {
    const key = t?._key || t?.notifyNo || d?.notifyNo;
    const live = !!t?.open && !(!!t?.cancelled || d?.status === "DHTBMT");
    const anaText = anaTextOf(ana);
    const loc = t?.location || d?.location || "";
    const lots = d ? lotRowsOf(key, d, ownTax) : [];
    const cfg = String(d?.config?.text || "") || String(rq?.text || "");
    return {
      key, notifyNo: t?.notifyNo || d?.notifyNo || key, bidName: t?.bidName || d?.bidName || "", inv: String(t?.investorName || d?.investorName || "").trim(),
      code: String(d?.investorCode || t?.investorCode || "").trim(), loc, prov: provName(loc), provKey: provKeyOf(loc),
      proc: String(d?.procuringEntityName || t?.procuringEntityName || "").trim(),
      pub: t?.publicDate || d?.publicDate || "", close: t?.bidCloseDate || d?.bidCloseDate || "", opened: d?.openedAt || "",
      price: Number(t?.estimatedPrice ?? d?.estimatedPrice) || null, form: t?.bidForm || d?.bidForm || "", field: t?.field || d?.field || "",
      open: !!t?.open, cancelled: !!t?.cancelled || d?.status === "DHTBMT", hist: !!d, final: !!d?.final, url: d?.url || t?.sourceUrl || "",
      cfg, cfgSrc: String(d?.config?.text ? d.config.src : rq?.text ? rq.src : d?.config?.src || ""), lots,
      // anaState: "done" có chữ Phân tích; gói đang mở: "none" chưa có / chưa xong / lỗi, "loading" trang chưa tải Phân tích, "failed" tải Phân tích bị lỗi (không phải chưa có); gói đã đóng
      // không có Phân tích: "". anaAt: giờ Phân tích; histAt: giờ bot đọc lịch sử thầu của gói (ngày dữ liệu mới nhất của mục).
      live, ana: anaText, anaState: anaText ? "done" : !live ? "" : analysesFailed ? "failed" : reqFailed ? "reqfailed" : analysesReady ? "none" : "loading",
      anaAt: anaText ? String(ana?.analyzedAt || "") : "", histAt: String(d?.config?.at || d?.at || (!d?.config?.text && rq?.text ? rq.at : "") || ""),
    };
  }

  // ---------- Gom theo chủ đầu tư ----------
  // tenders: gói của trang (allTenders, không có dự án); docs: histDocs() (bidhist máy phát + bidders/<key> của gói theo dõi).
  // Gói chỉ có trong docs cũng được tính, khi là gói máy phát (isGensetName, như màn Nhà thầu); gói của danh sách trang đã là
  // gói máy phát (bot lọc khi lấy, Khoa thêm tay) nên không lọc lại, để bấm tên chủ đầu tư ở gói nào cũng ra trang.
  // deleted: gói người dùng đã xoá (state.deleted) không hiện, như danh sách gói (soát #1488 mục 2).
  // analyses: (key) => Phân tích của gói (bản lite đã tải; null khi không có), null khi trang chưa tải xong Phân tích, hoặc chuỗi "error" khi tải Phân tích bị lỗi.
  function build(tenders, docs, { ownTax = "", now = Date.now(), deleted = null, analyses = undefined, reqtexts = null } = {}) {
    const reqErr = reqtexts === "error"; // reqtext tải lỗi: gói đang mở không có chữ nào khác ghi "không tải được", không ghi chưa có
    const B = BP(), isG = B.isGensetName || (() => true), byKey = new Map(), gone = (k) => !!deleted?.[k];
    for (const t of tenders || []) { const k = t._key || t.notifyNo; if (k && !gone(k)) byKey.set(k, t); }
    for (const [k, d] of Object.entries(docs || {})) if (!byKey.has(k) && !gone(k) && isG(d.bidName)) byKey.set(k, { _key: k, notifyNo: d.notifyNo || k, bidName: d.bidName });
    const anaOf = typeof analyses === "function" ? analyses : () => null;
    const rows = [...byKey.entries()].map(([k, t]) => tenderOf({ ...t, _key: k }, docs?.[k], ownTax, anaOf(k), analyses !== null, analyses === "error", reqErr ? null : reqtexts?.[k], reqErr)).filter((r) => r.inv || r.code);
    // Hợp nhất: cùng khoá tên, hoặc cùng MST.
    const parent = new Map(), find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
    const node = (x) => { if (!parent.has(x)) parent.set(x, x); return x; }, join = (a, b) => { a = find(node(a)); b = find(node(b)); if (a !== b) parent.set(b, a); };
    for (const r of rows) {
      const a = r.inv ? "n:" + invKeyOf(r.inv) : "t:" + r.key; node(a);
      if (mstOf(r.code)) join(a, "m:" + mstOf(r.code));
    }
    const groups = new Map();
    for (const r of rows) { const g = find(r.inv ? "n:" + invKeyOf(r.inv) : "t:" + r.key); (groups.get(g) || groups.set(g, []).get(g)).push(r); }
    const list = [...groups.values()].map((ts) => summaryOf(ts, now));
    const byName = new Map();
    for (const g of list) for (const n of g.names) byName.set(invKeyOf(n.name), g);
    return { list, find: (name) => byName.get(invKeyOf(name)) || null, now };
  }
  const tenderAt = (r) => r.close || r.opened || r.pub || "";
  function summaryOf(ts, now) {
    ts = [...ts].sort((a, b) => String(b.pub || tenderAt(b)).localeCompare(String(a.pub || tenderAt(a))) || String(b.key).localeCompare(String(a.key)));
    const names = countBy(ts, (r) => r.inv).map((x) => ({ name: x.key, n: x.n, ids: x.ids }));
    // Tên hiện: cách viết nhiều gói nhất; bằng nhau thì cách viết của gói mới nhất.
    const latest = new Map(ts.map((r, i) => [r.inv, i]).reverse());
    names.sort((a, b) => b.n - a.n || (latest.get(a.name) ?? 0) - (latest.get(b.name) ?? 0));
    const lots = ts.flatMap((r) => r.lots), withB = lots.filter((l) => l.nb > 0);
    const provs = countBy(ts.filter((r) => r.provKey), (r) => r.provKey).map((x) => ({ key: x.key, name: (ts.find((r) => r.provKey === x.key) || {}).prov || x.key, n: x.n, ids: x.ids }));
    const priced = ts.filter((r) => r.price > 0);
    const last = ts.reduce((a, r) => { const v = r.pub || tenderAt(r); return v > a ? v : a; }, "");
    return {
      id: names[0]?.name || ts[0].key, name: names[0]?.name || "", names, tenders: ts, n: ts.length,
      open: ts.filter((r) => r.open && !r.cancelled), sum: priced.reduce((a, r) => a + r.price, 0), nPriced: priced.length,
      last, lastKey: (ts.find((r) => (r.pub || tenderAt(r)) === last) || {}).key || "", provs,
      codes: countBy(ts.filter((r) => r.code), (r) => r.code).map((x) => ({ code: x.key, mst: !!mstOf(x.key), n: x.n, ids: x.ids })),
      lotsWithBidders: withB.length, avgNb: withB.length ? withB.reduce((a, l) => a + l.nb, 0) / withB.length : null,
      search: fold([...names.map((x) => x.name), ...ts.map((r) => r.code)].join(" | ")), tok: tokensOf(names[0]?.name || ""),
    };
  }

  // ---------- Gợi ý nghi trùng (không tự gộp) ----------
  const ABBR = [[/\bcp\b/g, "co phan"], [/\btnhh\b/g, "trach nhiem huu han"], [/\bmtv\b/g, "mot thanh vien"], [/\btp\b/g, "thanh pho"], [/\bbv\b/g, "benh vien"], [/\bubnd\b/g, "uy ban nhan dan"], [/\bbqlda\b/g, "ban quan ly du an"], [/\bdtxd\b/g, "dau tu xay dung"]];
  const LOOSE = new Set(["tinh", "thanh", "pho", "so", "va", "cua"]);
  function tokensOf(name) {
    let s = invKeyOf(name);
    for (const [re, to] of ABBR) s = s.replace(re, to);
    return s.split(" ").filter(Boolean);
  }
  // Nhóm khác có thể cùng chủ đầu tư: cùng mã z… của muasamcong, hay tên chỉ khác chữ viết tắt / chữ "tỉnh", "thành phố", "số".
  // Chỉ gợi ý kèm lý do.
  function dupes(g, idx, limit = 6) {
    const out = [], mine = new Set(g.codes.filter((c) => !c.mst).map((c) => c.code));
    const core = (tok) => tok.filter((w) => !LOOSE.has(w)).join(" ");
    const ac = core(g.tok);
    for (const o of idx.list) {
      if (o === g) continue;
      const z = o.codes.find((c) => !c.mst && mine.has(c.code));
      let why = z ? `cùng mã đơn vị ${z.code} trên muasamcong (mã này có lúc dùng chung cho nhiều chi nhánh)` : "";
      // Luật "một tên là tên kia thêm vài chữ" đã thử 12/12/2026 và BỎ: ra cả MobiFone miền Bắc ↔ miền Trung, Kho bạc Nhà nước ↔
      // Kho bạc Nhà nước Hà Giang (đơn vị khác nhau).
      if (!why && ac && core(o.tok) === ac) why = "tên chỉ khác chữ viết tắt hoặc chữ tỉnh / thành phố / số";
      if (why) out.push({ g: o, why });
    }
    return out.sort((x, y) => y.g.n - x.g.n).slice(0, limit);
  }

  // ---------- Chi tiết một chủ đầu tư ----------
  // rawDocs: state.bidhist nguyên (cho tỉ lệ đo trên toàn lịch sử của lockStats); now: mốc giờ.
  function detail(g, { now = Date.now(), rawDocs = null } = {}) {
    const B = BP(), ts = g.tenders, lots = ts.flatMap((r) => r.lots.map((l) => ({ ...l, t: r })));
    const open = g.open.slice().sort((a, b) => String(a.close || "9").localeCompare(String(b.close || "9")))
      .map((r) => { const ms = timeOf(r.close); return { ...r, left: ms == null ? null : ms - now, soon: ms != null && ms - now > 0 && ms - now <= SOON_DAYS * DAY }; });
    const stat = (items, val) => { const xs = items.map(val); const n = xs.length; return { n, ids: items.map((x) => x.id), ...(n >= MIN_N ? { median: median(xs), min: Math.min(...xs), max: Math.max(...xs) } : {}), values: items.map((x) => ({ id: x.id, v: val(x) })) }; };
    const ratioLots = lots.filter((l) => l.ratio), kvaLots = lots.filter((l) => l.perKva > 0);
    const withB = lots.filter((l) => l.nb > 0);
    const bucket = B.nbBucket || ((n) => (n <= 1 ? 0 : n <= 3 ? 1 : n <= 5 ? 2 : 3)), labels = B.NB_LABELS || ["1 nhà thầu", "2–3 nhà thầu", "4–5 nhà thầu", "từ 6 nhà thầu"];
    const buckets = labels.map((label, b) => { const xs = withB.filter((l) => bucket(l.nb) === b); return { label, n: xs.length, ids: xs.map((l) => l.id) }; });
    // Nhà thầu: trúng / dự theo MST (taxKey), tên hiện là tên nhiều lượt nhất.
    const people = new Map();
    for (const l of withB) for (const b of l.bidders) {
      if (!b.id) continue;
      const p = people.get(b.id) || { id: b.id, names: {}, bids: 0, wins: 0, ids: [], winIds: [] };
      p.names[b.name] = (p.names[b.name] || 0) + 1; p.bids++; p.ids.push(l.id);
      if (b.won) { p.wins++; p.winIds.push(l.id); }
      people.set(b.id, p);
    }
    const bidders = [...people.values()].map((p) => ({ ...p, name: Object.entries(p.names).sort((a, b) => b[1] - a[1])[0][0] })).sort((a, b) => b.wins - a.wins || b.bids - a.bids || a.name.localeCompare(b.name));
    const decided = withB.filter((l) => l.final);
    // Dấu hiệu "quen" / "chỉ 1 nhà thầu" theo đúng luật lockSigns của bidprice.js (Cạnh tranh dự báo), trên mọi phần có nhà
    // thầu của chủ đầu tư (gộp theo tên + MST như màn này); tỉ lệ đo trên toàn lịch sử từ lockStats.
    const signs = B.lockSigns ? B.lockSigns(withB.map((l) => ({ win: l.winner?.id || "", winName: l.winner?.name || "", taxes: l.bidders.map((b) => b.id), nb: l.nb }))) : null;
    const lockStats = rawDocs && B.lockStats ? B.lockStats(rawDocs) : null;
    // Hàng trúng theo hãng.
    const setRows = lots.flatMap((l) => l.sets.map((s) => ({ ...s, id: l.id })));
    const makeOf = (s) => s.maker || s.label || "";
    const goods = {
      lotsWon: lots.filter((l) => l.winner).length, lotsWithSets: new Set(setRows.map((s) => s.id)).size,
      genset: countBy(setRows.filter(makeOf), (s) => makeOf(s).toUpperCase()), noMaker: countBy(setRows.filter((s) => !makeOf(s)), () => "x")[0]?.ids || [],
      engine: countBy(setRows.filter((s) => s.engine?.make), (s) => s.engine.make), alternator: countBy(setRows.filter((s) => s.alternator?.make), (s) => s.alternator.make),
      controller: countBy(setRows.filter((s) => s.controller?.make), (s) => s.controller.make), origin: countBy(setRows.filter((s) => s.origin), (s) => s.origin),
    };
    // Yêu cầu kỹ thuật: theo gói, một gói một lần dù có chữ ở cả hai nguồn (Chương V / xuất xứ yêu cầu của lịch sử thầu, và Phân
    // tích của gói đang mở). Tính lại mỗi lần mở màn từ dữ liệu trang đang có, nên tự cập nhật khi Phân tích mới về.
    const cfgText = (r) => [r.cfg, r.ana].filter(Boolean).join("\n");
    const reqText = (r) => [r.cfg, ...r.lots.flatMap((l) => l.reqOrigins), r.ana].filter(Boolean).join("\n");
    const withText = ts.filter((r) => reqText(r));
    const live = (r) => !!r.live, split = (xs) => ({ open: xs.filter(live).length, closed: xs.filter((r) => !live(r)).length });
    const reqs = REQS.map(([id, label, re]) => { const xs = withText.filter((r) => re.test(reqText(r))); return { id, label, n: xs.length, ids: xs.map((r) => r.key), ...split(xs) }; });
    const syncs = withText.filter((r) => B.brandSyncOf && B.brandSyncOf(cfgText(r)));
    reqs.push({ id: "sync", label: "Đồng bộ thương hiệu (động cơ / đầu phát / bộ điều khiển cùng hãng tổ máy)", n: syncs.length, ids: syncs.map((r) => r.key), ...split(syncs) });
    const named = countBy(withText.filter((r) => cfgText(r)), (r) => (B.profileOf ? B.profileOf(cfgText(r)).tags.filter((x) => /^(động cơ|đầu phát|bộ điều khiển) /.test(x)) : []));
    const idsOf = (xs) => ({ n: xs.length, ids: xs.map((r) => r.key) });
    const reqSrc = {
      open: idsOf(withText.filter(live)), closed: idsOf(withText.filter((r) => !live(r))),
      openAna: idsOf(withText.filter((r) => live(r) && r.anaState === "done")), closedAna: idsOf(withText.filter((r) => !live(r) && r.anaState === "done")),
      // Ngày dữ liệu mới nhất của mục: giờ Phân tích / giờ bot đọc lịch sử thầu (config.at, at) của các gói có chữ.
      latest: withText.reduce((a, r) => [r.anaState === "done" ? r.anaAt : "", r.cfg || r.lots.some((l) => l.reqOrigins.length) ? r.histAt : "", a].sort().pop() || "", ""),
      // Gói đang mở chưa có Phân tích (chưa chạy, đang chạy, lỗi, rỗng) và không có chữ nào khác: ghi "chưa có Phân tích".
      openNoAna: idsOf(ts.filter((r) => r.anaState === "none" && !reqText(r))), loading: idsOf(ts.filter((r) => r.anaState === "loading" && !reqText(r))),
      failed: idsOf(ts.filter((r) => r.anaState === "failed" && !reqText(r))), reqFailed: idsOf(ts.filter((r) => r.anaState === "reqfailed" && !reqText(r))),
      closedNo: idsOf(ts.filter((r) => !live(r) && !reqText(r))),
    };
    // Lý do không trúng / bị loại (mỗi lượt dự một lần).
    const outs = withB.flatMap((l) => l.bidders.filter((b) => !b.won && b.reason).map((b) => ({ id: l.id, kind: reasonKind(b.reason), reason: b.reason.replace(/\s+/g, " ") })));
    const reasons = REASONS.map(([id, label]) => { const xs = outs.filter((o) => o.kind === id); return { id, label, n: xs.length, ids: xs.map((o) => o.id), texts: countBy(xs, (o) => o.reason) }; }).filter((x) => x.n);
    // Công ty mình (MST của trang): đã dự / trúng / không trúng / chưa có kết quả.
    const mine = lots.filter((l) => l.own), mk = (xs) => ({ n: xs.length, ids: xs.map((l) => l.id) });
    const own = { joined: mk(mine), won: mk(mine.filter((l) => l.own.won)), lost: mk(mine.filter((l) => !l.own.won && l.final)), pending: mk(mine.filter((l) => !l.own.won && !l.final)) };
    // Theo năm (năm đăng; không có thì năm đóng thầu).
    const years = countBy(ts.filter((r) => yearOf(r.pub || tenderAt(r))), (r) => yearOf(r.pub || tenderAt(r))).map((y) => {
      const rs = ts.filter((r) => y.ids.includes(r.key)), pr = rs.filter((r) => r.price > 0);
      return { year: y.key, n: y.n, ids: y.ids, sum: pr.reduce((a, r) => a + r.price, 0), nPriced: pr.length };
    }).sort((a, b) => b.year.localeCompare(a.year));
    return {
      open, lots, ratio: stat(ratioLots, (l) => l.ratio), perKva: stat(kvaLots, (l) => l.perKva),
      competition: { n: withB.length, ids: withB.map((l) => l.id), avg: withB.length ? withB.reduce((a, l) => a + l.nb, 0) / withB.length : null, buckets },
      bidders, decided: { n: decided.length, ids: decided.map((l) => l.id) }, signs, lockStats, goods,
      reqs, named, reqSrc, withText: { n: withText.length, ids: withText.map((r) => r.key) }, noText: ts.filter((r) => !reqText(r)).map((r) => r.key),
      reasons, outs: outs.length, own, years,
      forms: countBy(ts.filter((r) => r.form), (r) => r.form), fields: countBy(ts.filter((r) => r.field), (r) => r.field),
      procs: countBy(ts.filter((r) => r.proc), (r) => r.proc),
    };
  }

  // ---------- Thông tin đơn vị từ trang công khai muasamcong (investor/<mã>, bot lấy một lần, sau đó chỉ chủ đầu tư mới; Khoa 12/12/2026) ----------
  // Mỗi mã của nhóm (MST hay mã z… như nguồn ghi, KHÔNG gộp mã z… của chi nhánh) một mục: "ok" có doc, "notFound" trang không có
  // mã đó, "none" bot chưa lấy (hay trang chưa tải xong investor: loading). Không có mã nào → nhóm không lấy được.
  const infoId = (c) => String(c || "").trim().replace(/^vn/i, "");
  const SRC_OK = /^https:\/\/muasamcong\.(mof|mpi)\.gov\.vn\//;
  const addressOf = (d) => [d?.street, d?.ward, d?.province].map((x) => String(x || "").trim()).filter(Boolean).join(", ");
  function infoOf(g, info) {
    return (g?.codes || []).map((c) => {
      const doc = info ? info[infoId(c.code)] || null : null;
      const state = !info ? "loading" : !doc ? "none" : doc.notFound ? "notFound" : "ok";
      return { code: c.code, mst: c.mst, n: c.n, ids: c.ids, state, doc, address: state === "ok" ? addressOf(doc) : "", src: doc && SRC_OK.test(String(doc.src || "")) ? doc.src : "" };
    });
  }

  // ---------- Màn hình ----------
  // env (index.html): h, raw, fmtVnd, fmtDate, modal, mBanner, mScroll, progress, filtToggle, bindFilt, filtNote, timeLeft, keyLink,
  // BID_FORM, OUR_TAX, setScreenUrl(k), load() (bidhist), ready() (bidhist đã có), tenders(), docs(), rawDocs(), sig(), analyses()
  // ((key) => Phân tích lite đã tải, hoặc null khi trang chưa tải xong Phân tích),
  // openTender(key, back), bdLink(id, name).
  function screen(env) {
    const { h, raw } = env;
    let view = { id: null, q: "", prov: "", sort: "n", limit: 200, focus: null };
    let memo = { sig: null, idx: null }, listScroll = 0;
    const $ = (s) => document.querySelector(s);
    const SORT = { n: ["Số gói máy phát", (g) => g.n], open: ["Gói đang mở", (g) => g.open.length], sum: ["Tổng giá gói", (g) => g.sum], last: ["Gói gần nhất", (g) => g.last], nb: ["Nhà thầu / phần", (g) => g.avgNb ?? -1], name: ["Tên A–Z", null] };
    function index() {
      const sig = env.sig();
      if (!memo.idx || sig.length !== memo.sig.length || sig.some((x, i) => x !== memo.sig[i])) memo = { sig, idx: build(env.tenders(), env.docs(), { ownTax: env.OUR_TAX, now: Date.now(), deleted: env.deleted?.(), analyses: env.analyses ? env.analyses() : undefined, reqtexts: env.reqtexts ? env.reqtexts() : null }) };
      return memo.idx;
    }
    const vnd = (n) => (n ? env.fmtVnd(n) : "—");
    const pct = (x) => (x == null ? "—" : (100 * x).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "%");
    const num1 = (x) => (x == null ? "—" : x.toLocaleString("vi-VN", { maximumFractionDigits: 1 }));
    const day = (iso) => env.fmtDate(iso, false) || "—";
    let focusReg = [];
    // Một số bấm được: mở danh sách gói / phần nguồn của nó ở bảng Lịch sử gói.
    const fl = (text, label, ids) => { if (!ids?.length) return h`${text}`; focusReg.push({ label, ids }); return h`<a href="#invHist" class="invn" data-invfocus="${focusReg.length - 1}" title="Xem ${ids.length} gói / phần nguồn">${text}</a>`; };
    const setUrl = () => { try { if (view.id) history.replaceState(history.state, "", "#cdt/" + encodeURIComponent(view.id)); else env.setScreenUrl("inv"); } catch {} };
    function open(name = null, scroll) {
      // Quay về từ một gói (có scroll) ở đúng màn vừa rời: giữ phần đã mở rộng / đang lọc, không thì trang ngắn lại và vị trí cuộn lệch.
      if (!(scroll != null && (name || null) === view.id)) view = { ...view, id: name || null, focus: null, limit: 200, allBd: false };
      env.loadInfo?.(); // investor/<mã> (thông tin đơn vị): tải khi mở màn lần đầu, về thì màn vẽ lại (refresh, sig)
      env.modal(env.mBanner("inv", "Chủ đầu tư", "Gói đã mời và giá trúng", "", "#chu-dau-tu") + '<div id="invBody"><div class="mscroll"><div class="note">Đang tải lịch sử thầu...</div></div></div>',
        () => env.load().then(() => { render(); if (scroll) env.mScroll().scrollTop = scroll; }), "wide pane");
      setUrl();
    }
    function render() {
      const body = $("#invBody");
      if (!body || !env.ready()) return;
      const idx = index();
      if (view.id) {
        const g = idx.find(view.id);
        focusReg = [];
        body.innerHTML = h`<div class="mscroll">${raw(g ? detailHtml(g, idx) : h`<div class="dethead"><div class="row"><button class="btn sm" id="invBack">← Danh sách</button></div></div><div class="note">Không có gói máy phát nào của chủ đầu tư "${view.id}" trong dữ liệu đã tải.</div>`)}</div>`;
        return;
      }
      const provs = new Map();
      for (const g of idx.list) for (const p of g.provs) if (!provs.has(p.key)) provs.set(p.key, p.name);
      const opt = (v, l, cur) => h`<option value="${v}" ${v === cur ? "selected" : ""}>${l}</option>`;
      body.innerHTML = h`${raw(env.filtToggle("invFilt"))}<div class="row suprow">
          <input type="search" id="invQ" placeholder="Tìm tên chủ đầu tư, MST... (gõ không dấu được)" value="${view.q}" style="flex:1;min-width:180px">
          <select id="invProv" aria-label="Tỉnh / thành">${raw(opt("", "Tỉnh / thành", view.prov) + [...provs].sort((a, b) => a[1].localeCompare(b[1], "vi")).map(([k, n]) => opt(k, n, view.prov)).join(""))}</select>
          <select id="invSort" aria-label="Sắp xếp">${raw(Object.entries(SORT).map(([k, [l]]) => opt(k, "Xếp: " + l, view.sort)).join(""))}</select>
          <span class="muted small" id="invCount"></span>
        </div></div>
        <div class="mscroll"><div id="invList"></div></div>`;
      renderList();
      env.bindFilt("invFilt");
      const set = (k, v) => { view = { ...view, [k]: v, limit: 200 }; renderList(); };
      $("#invQ").oninput = (e) => set("q", e.target.value);
      $("#invProv").onchange = (e) => set("prov", e.target.value);
      $("#invSort").onchange = (e) => set("sort", e.target.value);
    }
    function renderList() {
      const box = $("#invList");
      if (!box) return;
      const idx = index(), q = fold(view.q.trim()), digits = view.q.replace(/\D/g, "");
      const key = SORT[view.sort]?.[1];
      const list = idx.list.filter((g) => (!q || g.search.includes(q) || (digits.length >= 4 && g.search.includes(digits))) && (!view.prov || g.provs.some((p) => p.key === view.prov)))
        .sort((a, b) => (key ? (key(b) > key(a) ? 1 : key(b) < key(a) ? -1 : 0) : 0) || a.name.localeCompare(b.name, "vi"));
      const nT = list.reduce((a, g) => a + g.n, 0);
      $("#invCount").textContent = `${list.length} chủ đầu tư · ${nT} gói máy phát`;
      env.filtNote("invFilt", [q, view.prov].filter(Boolean).length, `${list.length} chủ đầu tư`);
      box.innerHTML = list.length ? h`<div class="tablewrap"><table class="suptable supcards invmain"><thead><tr><th>Chủ đầu tư</th><th>Số gói máy phát</th><th>Đang mở</th><th>Tổng giá gói</th><th>Gói gần nhất</th><th>Nhà thầu / phần</th></tr></thead><tbody>${raw(list.slice(0, view.limit).map((g) => h`<tr data-invgo="${g.name}">
          <td><b class="hlname">${g.name}</b><div class="muted small">${[g.provs.map((p) => p.name).join(", "), g.codes.filter((c) => c.mst).map((c) => "MST " + c.code).join(", "), g.names.length > 1 ? `${g.names.length} cách viết tên` : ""].filter(Boolean).join(" · ")}</div></td>
          <td class="num" data-l="Số gói máy phát">${g.n}</td>
          <td class="num" data-l="Đang mở">${raw(g.open.length ? h`<span class="chip ok">${g.open.length}</span>` : "0")}</td>
          <td class="num" data-l="Tổng giá gói">${vnd(g.sum)}${raw(g.nPriced < g.n ? h`<div class="muted small">${g.nPriced}/${g.n} gói có giá</div>` : "")}</td>
          <td data-l="Gói gần nhất">${day(g.last)}</td>
          <td class="num" data-l="Nhà thầu / phần">${g.avgNb == null ? "—" : num1(g.avgNb)}${raw(g.lotsWithBidders ? h`<div class="muted small">${g.lotsWithBidders} phần đã mở thầu</div>` : "")}</td></tr>`).join(""))}</tbody></table></div>${raw(list.length > view.limit ? h`<div class="row"><button class="btn sm" id="invMore">Xem thêm (${list.length - view.limit})</button></div>` : "")}`
        : h`<div class="note">${idx.list.length ? "Không có chủ đầu tư nào khớp." : "Chưa có gói thầu nào trong dữ liệu đã tải."}</div>`;
    }

    // ---------- Chi tiết ----------
    const sec = (title, inner, id = "") => h`<section class="sec invsec" ${raw(id ? `id="${id}"` : "")}><h4>${title}</h4>${raw(inner)}</section>`;
    const few = (n, what = "phần") => h`<span class="muted small">Chỉ có ${n} ${what} (cần ít nhất ${MIN_N} để tính trung vị, khoảng hay tỉ lệ).</span>`;
    function detailHtml(g, idx) {
      const D = detail(g, { now: Date.now(), rawDocs: env.rawDocs() });
      const allIds = g.tenders.map((r) => r.key);
      const mst = g.codes.filter((c) => c.mst), zc = g.codes.filter((c) => !c.mst), sug = dupes(g, idx);
      const facts = [
        ...(g.names.length > 1 ? [["Các cách viết tên", g.names.map((x) => h`<div>${x.name} · ${raw(fl(`${x.n} gói`, `tên "${x.name}"`, x.ids))}</div>`).join("")]] : []),
        ["Mã số thuế", mst.length ? mst.map((c) => h`<div>${c.code} · ${raw(fl(`${c.n} gói`, `MST ${c.code}`, c.ids))}</div>`).join("") : h`<span class="muted">Nguồn không ghi (hoặc chỉ có mã đơn vị muasamcong)</span>`],
        ...(zc.length ? [["Mã đơn vị muasamcong", zc.map((c) => h`<div>${c.code} · ${raw(fl(`${c.n} gói`, `mã ${c.code}`, c.ids))}</div>`).join("")]] : []),
        ["Tỉnh / thành", g.provs.length ? g.provs.map((p) => h`<div>${p.name} · ${raw(fl(`${p.n} gói`, `tỉnh ${p.name}`, p.ids))}</div>`).join("") : h`<span class="muted">Nguồn không ghi địa điểm</span>`],
        ["Bên mời thầu", D.procs.length ? D.procs.map((p) => h`<div>${p.key} · ${raw(fl(`${p.n} gói`, `bên mời thầu ${p.key}`, p.ids))}</div>`).join("") : h`<span class="muted">Nguồn không ghi</span>`],
        ["Địa chỉ", addrHtml(infoOf(g, env.info ? env.info() : undefined))],
      ];
      const kpi = (label, value, sub, ids, flabel) => h`<div class="kpi invkpi"><span class="kl">${label}</span><span class="kv">${raw(ids ? fl(value, flabel || label, ids) : h`${value}`)}</span><span class="ks">${sub}</span></div>`;
      const nLots = D.competition.n;
      return h`<div class="dethead"><div class="row"><button class="btn sm" id="invBack">← Danh sách</button></div>
          <h3 class="hlname" id="invName" style="margin:8px 0 2px">${g.name}</h3>
          <div class="muted small">${[g.provs.map((p) => p.name).join(", "), mst.length ? "MST " + mst.map((c) => c.code).join(", ") : "", `${g.n} gói máy phát`].filter(Boolean).join(" · ")}</div></div>
        <div class="kpis invkpis">
          ${raw(kpi("Gói máy phát", String(g.n), `${g.tenders.filter((r) => r.hist).length} gói có lịch sử thầu`, allIds, "mọi gói"))}
          ${raw(kpi("Đang mở", String(g.open.length), D.open.filter((r) => r.soon).length ? `${D.open.filter((r) => r.soon).length} gói đóng trong ${SOON_DAYS} ngày` : "", g.open.map((r) => r.key), "gói đang mở"))}
          ${raw(kpi("Tổng giá gói", vnd(g.sum), `${g.nPriced}/${g.n} gói có giá gói`, g.tenders.filter((r) => r.price > 0).map((r) => r.key), "gói có giá gói"))}
          ${raw(kpi("Gói gần nhất", day(g.last), "ngày đăng", g.lastKey ? [g.lastKey] : null, "gói gần nhất"))}
          ${raw(kpi("Nhà thầu / phần", D.competition.avg == null ? "—" : num1(D.competition.avg), nLots ? `trung bình trên ${nLots} phần đã mở thầu` : "chưa phần nào mở thầu", D.competition.ids, "phần đã mở thầu"))}
        </div>
        <dl class="kv kvw invfacts">${raw(facts.map(([k, v]) => h`<dt>${k}</dt><dd>${raw(v)}</dd>`).join(""))}</dl>
        ${raw(unitHtml(infoOf(g, env.info ? env.info() : undefined)))}
        ${raw(sug.length ? h`<div class="note small invdup"><b>Có thể cùng chủ đầu tư (chưa gộp, chỉ để xem):</b><ul class="clean">${raw(sug.map((s) => h`<li><a href="#" data-invgo="${s.g.name}">${s.g.name}</a> · ${s.g.n} gói · <span class="muted">${s.why}</span></li>`).join(""))}</ul></div>` : "")}
        ${raw(openHtml(D))}
        ${raw(priceHtml(D))}
        ${raw(competeHtml(D))}
        ${raw(biddersHtml(D))}
        ${raw(goodsHtml(D))}
        ${raw(reqHtml(D, g))}
        ${raw(reasonHtml(D))}
        ${raw(ownHtml(D))}
        ${raw(formHtml(D))}
        ${raw(yearHtml(D))}
        ${raw(histHtml(g, D))}`;
    }
    // Địa chỉ + thông tin đơn vị (investor/<mã>): kèm ngày lấy và link trang nguồn (brief điều phối 12/12/2026, Khoa duyệt).
    const srcLink = (x) => (x.src ? h` · <a href="${x.src}" target="_blank" rel="noopener" title="Trang đơn vị trên muasamcong">nguồn ↗</a>` : "");
    const gotAt = (x) => h`<span class="muted small">lấy ${day(x.doc?.fetchedAt)}${raw(srcLink(x))}</span>`;
    function addrHtml(items) {
      if (!items.length) return h`<span class="muted">Nguồn không ghi mã đơn vị nên chưa lấy được thông tin từ muasamcong</span>`;
      if (items.every((x) => x.state === "loading")) return h`<span class="muted">Đang tải thông tin đơn vị...</span>`;
      return items.map((x) => h`<div class="invaddr">${raw(items.length > 1 ? h`<span class="muted small">${x.code}:</span> ` : "")}${raw(
        x.state === "ok" ? (x.address ? h`${x.address} ${raw(gotAt(x))}` : h`<span class="muted">Trang muasamcong không ghi địa chỉ</span> ${raw(gotAt(x))}`)
        : x.state === "notFound" ? h`<span class="muted">Trang công khai muasamcong không có mã này</span> ${raw(gotAt(x))}`
        : x.state === "loading" ? h`<span class="muted">Đang tải...</span>` : h`<span class="muted">Chưa lấy (bot lấy thông tin chủ đầu tư mới sau lượt Sync)</span>`)}</div>`).join("");
    }
    function unitHtml(items) {
      const ok = items.filter((x) => x.state === "ok");
      if (!ok.length) return "";
      const row = (k, v) => (v ? h`<dt>${k}</dt><dd>${v}</dd>` : "");
      return sec("Thông tin đơn vị (muasamcong)", ok.map((x) => { const d = x.doc; return h`<dl class="kv kvw invunit">
          ${raw(ok.length > 1 ? row("Mã", x.code) : "")}${raw(row("Tên đầy đủ", d.fullName))}${raw(row("Tên tiếng Anh", d.enName))}${raw(row("Mã định danh", d.orgCode))}
          ${raw(row("Mã số thuế", d.taxCode))}${raw(row("Tình hình pháp lý", d.businessType))}${raw(row("Cơ quan chủ quản", d.agency))}${raw(row("Mã quan hệ ngân sách", d.budgetCode))}
          ${raw(row("Tỉnh / thành", d.province))}${raw(row("Địa chỉ trụ sở", x.address))}${raw(row("Điện thoại cơ quan", d.phone))}${raw(row("Website", d.web))}
          <dt>Ngày lấy</dt><dd>${day(d.fetchedAt)}${raw(srcLink(x))}</dd></dl>`; }).join("")
        + h`<div class="muted small">Chỉ thông tin của đơn vị trên trang công khai "Tổ chức, cá nhân được phê duyệt"; không lưu thông tin cá nhân (người đại diện, số di động). Trường trang không ghi thì không hiện.</div>`);
    }
    function openHtml(D) {
      if (!D.open.length) return sec("Gói đang mở", '<div class="muted small">Không có gói nào đang mở trong danh sách của trang.</div>');
      return sec(`Gói đang mở (${D.open.length})`, h`<div class="tablewrap"><table class="suptable supcards"><thead><tr><th>Gói thầu</th><th>Đóng thầu</th><th>Giá gói</th><th>Hình thức</th></tr></thead><tbody>${raw(D.open.map((r) => { const tl = env.timeLeft(r.close); return h`<tr>
          <td><a href="#" data-invtender="${r.key}"><b>${r.bidName}</b></a><div class="muted small">${r.notifyNo}</div></td>
          <td data-l="Đóng thầu">${env.fmtDate(r.close) || "—"}${raw(tl ? h` <span class="tleft ${r.soon ? "urgent" : ""}" style="margin:0">${tl.text}</span>` : "")}</td>
          <td class="num" data-l="Giá gói">${vnd(r.price)}</td><td data-l="Hình thức">${env.BID_FORM[r.form] || r.form || "—"}</td></tr>`; }).join(""))}</tbody></table></div>`);
    }
    function statLine(s, fmt, what) {
      if (!s.n) return h`<span class="muted small">Chưa có ${what}.</span>`;
      if (s.median == null) return h`${raw(fl(`${s.n} phần`, what, s.ids))}: ${s.values.map((x) => fmt(x.v)).join("; ")}. ${raw(few(s.n))}`;
      return h`Trung vị <b>${fmt(s.median)}</b> · thấp nhất ${fmt(s.min)} · cao nhất ${fmt(s.max)} · từ ${raw(fl(`${s.n} phần`, what, s.ids))}`;
    }
    function priceHtml(D) {
      return sec("Giá trúng so với giá gói", h`<div>${raw(statLine(D.ratio, pct, "phần mua sắm máy phát có giá gói và giá trúng"))}</div>
        <div style="margin-top:6px">Giá trúng theo kVA: ${raw(statLine(D.perKva, (v) => env.fmtVnd(Math.round(v)) + "/kVA", "phần đọc được công suất và số máy"))}</div>
        <div class="muted small" style="margin-top:6px">Chỉ tính phần lĩnh vực Hàng hoá mua máy phát: bỏ xây lắp, hỗn hợp, sửa chữa, di dời và phần có hàng trúng khác máy phát (điều hoà, xe, máy tàu…); giá trúng trong 30–102% giá gói. Giá theo kVA chỉ tính phần mà hàng trúng ghi số máy, chia cho công suất × số máy. Phần không tính vẫn có ở bảng Lịch sử gói, kèm lý do.</div>`);
    }
    function competeHtml(D) {
      const c = D.competition;
      if (!c.n) return sec("Mức cạnh tranh", '<div class="muted small">Chưa có phần nào mở thầu.</div>');
      const show = c.n >= MIN_N;
      return sec("Mức cạnh tranh", h`<div>Trung bình <b>${num1(c.avg)}</b> nhà thầu mỗi phần, trên ${raw(fl(`${c.n} phần đã mở thầu`, "phần đã mở thầu", c.ids))}.</div>
        <div class="invbars">${raw(c.buckets.map((b) => h`<div class="invbar"><span class="invbl">${b.label}</span><span class="invbt"><i style="width:${String(c.n ? Math.round((100 * b.n) / c.n) : 0)}%"></i></span><span class="num">${raw(fl(String(b.n), b.label, b.ids))}${show ? ` (${Math.round((100 * b.n) / c.n)}%)` : ""}</span></div>`).join(""))}</div>
        ${raw(show ? "" : few(c.n))}`);
    }
    function biddersHtml(D) {
      if (!D.bidders.length) return sec("Nhà thầu đã dự", '<div class="muted small">Chưa có nhà thầu nào (chưa phần nào mở thầu).</div>');
      const s = D.signs, st = D.lockStats, rate = (x) => (x && x.n >= 20 ? Math.round((100 * x.again) / x.n) + "%" : null), rate1 = (x) => (x && x.n >= 20 ? Math.round((100 * x.one) / x.n) + "%" : null);
      const top = s?.top, notes = [];
      if (s && s.quen && top) notes.push(h`${top.name} trúng ${top.wins} / ${s.n} phần đã mở thầu (từ 2 phần và từ một nửa trở lên).${rate(st?.quen) ? ` Trên toàn lịch sử, ở chủ đầu tư có dấu hiệu này, nhà thầu đó trúng lại ${rate(st.quen)} gói kế tiếp (${st.quen.n} gói; mọi gói: ${rate(st.all)}).` : ""}`);
      if (s && s.single) notes.push(h`${s.one} / ${s.n} phần chỉ có 1 nhà thầu (từ 2/3 trở lên).${rate1(st?.single) ? ` Trên toàn lịch sử, gói kế tiếp của chủ đầu tư có dấu hiệu này chỉ 1 nhà thầu ở ${rate1(st.single)} gói (${st.single.n} gói; mọi gói: ${rate1(st.all)}).` : ""}`);
      const rows = view.allBd ? D.bidders : D.bidders.slice(0, 15);
      return sec(`Nhà thầu đã dự (${D.bidders.length})`, h`${raw(notes.length ? h`<div class="note small"><b>Thống kê mô tả (luật dấu hiệu của Cạnh tranh dự báo), không phải kết luận:</b><ul class="clean">${raw(notes.map((n) => `<li>${n}</li>`).join(""))}</ul></div>` : "")}
        <div class="tablewrap"><table class="suptable supcards"><thead><tr><th>Nhà thầu</th><th>Trúng</th><th>Lượt dự</th></tr></thead><tbody>${raw(rows.map((p) => h`<tr>
          <td>${raw(env.bdLink(p.id, p.name))}${raw(/^\d+$/.test(p.id) ? h`<div class="muted small">MST ${p.id}</div>` : "")}</td>
          <td class="num" data-l="Trúng">${raw(fl(String(p.wins), `${p.name} trúng`, p.winIds))}</td>
          <td class="num" data-l="Lượt dự">${raw(fl(String(p.bids), `${p.name} dự`, p.ids))}</td></tr>`).join(""))}</tbody></table></div>
        ${raw(D.bidders.length > rows.length ? h`<div class="row" style="margin-top:8px"><button class="btn sm" id="invMoreBd">Xem thêm ${D.bidders.length - rows.length} nhà thầu</button></div>` : "")}`);
    }
    const LONG = 32;
    function goodsHtml(D) {
      const G = D.goods;
      if (!G.lotsWon) return sec("Hàng trúng", '<div class="muted small">Chưa có phần nào có nhà thầu trúng.</div>');
      // Ô nguồn ghi cả câu ("Nhãn hiệu: …; Ký mã hiệu: …", "Tham chiếu danh mục…") gập riêng, để dòng chính đọc được.
      const item = (label) => (x) => h`${x.key} ${raw(fl(`(${x.n})`, `${label} ${x.key}`, x.ids))}`;
      const line = (label, list) => (list.length ? h`<div class="invline"><span class="muted">${label}:</span> ${raw(list.filter((x) => x.key.length <= LONG).map(item(label)).join(", "))}${raw(list.some((x) => x.key.length > LONG) ? h`<details><summary class="small muted">Ô nguồn ghi dài (${list.filter((x) => x.key.length > LONG).length})</summary><ul class="clean small">${raw(list.filter((x) => x.key.length > LONG).map((x) => `<li>${item(label)(x)}</li>`).join(""))}</ul></details>` : "")}</div>` : h`<div><span class="muted">${label}:</span> <span class="muted small">nguồn không ghi</span></div>`);
      return sec("Hàng trúng (dòng tổ máy)", h`<div class="muted small" style="margin-bottom:4px">${G.lotsWon} phần có nhà thầu trúng, ${G.lotsWithSets} phần có dòng tổ máy trong hàng trúng. Số trong ngoặc là số dòng tổ máy.</div>
        ${raw(line("Hãng / nhãn hiệu tổ máy", G.genset))}${raw(G.noMaker.length ? h`<div class="muted small">${raw(fl(`${G.noMaker.length} dòng`, "dòng tổ máy không ghi hãng", G.noMaker))} không ghi hãng tổ máy.</div>` : "")}
        ${raw(line("Động cơ", G.engine))}${raw(line("Đầu phát", G.alternator))}${raw(line("Bộ điều khiển", G.controller))}${raw(line("Xuất xứ ghi ở hàng trúng", G.origin))}
        <div class="muted small" style="margin-top:4px">Động cơ / đầu phát / bộ điều khiển đọc từ ô cấu hình của hàng trúng (như màn Nhà thầu); dòng không ghi thì không có.</div>`);
    }
    function reqHtml(D, g) {
      const S = D.reqSrc;
      // Gói đang mở chưa có Phân tích / trang còn đang tải Phân tích: ghi rõ, không suy ra.
      const nMiss = S.openNoAna.n + S.closedNo.n, histAt = env.histAt ? env.histAt() : "";
      // Ngày dữ liệu mới nhất của mục + số gói còn thiếu chữ (điều phối 12/12/2026) + ngày bot đọc lịch sử thầu lần cuối (toàn bộ).
      const fresh = h`<div class="muted small invfresh">Dữ liệu mới nhất của mục này: ${S.latest ? day(S.latest) : "—"}${histAt ? ` · lịch sử thầu bot đọc lần cuối ${day(histAt)}` : ""}${raw(nMiss ? h` · còn ${raw(fl(`${nMiss} gói`, "gói chưa có chữ yêu cầu", [...S.openNoAna.ids, ...S.closedNo.ids]))} chưa có chữ yêu cầu${S.closedNo.n ? ` (${S.closedNo.n} đã đóng)` : ""}` : "")}.</div>`;
      const pend = h`${raw(S.openNoAna.n ? h`<div class="muted small invnoana">${raw(fl(`${S.openNoAna.n} gói đang mở`, "gói đang mở chưa có Phân tích", S.openNoAna.ids))} chưa có Phân tích.</div>` : "")}${raw(S.loading.n ? h`<div class="muted small">Đang tải Phân tích của ${S.loading.n} gói đang mở...</div>` : "")}${raw(S.failed.n ? h`<div class="muted small invanaerr">Không tải được Phân tích của ${S.failed.n} gói đang mở.</div>` : "")}${raw(S.reqFailed.n ? h`<div class="muted small invreqerr">Không tải được chữ yêu cầu của gói mới (${S.reqFailed.n} gói đang mở); chưa phải là thiếu chữ.</div>` : "")}${raw(fresh)}`;
      if (!D.withText.n) return sec("Yêu cầu kỹ thuật hay gặp", h`<div class="muted small">Không gói nào có chữ yêu cầu (Chương V bot đọc, cột xuất xứ yêu cầu hay Phân tích) trong ${g.n} gói.</div>${raw(pend)}`);
      const show = D.withText.n >= MIN_N;
      const part = (n, ids, what, label) => (n ? fl(`${n} ${what}`, label, ids) : `0 ${what}`);
      const by = (r) => (r.n ? ` · ${[r.open ? `${r.open} đang mở` : "", r.closed ? `${r.closed} đã đóng` : ""].filter(Boolean).join(", ")}` : "");
      return sec("Yêu cầu kỹ thuật hay gặp", h`<div class="muted small" style="margin-bottom:4px">Trên ${raw(fl(`${D.withText.n} gói`, "gói có chữ yêu cầu", D.withText.ids))} có chữ yêu cầu (mỗi gói tính một lần):
          ${raw(part(S.open.n, S.open.ids, "gói đang mở", "gói đang mở có chữ yêu cầu"))}${S.openAna.n ? ` (${S.openAna.n} từ Phân tích)` : ""},
          ${raw(part(S.closed.n, S.closed.ids, "gói đã đóng", "gói đã đóng có chữ yêu cầu"))} (bản tóm tắt Chương V do bot đọc, cột "xuất xứ yêu cầu" của hàng hoá${S.closedAna.n ? `, hoặc Phân tích: ${S.closedAna.n} gói` : ""}).
          Chỉ là chữ có trong đó, không suy ra. Phân tích dùng bản rút gọn trang đã tải (tóm tắt, điểm cần chú ý, điều khoản hạn chế, dòng công suất), không có đủ bảng thông số.</div>
        ${raw(pend)}
        <ul class="clean">${raw(D.reqs.map((r) => h`<li>${r.label}: ${raw(fl(`${r.n} gói`, r.label, r.ids))}${show && r.n ? ` (${Math.round((100 * r.n) / D.withText.n)}%)` : ""}<span class="muted small">${by(r)}</span></li>`).join(""))}</ul>
        ${raw(D.named.length ? h`<div><span class="muted">Hãng nêu tên trong Chương V / Phân tích (kể cả "hoặc tương đương"):</span> ${raw(D.named.map((x) => h`${x.key} ${raw(fl(`(${x.n})`, x.key, x.ids))}`).join(", "))}</div>` : '<div class="muted small">Chương V / Phân tích không nêu tên hãng nào.</div>')}
        ${raw(show ? "" : few(D.withText.n, "gói"))}`);
    }
    function reasonHtml(D) {
      if (!D.outs) return sec("Lý do nhà thầu không trúng / bị loại", '<div class="muted small">Nguồn không ghi lý do nào (hoặc chưa phần nào có kết quả).</div>');
      return sec("Lý do nhà thầu không trúng / bị loại", h`<ul class="clean">${raw(D.reasons.map((r) => h`<li>${r.label}: ${raw(fl(`${r.n} lượt`, r.label, r.ids))}<details><summary class="small muted">Chữ nguồn ghi (${r.texts.length})</summary><ul class="clean small">${raw(r.texts.map((x) => h`<li>${x.key} · ${raw(fl(`${x.n} lượt`, x.key.slice(0, 60), x.ids))}</li>`).join(""))}</ul></details></li>`).join(""))}</ul>
        <div class="muted small">Xếp nhóm theo chữ nguồn ghi (kỹ thuật, năng lực, xếp hạng…); mỗi lượt dự không trúng có ghi lý do tính một lần.</div>`);
    }
    function ownHtml(D) {
      const o = D.own;
      if (!o.joined.n) return sec("Công ty mình", '<div class="muted small">Công ty chưa dự phần nào của chủ đầu tư này (theo MST trong lịch sử thầu).</div>');
      return sec("Công ty mình", h`Đã dự ${raw(fl(`${o.joined.n} phần`, "phần công ty đã dự", o.joined.ids))} · trúng ${raw(fl(String(o.won.n), "phần công ty trúng", o.won.ids))} · không trúng ${raw(fl(String(o.lost.n), "phần công ty không trúng", o.lost.ids))}${raw(o.pending.n ? h` · chưa có kết quả ${raw(fl(String(o.pending.n), "phần chưa có kết quả", o.pending.ids))}` : "")}`);
    }
    function formHtml(D) {
      const FIELD = FIELD_VI;
      if (!D.forms.length && !D.fields.length) return "";
      return sec("Hình thức lựa chọn, lĩnh vực", h`<div>${raw(D.forms.map((x) => h`${env.BID_FORM[x.key] || x.key} ${raw(fl(`(${x.n})`, env.BID_FORM[x.key] || x.key, x.ids))}`).join(" · "))}</div>
        <div class="muted small" style="margin-top:4px">${raw(D.fields.map((x) => h`${FIELD[x.key] || x.key} ${raw(fl(`(${x.n})`, FIELD[x.key] || x.key, x.ids))}`).join(" · "))}</div>`);
    }
    function yearHtml(D) {
      if (!D.years.length) return "";
      const max = Math.max(...D.years.map((y) => y.n));
      return sec("Số gói mời theo năm", h`<div class="invbars">${raw(D.years.map((y) => h`<div class="invbar"><span class="invbl">${y.year}</span><span class="invbt"><i style="width:${String(Math.round((100 * y.n) / max))}%"></i></span><span class="num">${raw(fl(`${y.n} gói`, `năm ${y.year}`, y.ids))}${y.sum ? ` · ${env.fmtVnd(y.sum)}${y.nPriced < y.n ? ` (${y.nPriced} gói có giá)` : ""}` : ""}</span></div>`).join(""))}</div>
        <div class="muted small">Theo năm đăng gói (gói không ghi ngày đăng: năm đóng thầu).</div>`);
    }
    function histHtml(g, D) {
      const total = g.tenders.reduce((a, r) => a + Math.max(1, r.lots.length), 0);
      let f = view.focus;
      const has = (r, l) => !f || f.ids.includes(r.key) || (l && f.ids.includes(l.id));
      const rows = [];
      for (const r of g.tenders) {
        if (!r.lots.length) { if (has(r)) rows.push({ r, l: null }); continue; }
        for (const l of r.lots) if (has(r, l)) rows.push({ r, l });
      }
      if (rows.length === total) f = null; // số gồm mọi gói: không có gì để "Xem hết"
      const status = (r, l) => (r.cancelled ? h`<span class="chip mut">Đã huỷ</span>` : r.open ? h`<span class="chip ok">Đang mở</span>` : !l || !l.nb ? h`<span class="chip mut">Chưa có kết quả</span>` : l.winner ? "" : r.final ? h`<span class="chip bad">Không có nhà thầu trúng</span>` : h`<span class="chip mut">Chưa có kết quả</span>`);
      const setText = (l) => l.sets.slice(0, 3).map((s) => [s.maker || s.label, s.code, s.engine?.make && `động cơ ${[s.engine.make, s.engine.model].filter(Boolean).join(" ")}`, s.alternator?.make && `đầu phát ${s.alternator.make}`, s.controller?.make && `BĐK ${s.controller.make}`, s.origin && `xuất xứ ${s.origin}`].filter(Boolean).join(" · ")).filter(Boolean);
      return h`<section class="sec invsec" id="invHist"><h4>Lịch sử gói (${rows.length}${f ? ` / ${total}` : ""} dòng)</h4>
        ${raw(f ? h`<div class="note small invfocus">Đang xem: <b>${f.label}</b> (${rows.length} dòng) <button class="btn sm" id="invUnfocus">Xem hết</button></div>` : "")}
        <div class="tablewrap"><table class="suptable supcards invhist"><thead><tr><th>Ngày</th><th>Gói thầu / phần</th><th>Giá gói</th><th>Giá trúng</th><th>Nhà thầu</th></tr></thead><tbody>${raw(rows.map(({ r, l }) => h`<tr>
          <td data-l="Ngày">${day(r.close || r.opened || r.pub)}</td>
          <td><div><a href="#" data-invtender="${r.key}"><b>${r.bidName || r.key}</b></a></div>${raw(l?.lotName ? h`<div class="small">${l.lotName}</div>` : "")}
            <div class="muted small"><a href="${env.keyLink(r.key, r.url)}" target="_blank" rel="noopener" title="Mở trên muasamcong">${r.notifyNo} ↗</a>${[l?.kva ? `${l.kva.toLocaleString("vi-VN")} kVA${l.units > 1 ? ` × ${l.units} máy` : ""}` : "", env.BID_FORM[r.form] || r.form].filter(Boolean).map((x) => " · " + x).join("")} ${raw(status(r, l))}</div>
            ${raw(l && setText(l).length ? h`<div class="muted small">Hàng trúng: ${setText(l).join(" | ")}</div>` : "")}
            ${raw(l?.priceWhy ? h`<div class="muted small invwhy">Không tính vào thống kê giá: ${l.priceWhy}.</div>` : l?.wp && !l.perKva && l.kvaWhy ? h`<div class="muted small invwhy">Không tính giá theo kVA: ${l.kvaWhy}.</div>` : "")}</td>
          <td class="num" data-l="Giá gói">${vnd(l ? l.price : r.price)}</td>
          <td class="num" data-l="Giá trúng">${raw(l?.wp ? h`<b>${env.fmtVnd(l.wp)}</b>${raw(l.ratioRaw ? h`<div class="muted small">${pct(l.ratioRaw)} giá gói</div>` : "")}${raw(l.perKva ? h`<div class="muted small">${env.fmtVnd(Math.round(l.perKva))}/kVA</div>` : "")}` : "—")}</td>
          <td data-l="Nhà thầu">${raw(l?.nb ? h`<div class="small">${l.nb} nhà thầu</div>${raw(l.winner ? h`<div class="small">Trúng: ${raw(env.bdLink(l.winner.id, l.winner.name))}</div>` : "")}${raw(l.own ? h`<div><span class="chip ${l.own.won ? "ok" : l.final ? "bad" : "mut"}">Công ty mình ${l.own.won ? "trúng" : l.final ? "không trúng" : "đã dự"}</span></div>` : "")}` : "—")}</td></tr>`).join(""))}</tbody></table></div>`;
    }

    // Tới Lịch sử gói: chừa chỗ phần tên dính trên đầu (.dethead sticky), không thì tiêu đề mục nằm khuất dưới nó.
    const toHist = () => { const el = $("#invHist"); if (!el) return; el.style.scrollMarginTop = `${($("#invBody .dethead")?.offsetHeight || 0) + 4}px`; el.scrollIntoView({ block: "start" }); };

    // ---------- Sự kiện ----------
    document.addEventListener("click", (e) => {
      if (!$("#invBody") || !e.target.closest?.("#invBody")) return;
      const go = e.target.closest("[data-invgo]");
      if (go) { e.preventDefault(); if (!view.id) listScroll = env.mScroll().scrollTop; view = { ...view, id: go.dataset.invgo, focus: null, allBd: false }; render(); env.mScroll().scrollTop = 0; setUrl(); return; }
      if (e.target.id === "invBack") { view = { ...view, id: null, focus: null }; render(); env.mScroll().scrollTop = listScroll; setUrl(); return; }
      if (e.target.id === "invMoreBd") { const sc = env.mScroll().scrollTop; view = { ...view, allBd: true }; render(); env.mScroll().scrollTop = sc; return; }
      if (e.target.id === "invMore") { view = { ...view, limit: view.limit + 200 }; renderList(); return; }
      const fo = e.target.closest("[data-invfocus]");
      if (fo) { e.preventDefault(); const f = focusReg[Number(fo.dataset.invfocus)]; if (f) { view = { ...view, focus: f }; render(); toHist(); } return; }
      if (e.target.id === "invUnfocus") { view = { ...view, focus: null }; render(); toHist(); return; }
      const tk = e.target.closest("[data-invtender]");
      if (tk && !(e.ctrlKey || e.metaKey || e.shiftKey || e.button)) { e.preventDefault(); env.openTender(tk.dataset.invtender, { inv: view.id, scroll: env.mScroll().scrollTop }); }
    });
    if (!document.getElementById("invCss")) {
      const st = document.createElement("style");
      st.id = "invCss";
      st.textContent = `.invn{color:inherit;text-decoration:underline dotted;text-underline-offset:3px;cursor:pointer}.invn:hover{color:var(--violet)}
.invkpis{margin:10px 0}.invkpi{cursor:default}.invkpi:hover{border-color:var(--line)}.kpi.invkpi .kv{font-size:20px}.invkpi .kv .invn{text-decoration-thickness:1px}
.invmain :is(th,td):not(:first-child){white-space:nowrap}.invmain tbody tr:hover{background:var(--panel2)}
.invfacts{margin:6px 0 10px}.invsec{margin-top:12px}.invsec ul.clean{margin:4px 0;padding-left:18px}
.invbars{display:grid;grid-template-columns:max-content minmax(40px,1fr) max-content;gap:4px 10px;align-items:center;margin:6px 0;font-size:13px}.invbar{display:contents}.invline{margin:4px 0;overflow-wrap:anywhere}
.invbt{height:8px;border-radius:4px;background:var(--panel2);overflow:hidden}.invbt i{display:block;height:100%;background:var(--violet)}
.invfocus{margin-bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}tr[data-invgo]{cursor:pointer}
#invBody>.mscroll{padding-right:8px}
#invBody td.num[data-l]::before,#invBody td.num .muted{font-family:var(--f-body)}
@media (max-width:640px){.invkpi{padding:10px 10px;min-width:0}.invkpi:last-child{grid-column:1/-1}.kpi.invkpi .kv{font-size:14px}}`;
      document.head.appendChild(st);
    }
    return {
      open,
      // Back / tải lại trang: dựng lại đúng bước (chi tiết name hoặc danh sách khi null).
      restore(name, scroll) { if ($("#invBody")) { view = { ...view, id: name || null, focus: null }; render(); setUrl(); } else open(name, scroll); },
      current: () => ($("#invBody") ? view.id : null),
      fromUrl() {
        const hs = location.hash, name = hs.startsWith("#cdt/") ? decodeHash(hs.slice(5)) : hs === "#chu-dau-tu" ? null : undefined;
        if (name === undefined) return;
        if ($("#invBody")) { if (view.id !== name) { view = { ...view, id: name, focus: null }; render(); } return; }
        open(name);
      },
      // Dữ liệu đổi (bidhist / danh sách về): vẽ lại khi màn đang mở; danh sách chỉ vẽ lại phần bảng (giữ ô tìm đang gõ).
      refresh() {
        if (!$("#invBody") || !env.ready()) return;
        const sig = env.sig(), same = memo.sig && sig.length === memo.sig.length && sig.every((x, i) => x === memo.sig[i]);
        if (same && ($("#invList") || $("#invName") || view.id)) return;
        if (!view.id && $("#invList")) { renderList(); return; }
        const sc = env.mScroll().scrollTop;
        render();
        env.mScroll().scrollTop = sc;
      },
    };
  }

  root.GenbidInvestor = { build, detail, dupes, tenderOf, anaTextOf, infoOf, addressOf, lotRowsOf, provName, mstOf, reasonKind, decodeHash, otherGoods, tokensOf, screen, MIN_N, SOON_DAYS, REASONS, REQS };
})(typeof window !== "undefined" ? window : globalThis);

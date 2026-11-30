// Đọc bản chuẩn thông số (bảng spec_std, sinh bởi suppliers/spec-standard.mjs; bước 5 của chuẩn hoá datasheet, Khoa chốt
// 24/11/2026). Hàm thuần, không gọi mạng: trang web (window.GenbidSpecStd) và Node (suppliers/spec-std-compare.mjs, test)
// dùng chung, nên số so khớp cũ ↔ mới là đúng số trang hiện.
// Chuyển TỪNG NHÓM số; nhóm đã chuyển ở GROUPS. Đường đọc cũ (catalog.js e.specs) vẫn giữ: trang dùng khi bản chuẩn chưa
// tải được, hoặc khi người dùng tắt (localStorage "genbid:specstd" = "0").
(function (root) {
  "use strict";

  // Trường bản chuẩn của mỗi nhóm đã chuyển, theo phần (engine / alternator / controller), và khoá SPECS của catalog.js mà
  // nhóm thay trên màn "Thông số". `has`: trường mà doc phải có thì mới tải (lọc phía máy chủ, bớt egress).
  const GROUPS = {
    cyl: { part: "engine", fields: ["cylinders", "cyl_layout"], has: "cylinders", catKey: "cyl" },
  };
  const LAYOUT_VI = { inline: "thẳng hàng", V: "chữ V" };
  const isOne = (it) => it && it.origin === "one-source";

  // Số xi lanh của một doc động cơ (fields của bản chuẩn) → null | { values: [{ n, suppliers, oneSource, missing }],
  // layouts: [{ value, vi, suppliers }] }. Giữ thứ tự của bản chuẩn (nhiều nhà cung cấp trước; giá trị một nguồn đứng cuối,
  // suppliers 0). Chỉ nhận giá trị là số nguyên 1–40: bản chuẩn đã bỏ ô không đọc ra số, đây chỉ là chặn dữ liệu hỏng.
  function cylOf(fields) {
    const list = Array.isArray(fields && fields.cylinders) ? fields.cylinders : [];
    // Một số có thể là nhiều mục của bản chuẩn (khác điều kiện / ghi chú thiếu: QSK50-G17 có hai mục 16): gộp theo số, số NCC
    // lấy mục lớn nhất (tập NCC của hai mục có thể chồng nhau, cộng là đếm trùng), ghi chú thiếu gộp lại.
    const values = [];
    for (const it of list) {
      if (!(Number.isInteger(it && it.value) && it.value >= 1 && it.value <= 40)) continue;
      const v = { n: it.value, suppliers: Number(it.suppliers) || 0, oneSource: isOne(it), missing: Array.isArray(it.missing) ? it.missing.slice() : [] };
      const same = values.find((x) => x.n === v.n && x.oneSource === v.oneSource);
      if (!same) { values.push(v); continue; }
      same.suppliers = Math.max(same.suppliers, v.suppliers);
      for (const m of v.missing) if (!same.missing.includes(m)) same.missing.push(m);
    }
    if (!values.length) return null;
    values.sort((a, b) => a.oneSource - b.oneSource || b.suppliers - a.suppliers || a.n - b.n);
    const lay = Array.isArray(fields.cyl_layout) ? fields.cyl_layout : [];
    const layouts = lay.filter((it) => it && LAYOUT_VI[it.value]).map((it) => ({ value: it.value, vi: LAYOUT_VI[it.value], suppliers: Number(it.suppliers) || 0, oneSource: isOne(it) }));
    // Số đứng đầu: mọi số có nhiều nhà cung cấp nhất. Bằng phiếu thì giữ CẢ (bản chuẩn xếp bằng phiếu theo giá trị, không
    // phải theo độ tin: 18V2000G26F có 12 và 18 mỗi số một NCC, chọn một là đoán). Không có số NCC nào (chỉ một nguồn) thì
    // số đầu là số một nguồn.
    // `oneOnly`: mọi giá trị là giá trị một nguồn (không NCC nào ghi): "bằng phiếu" không có nghĩa.
    const best = Math.max(...values.map((v) => v.suppliers));
    const top = values.filter((v) => v.suppliers === best).map((v) => v.n);
    return { values, layouts, top, oneOnly: best === 0 };
  }
  // Chữ ngắn cho ô danh sách: "6" / "12 / 18" (bằng phiếu). KHÔNG nối bố trí vào số (soát điều phối 30/11/2026): bản chuẩn
  // ghi bố trí ở trường riêng `cyl_layout`, không cho biết bố trí đi cùng SỐ nào ("6 ; 12V ; 12" của QSK38-G4 có 6 và 12 bằng
  // phiếu, chữ V chỉ của 12): nối là ghép hai điều nguồn không ghi cùng nhau. Bố trí hiện thành mục riêng (`layoutText`).
  const cylText = (c) => (c ? c.top.join(" / ") : "");
  const layoutText = (c) => (c && c.layouts.length ? c.layouts.map((l) => l.vi).join(" / ") : "");

  const api = { GROUPS, LAYOUT_VI, cylOf, cylText, layoutText };
  root.GenbidSpecStd = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

// Đọc bản chuẩn thông số (bảng spec_std, sinh bởi suppliers/spec-standard.mjs; bước 5 của chuẩn hoá datasheet, Khoa chốt
// 24/11/2026). Hàm thuần, không gọi mạng: trang web (window.GenbidSpecStd) và Node (suppliers/spec-std-compare.mjs, test)
// dùng chung, nên số so khớp cũ ↔ mới là đúng số trang hiện.
// Chuyển TỪNG NHÓM số; nhóm đã chuyển ở GROUPS. Đường đọc cũ (catalog.js e.specs) vẫn giữ: trang dùng khi bản chuẩn chưa
// tải được, hoặc khi người dùng tắt (localStorage "genbid:specstd" = "0").
(function (root) {
  "use strict";

  // Mỗi nhóm đã chuyển: phần (engine / alternator / controller), trường bản chuẩn cần tải, `has` = trường doc phải có thì mới
  // tải (lọc phía máy chủ, bớt egress; mỗi nhóm một lượt tải), `catKey` = khoá SPECS của catalog.js mà nhóm thay trên màn
  // "Thông số".
  const GROUPS = {
    cyl: { part: "engine", fields: ["cylinders", "cyl_layout"], has: "cylinders", catKey: "cyl" },
    compr: { part: "engine", fields: ["compression"], has: "compression", catKey: "compr" },
  };
  const LAYOUT_VI = { inline: "thẳng hàng", V: "chữ V" };
  const isOne = (it) => it && it.origin === "one-source";

  // Các số của một trường bản chuẩn → null | { values: [{ n, suppliers, oneSource, missing }], top: [n] }. `ok(n)` chặn dữ
  // liệu hỏng (bản chuẩn đã bỏ ô không đọc ra số). Một số có thể là nhiều mục của bản chuẩn (khác điều kiện / ghi chú thiếu:
  // QSK50-G17 có hai mục 16 xi lanh): gộp theo số, số NCC lấy mục lớn nhất (tập NCC của hai mục có thể chồng nhau, cộng là
  // đếm trùng), ghi chú thiếu gộp lại. Thứ tự: NCC nhiều trước, bằng nhau thì số nhỏ trước, giá trị một nguồn đứng cuối.
  // `top`: mọi số có nhiều NCC nhất. Bằng phiếu thì giữ CẢ (Khoa 30/11/2026 câu 3 = a: bản chuẩn xếp bằng phiếu theo giá
  // trị, không theo độ tin; 18V2000G26F có 12 và 18 mỗi số một NCC, chọn một là đoán). Chỉ có giá trị một nguồn thì số đó.
  function numsOf(list, ok) {
    const values = [];
    for (const it of Array.isArray(list) ? list : []) {
      if (!(it && typeof it.value === "number" && Number.isFinite(it.value) && ok(it.value))) continue;
      const v = { n: it.value, suppliers: Number(it.suppliers) || 0, oneSource: isOne(it), missing: Array.isArray(it.missing) ? it.missing.slice() : [] };
      const same = values.find((x) => x.n === v.n && x.oneSource === v.oneSource);
      if (!same) { values.push(v); continue; }
      same.suppliers = Math.max(same.suppliers, v.suppliers);
      for (const m of v.missing) if (!same.missing.includes(m)) same.missing.push(m);
    }
    if (!values.length) return null;
    values.sort((a, b) => a.oneSource - b.oneSource || b.suppliers - a.suppliers || a.n - b.n);
    // `oneOnly`: mọi giá trị là giá trị một nguồn (không NCC nào ghi): "bằng phiếu" không có nghĩa.
    const best = Math.max(...values.map((v) => v.suppliers));
    return { values, top: values.filter((v) => v.suppliers === best).map((v) => v.n), oneOnly: best === 0 };
  }

  // Số xi lanh (số nguyên 1–40) + bố trí: { values, top, layouts: [{ value, vi, suppliers, oneSource }] }.
  function cylOf(fields) {
    const c = numsOf(fields && fields.cylinders, (n) => Number.isInteger(n) && n >= 1 && n <= 40);
    if (!c) return null;
    const lay = Array.isArray(fields.cyl_layout) ? fields.cyl_layout : [];
    c.layouts = lay.filter((it) => it && LAYOUT_VI[it.value]).map((it) => ({ value: it.value, vi: LAYOUT_VI[it.value], suppliers: Number(it.suppliers) || 0, oneSource: isOne(it) }));
    return c;
  }
  // Chữ ngắn cho ô danh sách: "6" / "12 / 18" (bằng phiếu). KHÔNG nối bố trí vào số (soát điều phối 30/11/2026): bản chuẩn
  // ghi bố trí ở trường riêng `cyl_layout`, không cho biết bố trí đi cùng SỐ nào ("6 ; 12V ; 12" của QSK38-G4 có 6 và 12 bằng
  // phiếu, chữ V chỉ của 12): nối là ghép hai điều nguồn không ghi cùng nhau. Bố trí hiện thành mục riêng (`layoutText`).
  const cylText = (c) => (c ? c.top.join(" / ") : "");
  const layoutText = (c) => (c && c.layouts && c.layouts.length ? c.layouts.map((l) => l.vi).join(" / ") : "");
  // Tỉ số nén: bản chuẩn ghi số trước ":1" (17.3 = 17,3 : 1). Dải 4–30 chỉ chặn dữ liệu hỏng (diesel ~12–23, máy khí ~9–12).
  const comprOf = (fields) => numsOf(fields && fields.compression, (n) => n >= 4 && n <= 30);
  // "17,3 : 1" theo cách viết số của trang (dấu phẩy thập phân); `num` = hàm định dạng số của trang, mặc định giữ dấu chấm.
  const comprLabel = (n, num = String) => `${num(n)} : 1`;
  const comprText = (c, num) => (c ? c.top.map((n) => comprLabel(n, num)).join(" / ") : "");

  // Một nhóm của một doc → null | { values (mỗi giá trị kèm `label` để hiện), top, text, layouts? }.
  function groupOf(name, fields, num = String) {
    if (name === "cyl") { const c = cylOf(fields); return c && { ...c, values: c.values.map((v) => ({ ...v, label: String(v.n) })), text: cylText(c) }; }
    if (name === "compr") { const c = comprOf(fields); return c && { ...c, values: c.values.map((v) => ({ ...v, label: comprLabel(v.n, num) })), text: comprText(c, num) }; }
    return null;
  }

  const api = { GROUPS, LAYOUT_VI, numsOf, cylOf, cylText, layoutText, comprOf, comprText, groupOf };
  root.GenbidSpecStd = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

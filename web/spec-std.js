// Đọc bản chuẩn thông số (bảng spec_std, sinh bởi suppliers/spec-standard.mjs; bước 5 của chuẩn hoá datasheet, Khoa chốt
// 24/11/2026). Hàm thuần, không gọi mạng: trang web (window.GenbidSpecStd) và Node (suppliers/spec-std-compare.mjs, test)
// dùng chung, nên số so khớp cũ ↔ mới là đúng số trang hiện.
// Chuyển TỪNG NHÓM số; nhóm đã chuyển ở GROUPS. Đường cũ (catalog.js e.specs) vẫn giữ: trang dùng khi bản chuẩn chưa
// tải được, hoặc khi người dùng tắt (localStorage "genbid:specstd" = "0").
// Luật "chỉ khác độ làm tròn" (roundCompat / roundGroups / exactOf) ở ĐÂY là bản DUY NHẤT: suppliers/config-bot.mjs (luật số
// đông dung tích, tỉ số nén sameCompr) import tệp này, nên Gợi ý cấu hình và màn Thông số gộp số giống nhau.
(function (root) {
  "use strict";

  // Mỗi nhóm đã chuyển: phần (engine / alternator / controller), trường bản chuẩn cần tải, `has` = trường doc phải có thì mới
  // tải (lọc phía máy chủ, bớt egress; mỗi nhóm một lượt tải), `catKey` = khoá SPECS của catalog.js mà nhóm thay trên màn
  // "Thông số", `ids` = cần danh sách id NCC của từng giá trị (api/specstd.js `sup=1`; tham số `ids=` bị API trả 400; chỉ nhóm gộp giá trị cần, bớt egress).
  // Bốn nhóm của màn "Thông số" bộ điều khiển (Khoa 02/12/2026 ba nhóm đầu; 03/12/2026 duyệt nhóm "Bảo vệ, hiển thị", bdk-bao-ve-de-xuat):
  // [tên nhóm, [[trường bản chuẩn, nhãn, kiểu, (thêm)]]]; kiểu "b" = bool (nguồn ghi true thì hiện "Có"), "t" = chữ ngắn nguồn ghi
  // (nguyên văn), "n" = số + đơn vị (thêm = đơn vị), "m" = số tổ máy + điều kiện nguyên văn, "io" = số ngõ vào / ra, "p" = danh sách bảo
  // vệ / cảnh báo theo TÊN CHUẨN (PROT_CANON; thêm = [bool, tên chuẩn] gộp vào dòng). Trường spec-fields.json chưa làm: cellular_sms,
  // governor_avr_control; LED không làm trường (Khoa 03/12/2026).
  const CTL_SECTIONS = [
    ["Giao tiếp", [["usb", "USB", "b"], ["rs232", "RS232", "b"], ["rs485", "RS485", "b"], ["ethernet", "Ethernet", "b"], ["can", "CAN", "b"], ["modbus_rtu", "Modbus RTU", "b"],
      ["modbus_tcp", "Modbus TCP", "b"], ["snmp", "SNMP", "b"], ["remote_monitoring", "Giám sát từ xa", "b"]]],
    ["Điện / cơ", [["dc_supply", "Nguồn DC", "t"], ["front_ip", "Cấp bảo vệ mặt trước", "t"], ["operating_temp", "Nhiệt độ làm việc", "t"], ["dimensions", "Kích thước", "t"],
      ["measure_voltage", "Dải đo điện áp", "t"], ["measure_frequency", "Dải đo tần số", "t"], ["measure_current", "Dải đo dòng điện", "t"], ["accuracy", "Độ chính xác đo", "t"]]],
    ["Chức năng", [["auto_start_stop", "Tự khởi động / dừng theo lưới", "b"], ["mains_failure", "Phát hiện mất lưới (AMF)", "b"], ["remote_start", "Khởi động từ xa", "b"],
      ["scheduler", "Hẹn giờ chạy", "b"], ["ecu_support", "Hỗ trợ động cơ điện tử (ECU, J1939)", "b"], ["synchronising", "Hoà đồng bộ", "b"], ["load_sharing", "Chia tải", "b"],
      ["load_demand", "Chạy theo nhu cầu tải", "b"], ["dead_bus", "Đóng thanh cái chết", "b"], ["data_logging", "Ghi dữ liệu", "b"], ["plc", "PLC lập trình", "b"]]],
    ["Bảo vệ, hiển thị", [["protections", "Bảo vệ", "p", [["prot_overcurrent", "overcurrent"], ["prot_earth_fault", "earth_fault"], ["prot_reverse_power", "reverse_power"],
      ["prot_mains_decoupling", "mains_decoupling"], ["emergency_stop", "emergency_stop"]]], ["alarms", "Cảnh báo", "p", []], ["display", "Màn hình", "t"], ["languages", "Ngôn ngữ", "t"],
      ["event_log", "Nhật ký sự kiện", "n", "sự kiện"], ["io", "Ngõ vào / ra", "io"], ["max_sets", "Hoà tối đa", "m"], ["ul", "Chứng nhận UL", "b"]]],
  ];
  const CTL_FIELDS = CTL_SECTIONS.flatMap(([, items]) => items.flatMap(([k, , kind, extra]) => [k, ...(kind === "p" ? extra.map(([b]) => b) : [])]));

  // Tên chuẩn bảo vệ / cảnh báo (bdk-bao-ve-de-xuat mục 2–3, Khoa duyệt 03/12/2026): [id, tên Việt, nhóm con, mã ANSI (regex trên MỘT mã
  // nguồn ghi trong "(ANSI …)" / "(IEEE C37.2 …)"), chữ (regex trên tên ĐÃ CHUẨN HOÁ, CHỈ cho mục nguồn không ghi mã; xem protCore)].
  // Thứ tự = thứ tự hiện trong nhóm con. Phía thanh cái / lưới (tên có "Busbar" / "Mains" / "Bus") đọc riêng qua PROT_SIDE (protCanonAll).
  // mains_decoupling chỉ đến từ bool. emergency_stop (bool + tên "Emergency Stop") KHÔNG ở nhóm con nào: ctlOf tách thành dòng riêng
  // "Dừng khẩn" ngay dưới dòng Bảo vệ (Khoa 07/12/2026). Tên không khớp mục nào: hiện NGUYÊN VĂN ở nhóm "khac" (không tự gom, không bỏ).
  // Bảng đồng nghĩa (sua-1319, Khoa 07/12/2026 "chỉ khi chắc cùng nghĩa"): thêm tên = thêm vào regex chữ + ca trong spec-std-ctl.test.mjs.
  const PROT_SUBS = [["dong-co", "Động cơ"], ["may-phat", "Máy phát"], ["hoa-luoi", "Hoà lưới"], ["luoi", "Thanh cái / lưới"], ["nguon-phu", "Nguồn phụ"], ["khac", "Tên khác (nguyên văn nguồn)"]];
  const PROT_CANON = [
    ["overspeed", "Quá tốc độ", "dong-co", /^12$/, /^over ?speed$/],
    ["underspeed", "Thấp tốc độ", "dong-co", /^14$/, /^under ?speed$/],
    ["fail_to_start", "Khởi động không thành", "dong-co", null, /^(start fail|fail(ed)? to start)$/],
    ["fail_to_stop", "Dừng không thành", "dong-co", null, /^(stop fail|fail(ed)? to stop)$/],
    // B4 câu 1 (Khoa duyệt 08/12/2026): 6 ý động cơ / máy phát của việc C Q8. id + regex GIỮ y như ENGINE_SRC cũ của suppliers/ctl-req.mjs (nay đọc lại từ đây,
    // một bảng): lá chấm HSMT không đổi. Không gom "Low Level", "Low Pressure", tên có số thứ tự (cảm biến lập trình), tiền tố Aux / Mains / Bus / DC. Mã DSE
    // "(IEEE C37.2 26 / 71)" chỉ khi chính dòng nêu tên (PROT_NAMECODE).
    ["low_oil_pressure", "Áp suất dầu thấp", "dong-co", null, /^(low oil pressure|oil pressure low|low op)$/],
    ["high_coolant_temp", "Nhiệt độ nước làm mát / động cơ cao", "dong-co", null, /^(high temp(erature)?|engine temp(erature)? high|high engine temp(erature)?|high coolant temp(erature)?|coolant temp(erature)? high)$/],
    ["low_fuel_level", "Mức nhiên liệu thấp", "dong-co", null, /^(low fuel level|fuel level low)$/],
    ["low_coolant_level", "Mức nước làm mát thấp", "dong-co", null, /^(low coolant level|coolant level low|low water level|water level low)$/],
    ["charge_fail", "Lỗi sạc ắc quy", "dong-co", null, /^(charge alt(ernator)? fail(ure)?|fail(ed)? to charge)$/],
    ["low_temperature", "Nhiệt độ thấp", "dong-co", null, /^(low temp(erature)?|engine temp low)$/],
    // B4 câu 2 a–d (Khoa duyệt 08/12/2026): regex = ĐÚNG tập tên SmartGen trong nghiem-thu/b4-ten-khac.tsv (sau protCore: bỏ hậu tố Warn / Shutdown / Alarm,
    // tiền tố Gen / Mains). "Hở mạch cảm biến" chỉ là tên hiện trên màn: chấm HSMT "sự cố cảm biến" KHÔNG dùng id này (ctl-req.mjs).
    ["speed_signal_loss", "Mất tín hiệu tốc độ", "dong-co", null, /^loss of speed signal$/],
    ["sensor_open", "Hở mạch cảm biến (nhiệt độ / áp dầu / mức nhiên liệu)", "dong-co", null, /^(temp sensor open|temp sensor open circuit|temperature sensor open circuit|oil pressure sensor open|oil pressure sensor open circuit|oil pressure open circuit|fuel level sensor open|oil pressure sensor wrong)$/],
    ["ecu_fault", "Lỗi ECU / mất liên lạc ECU", "dong-co", null, /^(ecu|ecu fail|ecu com fail|ecu comm fail|ecu comm failure)$/],
    ["maintenance_due", "Đến hạn bảo dưỡng", "dong-co", null, /^maintenance (due|time|time due|time [123] due)$/],
    ["emergency_stop", "Dừng khẩn", "dong-co", null, /^emergency stop$/],
    ["undervoltage", "Thấp áp", "may-phat", /^27P?$/, /^under ?voltage$/],
    ["overvoltage", "Quá áp", "may-phat", /^59P?$/, /^over ?voltage$/],
    ["underfrequency", "Thấp tần", "may-phat", /^81[UL]$/, /^under ?freq(uency)?$/],
    ["overfrequency", "Quá tần", "may-phat", /^81[OH]$/, /^over ?freq(uency)?$/],
    ["overcurrent", "Quá dòng", "may-phat", /^(50|51)(TD|P|V|C)?$/, /^over ?current( fault)?$/],
    ["directional_oc", "Quá dòng có hướng", "may-phat", /^67$/, null],
    ["earth_fault", "Chạm đất", "may-phat", /^(50G|50N|51N|64)$/, /^earth fault$/],
    ["reverse_power", "Công suất ngược", "may-phat", /^32R$/, /^reverse power$/],
    ["overload", "Quá tải", "may-phat", /^(32|32P|32F)$/, /^(overload|excess power|over power)$/],
    ["undercurrent", "Thấp dòng", "may-phat", /^37$/, null],
    ["current_unbalance", "Lệch dòng / dòng thứ tự nghịch", "may-phat", /^46$/, /^(unbalanced current|negative sequence current)$/],
    // "imbalance" (B4, 07/12/2026): SmartGen [1011] "| 56 | Gen Volt Imbalance" + "When … the voltage unbalanced value has exceeded the pre-set limit".
    ["voltage_unbalance", "Lệch áp / áp thứ tự nghịch", "may-phat", /^47$/, /^volt(age)? (unbalance|imbalance)$/],
    ["phase_sequence", "Sai thứ tự pha", "may-phat", null, /^(phase seq(uence)?( wrong| error)?|reverse phase( sequence)?)$/],
    ["loss_of_phase", "Mất pha", "may-phat", null, /^loss of phase$/],
    ["loss_excitation", "Mất kích từ / nhận công suất phản kháng", "may-phat", /^(40|32RV)$/, /^loss (of )?excitation( fault)?$/],
    ["over_excitation", "Quá kích từ / phát công suất phản kháng", "may-phat", /^32FV$/, null],
    ["thermal", "Nhiệt độ (giám sát nhiệt)", "may-phat", /^49T?$/, null],
    ["breaker_fail", "Hỏng máy cắt", "may-phat", /^50BF$/, null],
    // KHÔNG gom vào breaker_fail (ANSI 50BF = máy cắt không cắt được dòng sự cố): đây là lệnh đóng / mở / chuyển nguồn không thành (SmartGen 1005: tiếp điểm phụ sau lệnh đóng không đổi trạng thái).
    ["breaker_op_fail", "Máy cắt / chuyển nguồn đóng / mở không thành", "may-phat", null, /^(breaker|switch fail|switch failure|breaker switch fail|transfer fail|c o|close failure|open failure|ground relay close failure|[12]#ats fail)$/],
    ["rocof", "Tốc độ biến thiên tần số (ROCOF)", "hoa-luoi", /^81R$/, null],
    ["vector_shift", "Nhảy pha (vector shift)", "hoa-luoi", /^78$/, null],
    ["mains_decoupling", "Bảo vệ mất lưới khi hoà (ROCOF / vector shift)", "hoa-luoi", null, null],
    ["bus_undervoltage", "Thấp áp thanh cái / lưới", "luoi", null, null],
    ["bus_overvoltage", "Quá áp thanh cái / lưới", "luoi", null, null],
    ["bus_underfrequency", "Thấp tần thanh cái / lưới", "luoi", null, null],
    ["bus_overfrequency", "Quá tần thanh cái / lưới", "luoi", null, null],
    ["mains_phase_order", "Sai thứ tự pha thanh cái / lưới", "luoi", null, null],
    ["aux_undervoltage", "Thấp áp nguồn phụ / ắc quy", "nguon-phu", /^27(X|DC)$/, /^(low battery voltage|battery (under volt(age)?|low voltage))$/],
    ["aux_overvoltage", "Quá áp nguồn phụ / ắc quy", "nguon-phu", /^59(X|DC)$/, /^battery (over volt(age)?|high voltage)$/],
  ];
  // Phía thanh cái / lưới: [id, mã, chữ (sau khi bỏ tiền tố Mains / Bus / Busbar)]. ROCOF / vector shift phía lưới giữ tên Hoà lưới.
  const PROT_SIDE = [
    ["bus_undervoltage", /^27P?$/, /^under ?voltage$/], ["bus_overvoltage", /^59P?$/, /^over ?voltage$/],
    ["bus_underfrequency", /^81[UL]$/, /^under ?freq(uency)?$/], ["bus_overfrequency", /^81[OH]$/, /^over ?freq(uency)?$/],
    ["mains_phase_order", /^47$/, /^phase (order fail|seq(uence)?( wrong| error)?)$/], ["rocof", /^81R$/, /^rocof$/], ["vector_shift", /^78$/, /^vector shift$/],
  ];
  const PROT_ANYSIDE = ["breaker_op_fail"];
  // Mã thiết bị chỉ ghi nhận khi chính dòng nêu tên chuẩn (Deep Sea "High Coolant Temperature (IEEE C37.2 26)", "Low Fuel Level (IEEE C37.2 71)"); mã đứng một mình không gom.
  const PROT_NAMECODE = { high_coolant_temp: ["26"], low_fuel_level: ["71"] };
  // Bool không thêm dòng khi danh sách đã có một trong các tên chuẩn này (không lặp). Bool khác: cùng tên chuẩn.
  const PROT_COVER = { mains_decoupling: ["rocof", "vector_shift"] };
  // Chuẩn hoá tên nguồn trước khi so chữ: chữ thường, "." / "-" / ":" thành khoảng trắng; bỏ hậu tố mức tác động (Shutdown / Warn /
  // Warning / "Wan" (gõ sai của Warn, cùng model có "Under Voltage Warn") / Alarm: cùng một bảo vệ, khác mức); phía: "Mains Protection" /
  // "Mains" / "Busbar" / "Bus" → lưới; "Gen" / "Genset" / "Generator" / "AC" → máy phát (bỏ tiền tố); "DC" → nguồn phụ.
  function protCore(text) {
    let t = String(text).toLowerCase().replace(/[.\-:/]/g, " ").replace(/\s+/g, " ").trim().replace(/ (shutdown|warn|warning|wan|alarm)$/, "");
    let side = null;
    const p = t.match(/^(mains protection|mains|busbar mains|busbar|bus|genset|generator|gen|ac|dc) (.+)$/);
    if (p) { side = /^(mains|bus)/.test(p[1]) ? "luoi" : p[1] === "dc" ? "dc" : "gen"; t = p[2]; }
    return { t, side };
  }
  // Mã nguồn → danh sách mã đơn: "50/50TD" → 50, 50TD; "81O/U", "81 O/U" → 81O, 81U; "12 & 14" → 12, 14.
  function protCodes(code) {
    const out = [];
    for (const raw of String(code).split(/\s*(?:\/|&|,)\s*/)) {
      const c = raw.replace(/\s+/g, "").toUpperCase();
      if (!c) continue;
      const prev = out.length ? out[out.length - 1].match(/^\d+/) : null;
      out.push(/^[A-Z]+$/.test(c) && prev ? prev[0] + c : c);
    }
    return out;
  }
  // Tên nguồn → [{ id, codes }] (một tên nguồn có thể là HAI bảo vệ: "Over/under frequency (ANSI 81 O/U)" → Quá tần + Thấp tần);
  // rỗng = không khớp bảng (hiện nguyên văn). "Tên (ANSI mã)" là cách bản chuẩn ghi mã; Deep Sea ghi "(IEEE C37.2 mã)" (cùng số thiết bị).
  function protCanonAll(name) {
    const m = String(name).match(/^(.*)\s\((?:ANSI|IEEE (?:C)?37\.2) ([^)]+)\)$/), text = (m ? m[1] : String(name)).trim();
    const { t, side } = protCore(text);
    const out = [], put = (id, c) => { let e = out.find((x) => x.id === id); if (!e) out.push((e = { id, codes: [] })); if (c && !e.codes.includes(c)) e.codes.push(c); };
    if (!m) {
      if (side === "luoi") {
        for (const [id, , tx] of PROT_SIDE) if (tx.test(t)) { put(id); break; }
        // Tên phía lưới của máy cắt / chuyển nguồn ("Mains C/O Alarm", "Mains Switch Fail Warn"): cùng một tên chuẩn, không tách theo phía.
        if (!out.length) { const h = PROT_CANON.find(([id, , , , tx]) => PROT_ANYSIDE.includes(id) && tx.test(t)); if (h) put(h[0]); }
        return out;
      }
      if (side === "dc") { if (/^under ?voltage$/.test(t)) put("aux_undervoltage"); else if (/^over ?voltage$/.test(t)) put("aux_overvoltage"); return out; }
      for (const [id, , , , tx] of PROT_CANON) if (tx && tx.test(t)) { put(id); break; }
      // "Overspeed Device" / "Underspeed Device" (Deep Sea) ghi mã nên không tới đây; "Over and under …" không đoán.
      return out;
    }
    const lr = /busbar|mains/i.test(text) || side === "luoi";
    for (const c of protCodes(m[2])) {
      if (lr) { const s = PROT_SIDE.find(([, re]) => re.test(c)); if (s) put(s[0], c); continue; }
      if (side === "dc" && /^(27|59)$/.test(c)) { put(c === "27" ? "aux_undervoltage" : "aux_overvoltage", c); continue; }
      // ANSI 47 là áp thứ tự nghịch; tên ghi "phase sequence" / "phase rotation" là sai thứ tự pha. 32 "Directional Power" không biết chiều: nguyên văn.
      if (c === "47" && /phase (sequence|rotation)/i.test(text)) { put("phase_sequence", c); continue; }
      if (c === "32" && /directional/i.test(text)) continue;
      const nc = PROT_CANON.find(([id, , , , tx]) => tx && PROT_NAMECODE[id] && PROT_NAMECODE[id].includes(c) && tx.test(t));
      if (nc) { put(nc[0], c); continue; }
      const hit = PROT_CANON.find(([, , , re]) => re && re.test(c));
      if (hit) put(hit[0], c);
    }
    // Có mã mà một mã không đọc được: KHÔNG gán một phần (hiện nguyên văn cả tên), trừ khi mọi mã đọc được.
    return out.reduce((n, e) => n + e.codes.length, 0) === protCodes(m[2]).length ? out : [];
  }
  // Tên nguồn → { id (đầu tiên, null = nguyên văn), codes, all }.
  function protCanonOf(name) {
    const all = protCanonAll(name);
    return { id: all.length ? all[0].id : null, codes: all.length ? all[0].codes : [], all };
  }
  const IO_KINDS = [["digital_in", "Vào số"], ["digital_out", "Ra số"], ["analogue_in", "Vào tương tự"], ["analogue_out", "Ra tương tự"]];

  const GROUPS = {
    cyl: { part: "engine", fields: ["cylinders", "cyl_layout"], has: "cylinders", catKey: "cyl" },
    compr: { part: "engine", fields: ["compression"], has: "compression", catKey: "compr", ids: true },
    disp: { part: "engine", fields: ["displacement"], has: "displacement", catKey: "disp", ids: true },
    speed: { part: "engine", fields: ["speed"], has: "speed", catKey: "speed", ids: true },
    // Công suất động cơ (man-thong-so-cong-suat, Khoa 01/12/2026): kWm + HP, mỗi số một giá trị kèm điều kiện (`powerOf`). `has`
    // = power_kwm; `more` (dong-co-chuan-hoa-43, 14/12/2026): thêm MỘT lượt tải `power_hp` của doc có `power_hp` để model chỉ có HP
    // (41 model) cũng ra bản chuẩn — trang gộp trường theo model nên doc có cả hai chỉ thêm phần `power_hp`.
    power: { part: "engine", fields: ["power_kwm", "power_hp"], has: "power_kwm", more: [{ fields: ["power_hp"], has: "power_hp" }], catKey: "engPower", ids: true },
    // Định mức đầu phát theo điện áp (man-thong-so-dau-phat, Khoa duyệt 02/12/2026): nhóm ĐẦU TIÊN của phần đầu phát. `catKey` là khoá
    // ẢO (catalog.js không có khoá này): `vi` đặt tên, `add: true` = nhóm THÊM vào đầu danh sách, không thay nhóm cũ nào (số cũ của
    // đầu phát: hiệu suất, cách điện, IP… giữ nguyên, mất 0 theo cấu tạo). Không `ids`: mỗi dòng định mức là một giá trị riêng,
    // số NCC của dòng là `suppliers` (bớt egress).
    ratings: { part: "alternator", fields: ["ratings"], has: "ratings", catKey: "altRatings", vi: "Định mức theo điện áp", add: true },
    // Thông số bộ điều khiển (man-thong-so-bdk, Khoa chốt 02/12/2026 "1-3 như đề xuất"): bộ điều khiển KHÔNG có số cũ (e.specs rỗng,
    // màn không hiện thông số nào) nên đây là nhóm THÊM (`add: true`, khoá ảo `ctlSpecs`), một lượt tải mọi trường của `CTL_SECTIONS`.
    // KHÔNG `has`: một trường `has` không đại diện được cho 41 trường (model chỉ có một vài trường vẫn phải được tải); doc không có
    // trường nào (177 / 256 model) trả `fields: {}` nhỏ. Không `ids`. Nhóm thứ tư "Bảo vệ, hiển thị" (03/12/2026) thêm 13 trường: 28 → 41.
    ctl: { part: "controller", fields: CTL_FIELDS, catKey: "ctlSpecs", vi: "Thông số bộ điều khiển", add: true },
  };
  // Trường Khoa duyệt 12/12/2026 (them-truong-chuan): mỗi trường một nhóm, một lượt tải (`has`), thay nhóm cùng khoá của đường cũ
  // (catalog.js SPECS); model không có số trong bản chuẩn giữ đường cũ. Hiện số + đơn vị NGUỒN GHI, điều kiện nguồn ghi, số NCC; không
  // quy đổi (`figOf`). Không dùng ở Gợi ý cấu hình.
  const FIG_GROUPS = [["exhTemp", "engine", "exhaust_temp"], ["exhFlow", "engine", "exhaust_flow"], ["backPress", "engine", "exhaust_back_pressure"],
    ["intakeAir", "engine", "intake_air_flow"], ["coolAir", "engine", "cooling_air_flow"], ["starterKw", "engine", "starter_power"],
    ["chargeA", "engine", "charging_current"], ["vAdjust", "alternator", "voltage_adjust_range"]];
  // `ids` cho mọi nhóm động cơ (man-dong-co-chinh-hang, Khoa 14/12/2026): tách số của hãng khỏi số NCC cần id NCC từng mục.
  for (const [catKey, part, fid] of FIG_GROUPS) GROUPS[catKey] = { part, fields: [fid], has: fid, catKey, fig: fid, ...(part === "engine" ? { ids: true } : {}) };
  GROUPS.cyl.ids = true;
  const LAYOUT_VI = { inline: "thẳng hàng", V: "chữ V" };
  const hasOwn = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
  const isOne = (it) => it && it.origin === "one-source";

  // ---------- Chỉ khác độ làm tròn (Khoa 19/11/2026 cho dung tích, 20/11/2026 cho tỉ số nén) ----------
  // Số chữ số thập phân như số được viết (JS in số ngắn nhất: 18.20 đã là 18.2).
  const decsOf = (x) => { const s = String(x), i = s.indexOf("."); return i < 0 || /e/i.test(s) ? 0 : s.length - i - 1; };
  // Tương thích: làm tròn số nhiều chữ số thập phân hơn về số chữ số của số kia ra đúng số kia, VÀ lệch ≤ 1 % (4.3 ↔ 4, 5.9 ↔ 6
  // không gộp). Không nhận cắt cụt (37.88 ↛ 37.8). KHÔNG bắc cầu: gộp nhóm dùng roundGroups.
  const roundCompat = (x, y) => {
    if (x === y) return true;
    const [p, c] = decsOf(x) >= decsOf(y) ? [x, y] : [y, x], d = decsOf(c);
    if (decsOf(p) === d) return false;
    const k = 10 ** d;
    return Math.abs(Math.round(p * k + 1e-9) / k - c) < 1e-9 && Math.abs(p - c) <= Math.abs(c) * 0.01;
  };
  // Nhóm tương thích làm tròn (bắc cầu bằng union-find: 10.3 / 10.338 / 10.34): → { vals (tăng dần), root, find (đại diện =
  // số nhỏ nhất của nhóm) }.
  function roundGroups(xs) {
    const vals = [...new Set(xs.filter((x) => typeof x === "number" && Number.isFinite(x)))].sort((a, b) => a - b);
    const root = new Map(vals.map((v) => [v, v])), find = (v) => (root.get(v) === v ? v : find(root.get(v)));
    for (let i = 0; i < vals.length; i++) for (let j = i + 1; j < vals.length; j++) if (roundCompat(vals[i], vals[j])) { const a = find(vals[i]), b = find(vals[j]); if (a !== b) root.set(Math.max(a, b), Math.min(a, b)); }
    return { vals, root, find };
  }
  // Số đại diện của một nhóm (config-bot dispExact): số CHÍNH XÁC NHẤT (nhiều chữ số thập phân nhất); cùng độ chính xác thì số
  // nhiều phiếu hơn (`count(n)`); bằng phiếu thì số nhỏ hơn (`kind` "min") / lớn hơn ("max").
  function exactOf(group, count, kind = "min") {
    const d = Math.max(...group.map(decsOf)), p = group.filter((x) => decsOf(x) === d);
    return p.sort((a, b) => (count(b) || 0) - (count(a) || 0) || (kind === "max" ? b - a : a - b))[0];
  }

  // ---------- Luật LOẠI của Gợi ý cấu hình (bản DUY NHẤT; K1, Khoa 01/12/2026 "làm như đề xuất") ----------
  // config-bot.mjs `candidates` gọi các hàm dưới đây cho CẢ đường cũ (lá phiếu từ modelFacts + dòng) lẫn đường bản chuẩn (lá
  // phiếu dựng từ `ids` của doc bằng stdVotes, cờ GENBID_STD_ENGINE), nên hai đường chỉ khác DỮ LIỆU, không khác luật. Màn
  // Thông số KHÔNG dùng các hàm này (nó hiện giá trị nhiều NCC nhất, bằng phiếu giữ cả).
  // `tally` = GenbidCatalog.tally (một NCC một phiếu; NCC ghi hai số lấy số trùng giá trị thắng, không có thì không phiếu), truyền
  // vào vì tệp này không nạp catalog.js.
  // Số không so được (ô có số mà lớp chuẩn hoá không so được: thiếu đơn vị, cc…): BLOCK. NCC chỉ có BLOCK là phiếu chống.
  const BLOCK = Symbol("chưa so được");
  // Số đông (Khoa 16/11/2026): giá trị thắng khi ≥ 3 phiếu và gấp ≥ 3 lần mỗi giá trị khác (+ phiếu BLOCK). figs:
  // [người bỏ phiếu, số | BLOCK | null]. → { win, votes, blocked } | null.
  function majorityOf(figs, tally) {
    const by = new Map(), blocked = new Set();
    for (const [s, x] of figs) {
      if (x === BLOCK) { blocked.add(s ?? ""); continue; }
      if (x == null || !Number.isFinite(x)) continue;
      by.set(s ?? "", [...(by.get(s ?? "") || []), x]);
    }
    const t = tally(by);
    if (t.win == null) return null;
    const extra = [...blocked].filter((s) => !by.has(s)).length, won = t.votes.get(t.win).length;
    const next = Math.max(0, ...[...t.votes].filter(([v]) => v !== t.win).map(([, ss]) => ss.length)) + extra;
    if (won < 3 * next) return null;
    return { win: t.win, votes: Object.fromEntries([...t.votes].map(([v, ss]) => [v, ss.length])), blocked: extra };
  }
  // majorityOf trên nhóm tương thích làm tròn (dung tích, Khoa 19/11/2026): + `group` (mọi số của nhóm thắng), `raw` (số người
  // bỏ phiếu cho từng số của nhóm).
  function majorityRound(figs, tally) {
    const { vals, root, find } = roundGroups(figs.map(([, x]) => x));
    const mj = majorityOf(figs.map(([s, x]) => [s, typeof x === "number" && root.has(x) ? find(x) : x]), tally);
    if (!mj) return null;
    const group = vals.filter((v) => find(v) === mj.win), raw = {};
    for (const v of group) raw[v] = new Set(figs.filter(([, x]) => x === v).map(([s]) => s)).size;
    return { ...mj, group, raw };
  }
  // Số so ngưỡng của nhóm thắng (dispExact): số chính xác nhất (exactOf); không có nhóm thì chính số thắng.
  const majExact = (mj, kind) => (mj.group ? exactOf(mj.group, (x) => mj.raw[x], kind) : mj.win);
  // Luật hình học (Khoa 24/11/2026): `all` = [fact, số | BLOCK | null] của một khoá (cyl / disp); `geo` = { bad, good, of(f,
  // own) → "bad" | "good" | null }. Khi các số mâu thuẫn (xi lanh: hai số; dung tích: hai nhóm làm tròn) và có số của dòng tự
  // khớp: bỏ số của dòng tự mâu thuẫn mà không dòng tự khớp nào ghi cùng số (cùng nhóm làm tròn).
  function geoKeep(all, key, geo, ownOf = () => null) {
    if (!geo || !geo.bad || !geo.good) return all;
    const nums = all.map(([, x]) => x).filter((x) => typeof x === "number" && Number.isFinite(x));
    const rg = key === "disp" ? roundGroups(nums) : null;
    const split = rg ? new Set(rg.vals.map(rg.find)).size > 1 : new Set(nums).size > 1;
    if (!split) return all;
    const tag = all.map(([f]) => geo.of(f, ownOf(f))), grp = (x) => (typeof x !== "number" ? null : rg ? rg.find(x) : x);
    const goodVals = new Set(all.filter(([, x], i) => tag[i] === "good" && typeof x === "number").map(([, x]) => grp(x)));
    if (!goodVals.size) return all;
    return all.filter(([, x], i) => tag[i] !== "bad" || goodVals.has(grp(x)));
  }
  // Lá phiếu số đông của một khoá: hình học → người bỏ phiếu (dung tích: NCC chép chung bảng mẫu = một phiếu, `voter`) →
  // majorityRound (dung tích) / majorityOf. opts: { geo, ownOf, sid(f) → id NCC, voter(id) → người bỏ phiếu, tally }.
  function voteOf(all0, key, { geo = null, ownOf, sid = (f) => f.supplierId, voter = (s) => s, tally }) {
    const all = geoKeep(all0, key, geo, ownOf);
    const figs = all.map(([f, x]) => { const s = sid(f); return [key === "disp" ? voter(s) : s, x]; });
    return key === "disp" ? majorityRound(figs, tally) : majorityOf(figs, tally);
  }
  // Dưới tối thiểu (xi lanh, dung tích): có giá trị thắng → theo nó (dung tích: số chính xác nhất); không có → chỉ khi MỌI số
  // dưới ngưỡng và không số nào BLOCK (nguồn mâu thuẫn quanh ngưỡng / bằng phiếu → giữ dòng). → { x, mj?, fs? } | null.
  function lowOf(all, min, mj) {
    if (mj) { const x = majExact(mj, "min"); return x < min ? { x, mj } : null; }
    const fs = all.filter(([, x]) => x != null && x !== BLOCK), v = fs.map(([, x]) => x);
    return min && v.length && !all.some(([, x]) => x === BLOCK) && v.every((x) => x < min) ? { x: v[0], fs } : null;
  }
  // Quá trần dung tích (× 1,005): như lowOf, chiều ngược.
  function overOf(all, max, mj) {
    if (mj) { const x = majExact(mj, "max"); return x > max * 1.005 ? { x, mj } : null; }
    const xs = all.map(([, x]) => x), v = xs.filter((x) => x != null && x !== BLOCK);
    return v.length && !xs.includes(BLOCK) && v.every((x) => x > max * 1.005) ? { x: v[0] } : null;
  }
  // Số xi lanh HSMT ghi trơ (cylExact): mọi số đang xét (ô của dòng / giá trị thắng / mọi nguồn) khác số HSMT.
  const exactOff = (cs, exact) => cs.length > 0 && cs.every((x) => x !== exact);
  // Tỉ số nén HSMT ghi trơ (Khoa 21/11/2026): loại chỉ khi MỌI số nguồn ghi là MỘT số đến độ làm tròn (roundCompat) và số đó khác
  // số HSMT; có số không đọc được (null) hoặc các số mâu thuẫn → giữ dòng.
  // `split` (sheetKeep): số của tờ hãng đúng mã trái số của chính NCC của dòng → bỏ phép "các số mâu thuẫn thì giữ": loại khi
  // không số nào (tờ, chính NCC) khớp số HSMT.
  function comprOffOf(xs, exact, split = false) {
    if (!xs.length || xs.some((v) => v == null)) return false;
    const vals = [...new Set(xs)];
    if (!split && vals.some((a) => vals.some((b) => !roundCompat(a, b)))) return false;
    return !vals.some((v) => roundCompat(v, exact));
  }
  // Tờ hãng đúng mã thắng số NCC khác ở bước chọn ứng viên (tỉ số nén, dung tích; Khoa 14/12/2026 cho Perkins, luật chung "đúng
  // một tờ hãng đúng mã thì theo tờ hãng, trừ khi nguồn khác là NCC của chính dòng" như makerSheetChecks; soát #1696: 1104D-44TG2
  // tờ 18,2 ↔ hai NCC 19,3 từng mở oan dòng ở gói 16 / 17 / 17,3:1). `all` = [fact, số | BLOCK | null]; `isSheet([f, x])` = phiếu
  // của tờ hãng đúng mã; `own(f)` = phiếu của NCC của chính dòng. Áp khi có phiếu tờ và MỌI số tờ là một số đến độ làm tròn
  // (roundCompat): bỏ mọi phiếu của NCC KHÁC không khớp số tờ đến độ làm tròn (kể cả null / BLOCK); phiếu khớp tờ đến độ làm tròn
  // (4,41 ↔ 4,4) và phiếu của chính NCC giữ, so như cũ. → { all, split, dropped } (`split`: chính NCC ghi số khác tờ → người gọi
  // chấm "tờ HOẶC số của chính dòng khớp HSMT": tỉ số nén bỏ phép "mâu thuẫn → giữ" (comprOffOf `split`); dung tích số đông vẫn
  // quyết trước, không có số đông thì lowOf / overOf "mọi số còn lại") | null khi không áp (không tờ; nhiều tờ khác số: giữ cách cũ).
  function sheetKeep(all, isSheet, own) {
    const sv = all.filter((v) => isSheet(v)).map(([, x]) => x);
    if (!sv.length || sv.some((x) => typeof x !== "number" || !Number.isFinite(x))) return null;
    if (sv.some((a) => sv.some((b) => !roundCompat(a, b)))) return null;
    const same = (x) => typeof x === "number" && sv.some((v) => roundCompat(x, v));
    const kept = all.filter(([f, x]) => same(x) || own(f));
    return { all: kept, split: kept.some(([, x]) => typeof x === "number" && !same(x)), dropped: all.length - kept.length };
  }
  // Tỉ số nén theo MỌI dạng yêu cầu (Khoa 13/12/2026: "nếu không thỏa yêu cầu tỉ số nén phải đánh là không đạt"), bước chấm của
  // Gợi ý cấu hình. `req` = { kind: "exact", x } | { kind: "min", lo, strict } | { kind: "max", hi, strict } | { kind: "band", lo, hi }
  // (comprReqOf của suppliers/config-bot.mjs). Số nguồn bằng ngưỡng đến độ làm tròn (roundCompat) là ĐÚNG ngưỡng: đạt với ≥ / ≤ /
  // khoảng, chưa rõ với > / < (số làm tròn có thể che phần lẻ). true = thoả, false = không thoả, null = không so được.
  const comprSame = (a, b) => a === b || roundCompat(a, b);
  // Số nguồn ít chữ số thập phân hơn ngưỡng mà ngưỡng nằm trong khoảng làm tròn của số đó (doc-nen-xuat-xu, soát #1627 câu 3,
  // 13/12/2026): "17" là một số trong [16,5; 17,5), có thể là 17,4 nên ≥ 17,3 / > 16,3 với "16" / ≤ 18,5 với "19" là CHƯA RÕ, không
  // phải không đạt. `side` "lo": ngưỡng dưới (≥ / >, đầu dưới khoảng) thoả được khi t < x + h; "hi": ngưỡng trên khi x − h ≤ t (< : x − h < t).
  // Chỉ đổi phán "không thoả"; phần coi là đạt (comprSame, luật làm tròn 20/11) giữ nguyên. Số trơ (exact) giữ luật 20/11 (17 ↔ 17,3 khác).
  // `d` = số chữ số lẻ NGUỒN VIẾT ("17.0:1" là 1, "17:1" là 0; số JS 17.0 đã là 17 nên người gọi có chữ gốc thì truyền vào); không
  // truyền thì tính từ số (bản chuẩn gộp "17" và "17.0" làm một mục: nghiêng về chưa rõ).
  const comprMaybe = (x, t, side, strict, d = decsOf(x)) => {
    if (d >= decsOf(t)) return false;
    const h = 0.5 / 10 ** d, e = 1e-9;
    return side === "lo" ? x < t && t < x + h - e : x > t && (strict ? x - h < t - e : x - h <= t + e);
  };
  function comprFit(x, req, d) {
    if (x == null || !req) return null;
    if (req.kind === "exact") return comprSame(x, req.x);
    if (req.kind === "min") return comprSame(x, req.lo) ? (req.strict ? null : true) : x > req.lo ? true : comprMaybe(x, req.lo, "lo", false, d ?? undefined) ? null : false;
    if (req.kind === "max") return comprSame(x, req.hi) ? (req.strict ? null : true) : x < req.hi ? true : comprMaybe(x, req.hi, "hi", req.strict, d ?? undefined) ? null : false;
    if (req.kind === "band") return comprSame(x, req.lo) || comprSame(x, req.hi) || (x > req.lo && x < req.hi) ? true : comprMaybe(x, req.lo, "lo", false, d ?? undefined) || comprMaybe(x, req.hi, "hi", false, d ?? undefined) ? null : false;
    return null;
  }
  // Mọi số nguồn của động cơ (`xs`, null = nguồn ghi mà không đọc được số): "not_met" khi MỌI số ngoài yêu cầu, "met" khi mọi số
  // thoả, "unclear" khi có số thoả và số không (hoặc số không so được), "none" khi không nguồn nào ghi. `ds`: số chữ số lẻ nguồn
  // viết của từng số (comprFit `d`), không có thì tính từ số.
  function comprVerdictOf(xs, req, ds = null) {
    if (!xs.length) return "none";
    const fit = xs.map((x, i) => comprFit(x, req, ds ? ds[i] : undefined));
    return fit.every((f) => f === false) ? "not_met" : fit.every((f) => f === true) ? "met" : "unclear";
  }
  // Lá phiếu từ doc bản chuẩn (đường bản chuẩn của Gợi ý): `items` = mục của một trường (cylinders / displacement /
  // compression, đã bỏ giá trị một nguồn), `read(it)` → số | null (cùng bộ lọc của cylOf / dispOf / comprOf), `keep(id)` = NCC
  // được bỏ phiếu ở lượt này (nhóm xuất xứ). Mỗi id của mục là một fact { supplierId, geo }; cờ hình học `geoBad` / `geoOk` và
  // nhóm chép bảng `copy` do spec-standard.mjs ghi (K2) từ CHÍNH geoRows / dispVoters của config-bot.
  // → { all: [[fact, số | null]], geo: null | { bad, good, of }, voter }.
  function stdVotes(items, read, keep = () => true) {
    const all = [], root = new Map();
    let flagged = false;
    for (const it of Array.isArray(items) ? items : []) {
      if (!it || !Array.isArray(it.ids)) continue;
      const x = read(it), bad = new Set(it.geoBad || []), ok = new Set(it.geoOk || []);
      if (bad.size || ok.size) flagged = true;
      for (const g of Array.isArray(it.copy) ? it.copy : []) { const r = [...g].sort()[0]; for (const id of g) root.set(id, r); }
      for (const id of it.ids) if (keep(id)) all.push([{ supplierId: id, geo: bad.has(id) ? "bad" : ok.has(id) ? "good" : null }, x]);
    }
    return { all, geo: flagged ? { bad: 1, good: 1, of: (f) => f.geo } : null, voter: (s) => root.get(s) ?? s };
  }
  // Bộ đọc số của từng trường cho stdVotes (cùng bộ lọc với màn Thông số).
  const READ_CYL = (it) => (typeof it.value === "number" && Number.isInteger(it.value) && it.value >= 1 && it.value <= 40 ? it.value : null);
  const READ_DISP = (it) => (typeof it.value === "number" && Number.isFinite(it.value) && it.value > 0 && it.value <= 400 && isLitreItem(it) ? it.value : null);
  const READ_COMPR = (it) => (typeof it.value === "number" && Number.isFinite(it.value) && it.value >= 4 && it.value <= 30 ? it.value : null);
  const isLitreItem = (it) => !!it && it.unit === "L" && !(it.missing || []).length;

  // Số NCC của một mục: số id (`ids`, Q2 bước 5) nếu có, không thì `suppliers` (bản chuẩn cũ). Không có cả hai thì 0 và
  // `unknown` (KHÔNG coi là giá trị một nguồn internet: chỉ `origin` quyết điều đó).
  const supOf = (it) => {
    const ids = Array.isArray(it.ids) ? it.ids.filter((x) => typeof x === "string") : null;
    if (ids) return { suppliers: new Set(ids).size, ids: [...new Set(ids)].sort(), unknown: false };
    const n = Number(it.suppliers);
    return Number.isFinite(n) && it.suppliers != null ? { suppliers: n, ids: null, unknown: false } : { suppliers: 0, ids: null, unknown: !isOne(it) };
  };
  // Gộp số NCC của nhiều mục: HỢP id khi mọi mục có id (một NCC ghi hai cách chỉ đếm một lần); thiếu id ở một mục thì lấy số
  // lớn nhất (cộng là đếm trùng, hợp thì không biết được).
  function joinSup(list) {
    if (list.every((x) => x.ids)) { const ids = [...new Set(list.flatMap((x) => x.ids))].sort(); return { suppliers: ids.length, ids }; }
    return { suppliers: Math.max(0, ...list.map((x) => x.suppliers)), ids: null };
  }
  const order = (a, b) => a.oneSource - b.oneSource || b.suppliers - a.suppliers || a.n - b.n;
  function topOf(values) {
    values.sort(order);
    // `oneOnly`: mọi giá trị là giá trị một nguồn (origin "one-source"): "bằng phiếu" không có nghĩa.
    const sup = values.filter((v) => !v.oneSource), best = Math.max(0, ...sup.map((v) => v.suppliers));
    const pool = sup.length ? sup : values;
    return { values, top: pool.filter((v) => (sup.length ? v.suppliers === best : true)).map((v) => v.n), oneOnly: !sup.length };
  }

  // Các số của một trường bản chuẩn → null | { values: [{ n, suppliers, ids, oneSource, missing, unknown }], top: [n], oneOnly }.
  // `ok(n)` chặn dữ liệu hỏng (bản chuẩn đã bỏ ô không đọc ra số). Một số có thể là nhiều mục của bản chuẩn (khác điều kiện /
  // ghi chú thiếu: QSK50-G17 có hai mục 16 xi lanh): gộp theo số, số NCC = hợp id (joinSup), ghi chú thiếu gộp lại. Thứ tự:
  // NCC nhiều trước, bằng nhau thì số nhỏ trước, giá trị một nguồn đứng cuối. `top`: mọi số có nhiều NCC nhất. Bằng phiếu thì
  // giữ CẢ (Khoa 30/11/2026 câu 3 = a: 18V2000G26F có 12 và 18 mỗi số một NCC, chọn một là đoán). Chỉ có giá trị một nguồn
  // thì số đó.
  function numsOf(list, ok) {
    const parts = [];
    for (const it of Array.isArray(list) ? list : []) {
      if (!(it && typeof it.value === "number" && Number.isFinite(it.value) && ok(it.value))) continue;
      parts.push({ n: it.value, oneSource: isOne(it), missing: Array.isArray(it.missing) ? it.missing.slice() : [], ...supOf(it) });
    }
    if (!parts.length) return null;
    const values = [];
    for (const p of parts) {
      const same = values.find((x) => x.n === p.n && x.oneSource === p.oneSource);
      if (!same) { values.push({ ...p, _p: [p] }); continue; }
      same._p.push(p);
      Object.assign(same, joinSup(same._p));
      same.unknown = same._p.every((x) => x.unknown);
      for (const m of p.missing) if (!same.missing.includes(m)) same.missing.push(m);
    }
    for (const v of values) delete v._p;
    return topOf(values);
  }
  // Gộp các số chỉ khác độ làm tròn (roundGroups, đúng luật Gợi ý cấu hình) thành MỘT giá trị: n = số đại diện (exactOf, số
  // NCC của từng số), `members` = các số nguồn ghi [{ n, suppliers }], số NCC = hợp id. Giá trị một nguồn không gộp với số
  // NCC (spec-standard cũng không gộp chúng). Nhóm một số thì như cũ (không có `members`).
  function roundJoin(c) {
    if (!c) return c;
    const sup = c.values.filter((v) => !v.oneSource), { find } = roundGroups(sup.map((v) => v.n)), groups = new Map();
    for (const v of sup) { const k = find(v.n); groups.set(k, [...(groups.get(k) || []), v]); }
    const values = [];
    for (const list of groups.values()) {
      if (list.length === 1) { values.push(list[0]); continue; }
      const by = new Map(list.map((v) => [v.n, v.suppliers]));
      const missing = [...new Set(list.flatMap((v) => v.missing))];
      values.push({ n: exactOf(list.map((v) => v.n), (n) => by.get(n)), oneSource: false, missing, unknown: list.every((v) => v.unknown), ...joinSup(list),
        members: list.map((v) => ({ n: v.n, suppliers: v.suppliers })).sort((a, b) => a.n - b.n) });
    }
    return topOf([...values, ...c.values.filter((v) => v.oneSource)]);
  }

  // Số xi lanh (số nguyên 1–40) + bố trí: { values, top, layouts: [{ value, vi, suppliers, oneSource }] }.
  function cylOf(fields) {
    const c = numsOf(fields && fields.cylinders, (n) => Number.isInteger(n) && n >= 1 && n <= 40);
    if (!c) return null;
    const lay = Array.isArray(fields.cyl_layout) ? fields.cyl_layout : [];
    // Chỉ khoá của chính LAYOUT_VI ("constructor" / "toString" của bản ghi hỏng không thành bố trí).
    c.layouts = lay.filter((it) => it && hasOwn(LAYOUT_VI, it.value)).map((it) => ({ value: it.value, vi: LAYOUT_VI[it.value], suppliers: supOf(it).suppliers, oneSource: isOne(it) }));
    return c;
  }
  // Chữ ngắn cho ô danh sách: "6" / "12 / 18" (bằng phiếu). KHÔNG nối bố trí vào số (soát điều phối 30/11/2026): bản chuẩn
  // ghi bố trí ở trường riêng `cyl_layout`, không cho biết bố trí đi cùng SỐ nào ("6 ; 12V ; 12" của QSK38-G4 có 6 và 12 bằng
  // phiếu, chữ V chỉ của 12): nối là ghép hai điều nguồn không ghi cùng nhau. Bố trí hiện thành mục riêng (`layoutText`).
  const cylText = (c) => (c ? c.top.join(" / ") : "");
  const layoutText = (c) => (c && c.layouts && c.layouts.length ? c.layouts.map((l) => l.vi).join(" / ") : "");
  // Tỉ số nén: bản chuẩn ghi số trước ":1" (17.3 = 17,3 : 1). Dải 4–30 chỉ chặn dữ liệu hỏng (diesel ~12–23, máy khí ~9–12).
  // Số chỉ khác độ làm tròn gộp làm một (Khoa 30/11/2026 "gộp như em đề xuất"); `{ round: false }` = chưa gộp (để đo).
  const comprOf = (fields, { round = true } = {}) => {
    const c = numsOf(fields && fields.compression, (n) => n >= 4 && n <= 30);
    return round ? roundJoin(c) : c;
  };
  // "17,3 : 1" theo cách viết số của trang (dấu phẩy thập phân); `num` = hàm định dạng số của trang, mặc định giữ dấu chấm.
  const comprLabel = (n, num = String) => `${num(n)} : 1`;
  const comprText = (c, num) => (c ? c.top.map((n) => comprLabel(n, num)).join(" / ") : "");

  // Dung tích: CHỈ số bản chuẩn đã chuẩn hoá về lít (đơn vị "L", không ghi chú thiếu). Số còn "cc" (đoán theo độ lớn), in³,
  // thiếu đơn vị, khoảng / hai số không là số chuẩn: bỏ; model không còn số nào thì trang giữ đường cũ. Dải ≤ 400 L chỉ chặn
  // dữ liệu hỏng (máy lớn nhất trong cn/ là 257 L; động cơ xăng nhỏ < 0,1 L). Số chỉ khác độ làm tròn gộp làm một
  // (12,78 / 12,8; 45,8 / 45,84 / 45,842), cùng luật với tỉ số nén; `{ round: false }` = chưa gộp (để đo).
  const isLitre = (it) => !!it && it.unit === "L" && !(it.missing || []).length;
  const dispOf = (fields, { round = true } = {}) => {
    const list = fields && Array.isArray(fields.displacement) ? fields.displacement.filter(isLitre) : [];
    const c = numsOf(list, (n) => n > 0 && n <= 400);
    return round ? roundJoin(c) : c;
  };
  const dispLabel = (n, num = String) => `${num(n)} L`;
  const dispText = (c, num) => (c ? c.top.map((n) => dispLabel(n, num)).join(" / ") : "");

  // Tốc độ quay (rpm): số 300–6000 của bản chuẩn, mục thiếu đơn vị vẫn tính (trường này chỉ có đơn vị rpm). Ô ghi hai tốc độ /
  // khoảng ("3000,3600", "3000-3600" là chữ, không phải số) không hiện ở đây: model chỉ có chữ như vậy giữ đường cũ.
  // Mục không phải số đơn (dong-co-chuan-hoa-43, Khoa 14/12/2026: "một ô không đọc được thì chỉ ô đó hiện nguyên văn, các số khác
  // vẫn vào bản chuẩn"; thay luật 01/12/2026 "có một mục như vậy thì cả model giữ đường cũ"): ô hai tốc độ (mảng "3000 3600",
  // "1500/1800rpm") là MỘT giá trị "1500 / 1800 rpm", ô khoảng (chuỗi "3000-3600") là "3000–3600 rpm", đúng các số nguồn ghi, không
  // vào `top` (không phải một tốc độ). Mục khác không đọc được thì hiện chữ nguồn (`raw`) nguyên văn; không có `raw` thì null (model
  // giữ đường cũ, như trước). Không mất số nào: mọi tốc độ nguồn ghi vẫn hiện (`nums` của giá trị nhiều số).
  const okSpeed = (n) => typeof n === "number" && Number.isFinite(n) && n >= 300 && n <= 6000;
  // Mục bản chuẩn không đọc được → giá trị hiện chữ nguồn nguyên văn; không có chữ nguồn → null.
  const rawValue = (it) => (it && typeof it.raw === "string" && it.raw.trim()
    ? { n: null, nums: [], raw: true, label: `${it.raw.trim()} (nguồn ghi như vậy, chưa đọc được số)`, oneSource: isOne(it), missing: Array.isArray(it.missing) ? it.missing.slice() : [], ...supOf(it) } : null);
  const speedMulti = (it) => {
    const v = it && it.value, m = typeof v === "string" && v.match(/^(\d+)-(\d+)$/);
    const nums = Array.isArray(v) && v.length >= 2 && v.every(okSpeed) ? v.slice() : m && okSpeed(+m[1]) && okSpeed(+m[2]) && +m[1] < +m[2] ? [+m[1], +m[2]] : null;
    return nums && { n: nums[0], nums, multi: true, label: m ? `${nums[0]}–${nums[1]} rpm` : `${nums.join(" / ")} rpm`, oneSource: isOne(it), missing: Array.isArray(it.missing) ? it.missing.slice() : [], ...supOf(it) };
  };
  function speedOf(fields) {
    const list = Array.isArray(fields && fields.speed) ? fields.speed : [];
    const odd = list.filter((it) => it && typeof it.value !== "number" && it.value != null), more = [];
    for (const it of odd) { const x = speedMulti(it) || rawValue(it); if (!x) return null; more.push(x); }
    const c = numsOf(list, okSpeed);
    if (!more.length) return c;
    const by = new Map();
    for (const x of more) { const k = `${x.oneSource ? 1 : 0}|${x.label}`; by.set(k, [...(by.get(k) || []), x]); }
    const extra = [...by.values()].map((xs) => ({ ...xs[0], ...joinSup(xs), unknown: xs.every((x) => x.unknown), missing: [...new Set(xs.flatMap((x) => x.missing))] }))
      .sort((a, b) => a.oneSource - b.oneSource || !!a.raw - !!b.raw || b.suppliers - a.suppliers || (a.n ?? 0) - (b.n ?? 0) || a.label.localeCompare(b.label));
    const base = c || { values: [], top: [], oneOnly: false };
    const values = [...base.values.filter((v) => !v.oneSource), ...extra.filter((v) => !v.oneSource), ...base.values.filter((v) => v.oneSource), ...extra.filter((v) => v.oneSource)];
    return { ...base, values, oneOnly: values.every((v) => v.oneSource) };
  }
  const speedLabel = (n) => `${n} rpm`;
  // Chữ tóm tắt: các số `top`; model chỉ có giá trị nhiều số / nguyên văn (top rỗng) thì mọi giá trị.
  const speedText = (c) => (c ? (c.top.length ? c.top.map(speedLabel) : c.values.map((v) => v.label || speedLabel(v.n))).join(" / ") : "");

  // Nhóm của FIG_GROUPS: mỗi mục bản chuẩn MỘT dòng (bản chuẩn đã gộp mục cùng số + đơn vị + điều kiện): "≤ 680 °C (dự phòng)",
  // "95–105 %", "6,8 kPa". Số là số nguồn ghi (`value` số, chuỗi khoảng "a-b", hoặc mảng hai số nguồn ghi chung một ô); dấu ≤ / ≥ / ±
  // ở `cond.op` / `cond.pm`. Thiếu đơn vị / điều kiện thì ghi rõ "nguồn không ghi …". Mục hỏng (giá trị không là số / khoảng / mảng
  // số) → null = model giữ đường cũ. Không quy đổi, không chọn "số đầu" (`top` rỗng: mọi số hiện ngang nhau).
  const FIG_RATING = { prime: "liên tục (prime)", standby: "dự phòng (standby)" };
  const FIG_MISS = { unit: "nguồn không ghi đơn vị", rating: "nguồn không ghi mức công suất", hz: "nguồn không ghi tần số", enclosure: "nguồn không ghi máy trần hay máy có vỏ giảm thanh", ambiguous: "một ô ghi nhiều số, chưa rõ số nào của điều kiện nào", unitDoubt: "chưa đọc được: đơn vị nghi sai ở nguồn" };
  function figOf(list, num = String) {
    if (!Array.isArray(list) || !list.length) return null;
    const values = [];
    for (const it of list) {
      if (!it || typeof it !== "object") return null;
      const v = it.value, rng = typeof v === "string" && v.match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/);
      const fig = typeof v === "number" && Number.isFinite(v) ? num(v) : rng ? `${num(+rng[1])}–${num(+rng[2])}` : Array.isArray(v) && v.length && v.every((x) => typeof x === "number") ? v.map(num).join(" / ") : null;
      if (fig == null) return null;
      const c = it.cond || {}, op = c.op ? `${c.op} ` : "", pm = c.pm ? "±" : "";
      const conds = [FIG_RATING[c.rating], c.hz ? `${c.hz} Hz` : null].filter(Boolean);
      const notes = (it.missing || []).map((m) => FIG_MISS[m] || m);
      const label = `${op}${pm}${fig}${it.unit ? ` ${it.unit}` : ""}${conds.length ? ` (${conds.join(", ")})` : ""}${notes.length ? ` — ${notes.join("; ")}` : ""}`;
      values.push({ n: fig, label, suppliers: it.suppliers, ...(it.origin === "one-source" ? { oneSource: true } : {}), ...(it.suppliers == null && it.origin !== "one-source" ? { unknown: true } : {}) });
    }
    return { values, top: [], text: values.map((x) => x.label).join(" / ") };
  }

  // Công suất động cơ (Khoa 01/12/2026), đã nối vào GROUPS sau #1307 (bản chuẩn ghi HP của ô "kW/Hp" và từng cặp kW / tốc độ).
  // Bản chuẩn ghi bảng { rating, rpm, kwm | hp | figure } (`power_kwm`, `power_hp`). Mỗi SỐ
  // là một giá trị (cột + số), kèm các điều kiện nguồn ghi (loại prime / standby, tốc độ) và số NCC từng điều kiện; KHÔNG so
  // prime với standby (chỉ khác loại, không là "số đầu") nên không có `top`. HP chỉ hiện số nguồn ghi, không quy đổi sang kWm.
  // Số không ghi đơn vị (cột `figure`) hiện kèm lời nói rõ, không coi là kWm. Hai số một ô ("4,9kW prp ; 5,4kW standby" có
  // `cond.ratings` → mỗi số một loại; "185,8 / 204,2" không rõ loại → một giá trị hai số). Ô khoảng (chữ "65-72") và ô quá hai số
  // không hiện: model không còn số nào giữ đường cũ.
  const RATING_VI = { prime: "liên tục (prime)", standby: "dự phòng (standby)" };
  const POWER_COLS = ["kwm", "hp", "figure"];
  const powerOk = (n) => typeof n === "number" && Number.isFinite(n) && n > 0 && n <= 20000;
  const vnum = (n) => String(n).replace(".", ",");
  function powerEntries(fields) {
    const out = [];
    for (const key of ["power_kwm", "power_hp"]) for (const it of Array.isArray(fields && fields[key]) ? fields[key] : []) {
      const v = it && it.value;
      if (!v || typeof v !== "object" || Array.isArray(v)) continue;
      const col = POWER_COLS.find((c) => hasOwn(v, c));
      if (!col) continue;
      const x = v[col], rpm = typeof v.rpm === "number" && Number.isFinite(v.rpm) && v.rpm > 0 ? v.rpm : null, rating = (r) => (typeof r === "string" && hasOwn(RATING_VI, r) ? r : null);
      // Tần số / gross-net (so-hang-con-thieu): chỉ mục tờ hãng ghi (cond.hz, cond.output); mục khác không có hai khoá này.
      const c = it.cond && typeof it.cond === "object" ? it.cond : {}, hz = c.hz === 50 || c.hz === 60 ? c.hz : null, basis = c.output === "gross" || c.output === "net" ? c.output : null;
      const base = { col, rpm, hz, basis, unit: typeof it.unit === "string" ? it.unit : null, oneSource: isOne(it), mkPart: it.mkPart === true, ...supOf(it) };
      if (powerOk(x)) out.push({ ...base, nums: [x], rating: rating(v.rating) });
      // Ô khoảng ("618-680"): hai đầu { min, max } (ban-chuan-khoang), hiện đúng như nguồn; chuỗi cũ "618-680" không đọc ở đây (skipped).
      else if (x && typeof x === "object" && !Array.isArray(x) && powerOk(x.min) && powerOk(x.max) && x.min < x.max) out.push({ ...base, nums: [x.min, x.max], range: true, rating: rating(v.rating) });
      else if (Array.isArray(x) && x.length === 2 && x.every(powerOk)) {
        const rs = it.cond && Array.isArray(it.cond.ratings) && it.cond.ratings.length === 2 ? it.cond.ratings.map(rating) : null;
        if (rs && rs[0] && rs[1] && rs[0] !== rs[1]) x.forEach((n, i) => out.push({ ...base, nums: [n], rating: rs[i] }));
        else out.push({ ...base, nums: x, rating: rating(v.rating) });
      }
    }
    return out;
  }
  // Mục bản chuẩn KHÔNG ra số nào trên màn và không phải bản trùng của số đã hiện: ô khoảng ("618-680", lưu chuỗi), ô quá hai số
  // chưa tách ("13 . 5/3000 15/3600", "36/49/1500"), mục hỏng. Bản trùng (bỏ khi hiện, #1307): mục `options` cả ô "11/1500
  // 13/1800" ([11, 1500, 13, 1800]) mà từng cặp đã có mục kWm riêng kèm tốc độ. (Mục kW mang `cond.hp` KHÔNG là bản trùng:
  // `powerEntries` không đọc `cond.hp`, HP chỉ hiện từ mục `power_hp`, nên mỗi số hiện một lần.)
  function powerSkipped(fields, entries = powerEntries(fields)) {
    const out = [];
    for (const key of ["power_kwm", "power_hp"]) for (const it of Array.isArray(fields && fields[key]) ? fields[key] : []) {
      if (powerEntries({ [key]: [it] }).length) continue;
      const x = it && it.value && typeof it.value === "object" ? it.value.kwm : null;
      const pairs = key === "power_kwm" && Array.isArray(x) && x.length >= 4 && x.length % 2 === 0 ? x.map((_, i) => (i % 2 ? null : [x[i], x[i + 1]])).filter(Boolean) : null;
      if (pairs && pairs.every(([a, r]) => entries.some((e) => e.col === "kwm" && e.nums.length === 1 && e.nums[0] === a && e.rpm === r))) continue;
      out.push({ key, it });
    }
    return out;
  }
  // Mã lực như nguồn ghi: "PS", "bhp" (so-hang-con-thieu, soát #1710: Perkins 403D-15G "Gross bhp"), còn lại "HP".
  const hpUnitOf = (u) => (u === "PS" ? "PS" : /^bhp$/i.test(String(u || "")) ? "bhp" : "HP");
  const powerCond = (e) => [e.rating ? RATING_VI[e.rating] : "", e.rpm ? `${e.rpm} rpm` : "", e.hz ? `${e.hz} Hz` : "", e.basis ? `công suất ${e.basis}` : ""].filter(Boolean).join(", ");
  // Hợp điều kiện của nhiều mục cùng một số (so-hang-tiep E): mỗi loại (mức, tốc độ, tần số, gross / net) theo thứ tự của powerCond, mỗi
  // chữ một lần; mục không ghi loại đó không thêm gì. Cùng chữ powerCond cho từng phần.
  // Sửa #1742 (soát soat-so-hang-tiep C1, điều phối duyệt 15/12/2026): CHỈ hợp khi mỗi loại có TỐI ĐA MỘT giá trị. Một loại có từ hai
  // giá trị ("dự phòng, 1500 rpm" ↔ "liên tục, 1800 rpm" của TAD840GEB) thì hợp in tích "liên tục, dự phòng, 1500 rpm, 1800 rpm" làm
  // mất cặp mức ↔ tốc độ → null: giữ từng điều kiện riêng như trước E.
  const condUnion = (list) => {
    const parts = [];
    for (const [k, f] of [["rating", (v) => RATING_VI[v]], ["rpm", (v) => `${v} rpm`], ["hz", (v) => `${v} Hz`], ["basis", (v) => `công suất ${v}`]]) {
      const vs = [...new Set(list.map((e) => e[k]).filter((x) => x != null && x !== ""))];
      if (vs.length > 1) return null;
      if (vs.length) parts.push(f(vs[0]));
    }
    return parts.join(", ");
  };
  const powerLabel = (e) => {
    const n = e.range ? e.nums.map(vnum).join("-") : e.nums.map(vnum).join(" / ");
    // Đơn vị như nguồn ghi (man-dong-co-2 C1, Khoa 14/12/2026): mục bản chuẩn unit "kWm" (nguồn ghi chữ kWm) → "kWm", "kW" → "kW";
    // HP / PS như nguồn. Không quy đổi.
    return e.col === "hp" ? `${n} ${hpUnitOf(e.unit)}` : e.col === "kwm" ? `${n} ${e.unit === "kWm" ? "kWm" : "kW"}${e.nums.length > 1 && !e.range ? " (nguồn ghi hai số, chưa rõ loại)" : ""}` : `${n} (nguồn không ghi đơn vị)`;
  };
  // → null | { values: [{ n, nums, col, label, suppliers, ids, oneSource, conds: [{ label, suppliers }] }], top: [], oneOnly: false, text }.
  // Mục không hiện được (`powerSkipped`; dong-co-chuan-hoa-43, Khoa 14/12/2026, thay luật 01/12/2026 "cả model giữ đường cũ"): CHỈ
  // mục đó hiện chữ nguồn nguyên văn (`rawValue`), các số khác vẫn hiện; mục không có chữ nguồn thì null (cả model giữ đường cũ, như
  // trước). Model chỉ có HP (`power_hp`, không `power_kwm`: winco "Horsepower", tờ ghi HP) cũng hiện, đúng HP nguồn ghi; nhóm tải cả
  // doc có `power_hp` (`more` của GROUPS.power).
  // `part` (một PHẦN đã tách bằng makerSplit, man-dong-co-chinh-hang): giữ chữ ký; luật trên đã nhận phần chỉ có HP nên không cần nữa.
  function powerOf(fields, opts = {}) {
    const has = (k) => Array.isArray(fields && fields[k]) && fields[k].length;
    if (!has("power_kwm") && !has("power_hp")) return null;
    const entries = powerEntries(fields), raws = [];
    for (const { it } of powerSkipped(fields, entries)) { const x = rawValue(it); if (!x) return null; raws.push(x); }
    const by = new Map();
    for (const e of entries) {
      // Đơn vị trong khoá: cùng số mà một nguồn ghi kW, nguồn khác ghi kWm là HAI giá trị, mỗi giá trị đúng số NCC của nó.
      const k = `${e.col}|${e.col === "kwm" ? (e.unit === "kWm" ? "kWm" : "kW") : e.col === "hp" ? hpUnitOf(e.unit) : ""}|${e.oneSource ? 1 : 0}|${e.range ? "khoang|" : ""}${e.nums.join(",")}`;
      by.set(k, [...(by.get(k) || []), e]);
    }
    if (!by.size && !raws.length) return null;
    const order = (a, b) => a.oneSource - b.oneSource || POWER_COLS.indexOf(a.col) - POWER_COLS.indexOf(b.col) || a.n - b.n || a.nums.length - b.nums.length;
    const values = [...by.values()].map((list) => {
      const conds = new Map();
      for (const e of list) { const k = powerCond(e); conds.set(k, [...(conds.get(k) || []), e]); }
      // so-hang-tiep E (điều phối 15/12/2026): cùng một số của HÃNG (phần hãng của makerSplit, `mkPart`) do hai nguồn của hãng ghi với
      // điều kiện khác nhau ("liên tục (prime), 1800 rpm, 60 Hz, công suất net" và "liên tục (prime), 1800 rpm, công suất net") → MỘT
      // điều kiện, mỗi chữ một lần (mức, tốc độ, tần số, gross / net theo thứ tự đó). Một loại có từ hai giá trị khác nhau thì KHÔNG gộp
      // (condUnion null, sửa #1742): từng điều kiện riêng như cũ. Phần NCC giữ từng điều kiện kèm số NCC như cũ.
      const merged = conds.size > 1 && list.every((e) => e.mkPart) ? condUnion(list) : null;
      return { n: list[0].nums[0], nums: list[0].nums, range: !!list[0].range, col: list[0].col, oneSource: list[0].oneSource, unknown: list.every((e) => e.unknown), label: powerLabel(list[0]), ...joinSup(list),
        conds: merged != null ? [{ label: merged, ...joinSup(list) }] : [...conds].map(([label, es]) => ({ label, ...joinSup(es) })).sort((a, b) => a.label.localeCompare(b.label)) };
    }).sort(order);
    // Mục nguyên văn: cùng chữ thì gộp (hợp NCC), đứng sau các số đọc được (giá trị một nguồn vẫn đứng cuối).
    const rawBy = new Map();
    for (const x of raws) { const k = `${x.oneSource ? 1 : 0}|${x.label}`; rawBy.set(k, [...(rawBy.get(k) || []), x]); }
    const rawVals = [...rawBy.values()].map((xs) => ({ ...xs[0], col: "raw", conds: [], ...joinSup(xs), unknown: xs.every((x) => x.unknown) })).sort((a, b) => a.oneSource - b.oneSource || a.label.localeCompare(b.label));
    const all = [...values.filter((v) => !v.oneSource), ...rawVals.filter((v) => !v.oneSource), ...values.filter((v) => v.oneSource), ...rawVals.filter((v) => v.oneSource)];
    return { values: all, top: [], oneOnly: false, text: all.map((v) => v.label).join(" / ") };
  }
  const powerText = (c) => (c ? c.text : "");

  // Định mức đầu phát (man-thong-so-dau-phat): bản chuẩn `ratings` = mỗi mục MỘT dòng định mức { voltage, connection, phases, hz,
  // duty, insulation_rise, ambient_c?, kva, kw, efficiency_pct } theo tờ hãng (ratings.mjs), điều kiện nguồn không ghi là `null`.
  // Hiện từng dòng đúng như bản chuẩn: KHÔNG nội suy, KHÔNG quy đổi kW ↔ kVA, KHÔNG gộp điện áp, KHÔNG mặc định chế độ /
  // nhiệt độ / hệ số công suất cho điều kiện null (màn nói "nguồn không ghi"). `insulation_rise` giữ chữ nguồn ("125/40°C",
  // "H:150K Stand-by/ 40°C"), không tách. Model có BẤT KỲ mục hỏng (kVA không là số, chế độ lạ, điện áp / tần số / pha ngoài dải)
  // thì null = giữ đường cũ cho CẢ model (như tốc độ / công suất: hiện một phần bảng làm người đọc tưởng đó là hết).
  // → null | { rows: [{ voltage, connection, phases, hz, duty, rise, ambient, kva, kw, eff, oneSource, suppliers, unknown, label }],
  //   values: rows, top: [], oneOnly: false, text, absent: [cột mọi dòng đều null] }.
  const RATING_DUTY = { continuous: "liên tục (continuous)", standby: "dự phòng (standby)" };
  const RATING_COLS = [["voltage", "điện áp"], ["connection", "cách nối"], ["phases", "số pha"], ["hz", "tần số"], ["duty", "chế độ"], ["rise", "cấp / độ tăng nhiệt"],
    ["ambient", "nhiệt độ môi trường"], ["kw", "kW"], ["eff", "hiệu suất"], ["winding", "cuộn dây"]];
  // Cuộn dây (ban-chuan-winding, Khoa 02/12/2026): chữ nguồn "311/312/12", "13/14", "14"; hai cuộn dây "cùng điều kiện" khi một bên
  // không ghi hoặc chung ít nhất một số ("311" và "311/312/12") — cùng luật windingMeets của suppliers/spec-standard.mjs.
  const wdgSet = (w) => (w == null ? null : /\(/.test(w) ? [w] : String(w).split("/"));
  const windingMeets = (a, b) => { const x = wdgSet(a), y = wdgSet(b); return !x || !y || x.some((w) => y.includes(w)); };
  const ratingStr = (x) => (typeof x === "string" && x.trim() && x.length <= 80 ? x.trim() : x == null ? null : NaN);
  const ratingNum = (x, hi) => (x == null ? null : typeof x === "number" && Number.isFinite(x) && x > 0 && x <= hi ? x : NaN);
  function ratingsOf(fields) {
    const list = fields && fields.ratings;
    if (!Array.isArray(list) || !list.length) return null;
    const rows = [];
    for (const it of list) {
      const v = it && it.value;
      if (!v || typeof v !== "object" || Array.isArray(v)) return null;
      const duty = v.duty == null ? null : hasOwn(RATING_DUTY, v.duty) ? v.duty : NaN;
      const r = { voltage: ratingNum(v.voltage, 20000), connection: ratingStr(v.connection), phases: v.phases == null ? null : v.phases === 1 || v.phases === 3 ? v.phases : NaN,
        hz: v.hz == null ? null : v.hz === 50 || v.hz === 60 ? v.hz : NaN, duty, rise: ratingStr(v.insulation_rise), ambient: ratingNum(v.ambient_c, 100),
        kva: ratingNum(v.kva, 100000), kw: ratingNum(v.kw, 100000), eff: ratingNum(v.efficiency_pct, 100), winding: ratingStr(v.winding), windingNote: ratingStr(v.winding_note) };
      if (r.kva == null || Object.values(r).some((x) => typeof x === "number" && Number.isNaN(x))) return null;
      rows.push({ ...r, oneSource: isOne(it), ...supOf(it) });
    }
    const na = (a, b) => (a == null) - (b == null) || (a == null ? 0 : a < b ? -1 : a > b ? 1 : 0);
    rows.sort((a, b) => a.oneSource - b.oneSource || na(a.hz, b.hz) || na(a.rise, b.rise) || na(a.duty, b.duty) || (b.phases || 0) - (a.phases || 0) || na(a.voltage, b.voltage) || na(a.connection, b.connection) || na(a.ambient, b.ambient) || na(a.winding, b.winding) || a.kva - b.kva);
    // Dòng cùng MỌI điều kiện (tần số, điện áp, pha, chế độ, cách nối, cấp / độ tăng nhiệt, nhiệt độ, cuộn dây theo windingMeets) mà
    // khác kVA / kW (soát #1309 L3, Khoa chốt 02/12/2026 "cách 1"): KHÔNG gộp, KHÔNG chọn số; đánh dấu `dup` để màn thêm một câu ghi
    // chú. Chỉ xét dòng của nhà cung cấp (giá trị một nguồn đã có nhãn riêng). Nhóm chỉ khác hiệu suất (cùng kVA / kW) thì không đánh
    // dấu. Hai cuộn dây khác nhau ("13/14" và "311/312/12") là hai điều kiện, không đánh dấu (ban-chuan-winding).
    const groups = new Map();
    for (const r of rows) if (!r.oneSource) { const k = JSON.stringify([r.hz, r.voltage, r.phases, r.duty, r.connection, r.rise, r.ambient]); groups.set(k, [...(groups.get(k) || []), r]); }
    let dupGroups = 0;
    for (const g of groups.values()) {
      let hit = false;
      for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
        if ((g[i].kva !== g[j].kva || g[i].kw !== g[j].kw) && windingMeets(g[i].winding, g[j].winding)) { g[i].dup = g[j].dup = true; hit = true; }
      }
      if (hit) dupGroups++;
    }
    for (const r of rows) r.label =[r.voltage == null ? "điện áp nguồn không ghi" : `${vnum(r.voltage)} V`, r.hz == null ? "tần số nguồn không ghi" : `${r.hz} Hz`, `${vnum(r.kva)} kVA`].join(", ");
    return { rows, values: rows, top: [], oneOnly: false, dupGroups, text: `${rows.length} dòng định mức`, absent: RATING_COLS.filter(([k]) => rows.every((r) => r[k] == null)).map(([k]) => k) };
  }
  // Thông số bộ điều khiển (man-thong-so-bdk): mỗi trường của `CTL_SECTIONS` có trong bản chuẩn → một dòng; mỗi GIÁ TRỊ KHÁC NHAU
  // nguồn ghi một dòng con (bool true → "Có", chữ ngắn hiện nguyên chữ nguồn), kèm số nhà cung cấp. KHÔNG suy ra: trường bản chuẩn
  // không có thì không dòng nào, KHÔNG "Không" cho bool thiếu (nguồn không ghi ≠ không có); bool false chỉ hiện khi nguồn ghi false
  // (hôm nay 0 ca). Model có BẤT KỲ mục hỏng (bool không phải boolean, chữ rỗng / quá 200 ký tự / không phải chuỗi) → null = không
  // vẽ mục cho CẢ model (như tốc độ / định mức: hiện một phần làm người đọc tưởng đó là hết). Model không có trường nào → null.
  // → null | { sections: [{ vi, rows: [{ key, label, section, values: [{ text, oneSource, suppliers, unknown }] }] }], values: rows
  //   (mỗi dòng kèm `label`, để màn đếm / lọc), top: [], oneOnly: false, text }.
  // Nhóm "Bảo vệ, hiển thị" (Khoa 03/12/2026): dòng "Bảo vệ" / "Cảnh báo" mỗi giá trị là một TÊN CHUẨN (`id`, nhóm con `sub` / `subVi`,
  // chữ "Tên Việt (ANSI mã / mã)" từ mã nguồn ghi, `src` = mọi tên nguồn nguyên văn gộp vào, `fields` = trường nguồn); bool prot_* /
  // emergency_stop chỉ thêm tên khi danh sách chưa có cùng tên chuẩn (bool thì không mã, không `src`). Ngõ vào / ra: MỘT giá trị
  // "Vào số 8 · Ra số 10 · …" (`parts`, chỉ số nguồn ghi, không cộng). Hoà tối đa: mỗi số một giá trị "32 tổ máy — điều kiện nguyên văn".
  const CTL_TEXT_MAX = 200;
  const ctlVal = (text, its, extra) => ({ text, ...extra, oneSource: its.every(isOne), unknown: its.every((x) => supOf(x).unknown), ...joinSup(its.map(supOf)) });
  const bySup = (a, b) => a.oneSource - b.oneSource || b.suppliers - a.suppliers || a.text.localeCompare(b.text);
  const posInt = (n) => typeof n === "number" && Number.isInteger(n) && n > 0;
  const CANON_AT = new Map(PROT_CANON.map((c, i) => [c[0], i]));
  const SUB_AT = new Map(PROT_SUBS.map(([k], i) => [k, i]));
  // → mảng giá trị, hoặc null = có mục hỏng.
  function protValues(fields, key, extra) {
    const list = hasOwn(fields, key) && Array.isArray(fields[key]) ? fields[key] : [];
    const by = new Map();
    const add = (k, id, it, field, src, codes) => {
      if (!by.has(k)) by.set(k, { id, its: [], src: new Set(), codes: new Set(), fields: new Set() });
      const e = by.get(k); e.its.push(it); e.fields.add(field); if (src) e.src.add(src); for (const c of codes || []) e.codes.add(c);
    };
    for (const it of list) {
      const v = it && typeof it === "object" ? it.value : undefined;
      if (typeof v !== "string" || !v.trim() || v.length > CTL_TEXT_MAX) return null;
      const all = protCanonAll(v.trim());
      if (!all.length) add(`raw:${v.trim()}`, null, it, key, v.trim(), []);
      for (const { id, codes } of all) add(id, id, it, key, v.trim(), codes);
    }
    for (const [b, id] of extra) {
      const bl = hasOwn(fields, b) ? fields[b] : null;
      if (bl == null) continue;
      if (!Array.isArray(bl)) return null;
      for (const it of bl) {
        const v = it && typeof it === "object" ? it.value : undefined;
        if (v !== true && v !== false) return null;
        if (v === false) { add(`no:${id}`, id, it, b, null, null); continue; }
        const cover = [id, ...(PROT_COVER[id] || [])].find((c) => by.has(c));
        add(cover || id, cover || id, it, b, null, null);
      }
    }
    return [...by].map(([k, e]) => {
      const c = e.id ? PROT_CANON[CANON_AT.get(e.id)] : null, sub = c ? c[2] : "khac", codes = [...e.codes].sort((x, y) => x.localeCompare(y, "en", { numeric: true }));
      const text = !c ? [...e.src][0] : k.startsWith("no:") ? `${c[1]}: nguồn ghi không có` : codes.length ? `${c[1]} (ANSI ${codes.join(" / ")})` : c[1];
      return ctlVal(text, e.its, { id: e.id, sub, subVi: PROT_SUBS[SUB_AT.get(sub)][1], src: [...e.src], fields: [...e.fields].sort() });
    }).sort((a, b) => SUB_AT.get(a.sub) - SUB_AT.get(b.sub) || (a.id && b.id ? CANON_AT.get(a.id) - CANON_AT.get(b.id) : a.text.localeCompare(b.text)) || a.text.localeCompare(b.text));
  }
  function ioValues(list) {
    const per = new Map();
    for (const it of list) {
      const v = it && typeof it === "object" ? it.value : undefined;
      if (!v || typeof v !== "object" || !IO_KINDS.some(([k]) => k === v.kind) || !posInt(v.count)) return null;
      if (!per.has(v.kind)) per.set(v.kind, new Set());
      per.get(v.kind).add(v.count);
    }
    const parts = IO_KINDS.filter(([k]) => per.has(k)).map(([kind, vi]) => ({ kind, vi, counts: [...per.get(kind)].sort((a, b) => a - b) }));
    return [ctlVal(parts.map((p) => `${p.vi} ${p.counts.join(" / ")}`).join(" · "), list, { parts })];
  }
  function ctlValues(fields, key, kind, extra) {
    if (kind === "p") return protValues(fields, key, extra);
    const list = fields[key];
    if (kind === "io") return ioValues(list);
    const by = new Map();
    for (const it of list) {
      const v = it && typeof it === "object" ? it.value : undefined;
      let text = null;
      if (kind === "b") text = v === true ? "Có" : v === false ? "Không" : null;
      else if (kind === "t") text = typeof v === "string" && v.trim() && v.length <= CTL_TEXT_MAX ? v.trim() : null;
      else if (kind === "n") text = posInt(v) ? `${v} ${extra}` : null;
      else if (kind === "m") {
        const app = it.cond && typeof it.cond === "object" ? it.cond.application : null;
        if (app != null && (typeof app !== "string" || !app.trim() || app.length > CTL_TEXT_MAX)) return null;
        text = posInt(v) ? `${v} tổ máy${app ? ` — ${app.trim()}` : ""}` : null;
      }
      if (text == null) return null;
      by.set(text, [...(by.get(text) || []), it]);
    }
    const out = [...by].map(([text, its]) => ctlVal(text, its, kind === "m" ? { n: its[0].value } : undefined));
    return kind === "m" ? out.sort((a, b) => a.n - b.n || a.text.localeCompare(b.text)) : out.sort(bySup);
  }
  function ctlOf(fields) {
    if (!fields || typeof fields !== "object") return null;
    const sections = [];
    for (const [vi, items] of CTL_SECTIONS) {
      const rows = [];
      for (const [key, label, kind, extra] of items) {
        const own = [key, ...(kind === "p" ? extra.map(([b]) => b) : [])];
        if (own.every((k) => { const l = hasOwn(fields, k) ? fields[k] : null; return l == null || (Array.isArray(l) && !l.length); })) continue;
        if (own.some((k) => hasOwn(fields, k) && fields[k] != null && !Array.isArray(fields[k]))) return null;
        const values = ctlValues(fields, key, kind, extra);
        if (values == null) return null;
        // "Dừng khẩn" tách khỏi danh sách Bảo vệ thành dòng riêng ngay dưới (Khoa 07/12/2026): từ bool emergency_stop VÀ tên nguồn
        // "Emergency Stop" (tên nguồn giữ ở dòng nhỏ). "Không" chỉ khi nguồn ghi false.
        const es = key === "protections" ? values.filter((v) => v.id === "emergency_stop") : [];
        const rest = es.length ? values.filter((v) => v.id !== "emergency_stop") : values;
        if (rest.length) rows.push({ key, label, section: vi, kind, values: rest });
        if (es.length) rows.push({ key: "emergency_stop", label: "Dừng khẩn", section: vi, kind: "es",
          values: es.map(({ sub, subVi, ...v }) => ({ ...v, text: /nguồn ghi không có$/.test(v.text) ? "Không" : "Có" })) });
      }
      if (rows.length) sections.push({ vi, rows });
    }
    if (!sections.length) return null;
    const rows = sections.flatMap((s) => s.rows);
    return { sections, values: rows, top: [], oneOnly: false, text: `${rows.length} thông số` };
  }

  // Đời / tên đầy đủ của bộ điều khiển ghi không đời (chuyển nguyên văn từ suppliers/config-bot.mjs, nay config-bot đọc lại từ đây:
  // MỘT bản cho bot và trang). A controller written without its generation ("DSE7320", as most genset tables write it) also
  // takes the facts of the datasheets of its generations ("DSE7320 MKII"), each marked with `version`, and its check
  // then says the generation is to be confirmed. A controller written with one ("DSE7320 MKII") takes only its own.
  // The same rule for ComAp (Khoa, 2026-11-02): "AMF25" or "InteliLite AMF25" written without its generation takes the
  // datasheet of "InteliLite 4 AMF25" (or "InteliLite NT AMF25"), to be confirmed.
  const comapCore = (k) => k.match(/^(?:INTELILITE)?((?:AMF|MRS)\d+)$/)?.[1];
  const GENERATION = [
    (key, k) => !/MK(II|III|2|3)$/.test(key) && new RegExp(`^${key}MK(II|III)$`).test(k),
    // bdk-ten-tat: "AMF5" written by a supplier ("ComAp AMF5") takes the datasheet of InteliNano AMF 5 ([comap 1021]).
    (key, k) => !!comapCore(key) && k.match(/^INTELI(?:LITE(?:4|NT)|NANO)((?:AMF|MRS)\d+)$/)?.[1] === comapCore(key),
    // SmartGen "HGM6110" written without its letter (2026-11-03: 13 suppliers write it so): the current "HGM6110N".
    (key, k) => /^HGM\d{4}$/.test(key) && k === `${key}N`,
    // "InteliGen" written alone: every InteliGen generation with a datasheet (NT, NTC GC / BaseBox, 500, 500 G2, 4 200, 1000...), to be confirmed.
    (key, k) => key === "INTELIGEN" && /^INTELIGEN(NTC?|NTCGC|NTCBASEBOX|\d{1,4}|500G2)$/.test(k),
    // bdk-ds-4 (Khoa/điều phối 22/11/2026): suppliers' short names of ComAp's own order codes ("IG-NT GC", "IG-NTC-BB", IG500, IG1000)
    // take the datasheet of that InteliGen, to be confirmed (IG200 is not mapped: InteliGen 200 and InteliGen4 200 are two products).
    (key, k) => ({ IGNT: "INTELIGENNT", IGNTCGC: "INTELIGENNTCGC", IGNTCBB: "INTELIGENNTCBASEBOX", IG500: "INTELIGEN500", IG1000: "INTELIGEN1000" })[key] === k,
    // comap-tach-doi (Khoa duyệt 14/12/2026): "InteliGen NTC" / "IG-NTC" written without GC or BaseBox → both, to be confirmed (two
    // products, two datasheets: not one key any more); "InteliGen4" / "InteliGen 4" without 200 → InteliGen4 200. InteliGen 500 written
    // alone is InteliGen 500 itself, never 500 G2 (two products); InteliGen 200 is never InteliGen4 200.
    (key, k) => (key === "INTELIGENNTC" && /^INTELIGENNTC(GC|BASEBOX)$/.test(k)) || (key === "INTELIGEN4" && k === "INTELIGEN4200"),
    // "InteliLite 4", "InteliMains", "InteliSys" written without a model: every datasheet of that family, to be confirmed.
    (key, k) => (key === "INTELILITE4" && /^INTELILITE4(AMF|MRS)\d+$/.test(k)) || (key === "INTELIMAINS" && /^INTELIMAINS(NTC?|\d{1,4})$/.test(k)) || (key === "INTELISYS" && /^INTELISYS(NTC?|GAS|\d{1,4})$/.test(k)),
  ];
  // Doc bản chuẩn cho bộ điều khiển NCC ghi (khoá danh mục `key`), cùng thứ tự luật như tên BĐK của Gợi ý (#1584 ten-bdk-dung-may:
  // doc đúng khoá có số → khoá đó; "MK2" / "MK3" = MKII / MKIII viết khác; không thì các đời theo GENERATION có số). `keys` = mọi
  // khoá doc biết, `has(k)` = doc k có số. → { keys: [khoá doc], gen: true khi là đời NCC không ghi (cần hỏi lại) }.
  // Nhiều đời có số thì trả HẾT (bên gọi liệt kê, không tự chọn); rỗng = chưa có datasheet.
  const ctlAlias = (key) => String(key || "").replace(/MK2$/, "MKII").replace(/MK3$/, "MKIII");
  // Tên ComAp ghi không đời mà ComAp có NHIỀU đời khác chức năng (comap-tach-doi, Khoa duyệt 14/12/2026, nghiem-thu/manual-comap.md
  // câu 6): "AMF25" / "InteliLite AMF25" (và AMF20) là một trong InteliLite AMF25 (SW 1.9, không có số 4), InteliLite 4 AMF25,
  // InteliLite NT AMF25. Không chọn đời nào, KỂ CẢ khi hệ thống chỉ có datasheet của một đời: "cần xác nhận đời", không chấm bằng số
  // của đời khác (bot: ctlGenChecks của config-bot.mjs; trang: liệt kê như nhiều đời). Danh sách tường minh; khoá → tên các đời.
  const CTL_MANY_GEN = Object.fromEntries(["AMF25", "AMF20"].flatMap((m) => {
    const gens = [`InteliLite ${m} (SW 1.9, không có số 4)`, `InteliLite 4 ${m}`, `InteliLite NT ${m}`];
    return [[m, gens], [`INTELILITE${m}`, gens]];
  }));
  const ctlManyGen = (key) => CTL_MANY_GEN[String(key || "")] || null;
  function ctlDocsOf(key, keys, has) {
    if (!key) return { keys: [], gen: false };
    const many = ctlManyGen(key);
    if (has(key) && !many) return { keys: [key], gen: false };
    const a = ctlAlias(key);
    if (a !== key && has(a)) return { keys: [a], gen: false };
    const gens = [...new Set([...keys].filter((k) => k !== key && GENERATION.some((g) => g(key, k)) && has(k)))].sort();
    return { keys: gens, gen: gens.length > 0, ...(many ? { many } : {}) };
  }
  // Mọi khoá có thể là doc của `key` (trước khi biết doc nào có số): khoá đó, cách viết MKII / MKIII, các đời theo GENERATION.
  function ctlDocCandidates(key, keys) {
    if (!key) return [];
    const ks = new Set(keys);
    return [...new Set([key, ctlAlias(key), ...[...ks].filter((k) => k !== key && GENERATION.some((g) => g(key, k)))])].filter((k) => ks.has(k));
  }

  const ratingDutyText = (d) => (d == null ? "nguồn không ghi" : RATING_DUTY[d]);
  const ratingsText = (c) => (c ? c.text : "");

  // Số nguồn ghi dung tích mà màn CHƯA TÍNH (việc A, Khoa 30/11/2026): NCC có mục thiếu đơn vị (`missing: unit`) hoặc bị bỏ hẳn
  // vì số không đọc chắc được (`unread.displacement` của doc, "22,921 L") VÀ không đứng sau giá trị lít nào đang hiện. Giá trị
  // một nguồn internet thiếu đơn vị tính một nguồn. Một NCC vừa thiếu đơn vị vừa không đọc được số chỉ đếm một lần (ở "đơn vị").
  // Mục thiếu `ids` (bản chuẩn cũ) → không biết NCC nào đã tính → null (không nói số đoán). → null | { unit, number }.
  const dispLeftOf = (fields, unread) => {
    const c = dispOf(fields);
    if (!c) return null;
    const counted = new Set();
    for (const v of c.values) { if (v.oneSource) continue; if (!v.ids) return null; for (const id of v.ids) counted.add(id); }
    const unit = new Set();
    let oneSource = 0;
    for (const it of Array.isArray(fields.displacement) ? fields.displacement : []) {
      if (!it || !(it.missing || []).includes("unit")) continue;
      if (isOne(it)) { oneSource++; continue; }
      if (!Array.isArray(it.ids)) return null;
      for (const id of it.ids) if (typeof id === "string" && !counted.has(id)) unit.add(id);
    }
    const number = new Set((Array.isArray(unread?.displacement) ? unread.displacement : []).filter((id) => typeof id === "string" && !counted.has(id) && !unit.has(id)));
    // Mục bị bỏ vì lý do KHÁC (đơn vị không phải L mà không ghi "thiếu đơn vị", số ngoài dải, lý do mới sau này): không im lặng,
    // đếm vào loại chung `other` (mục nào đã ở `unit` / `number` không đếm lại). Hôm nay không có ca nào.
    const other = new Set();
    let otherOne = 0;
    for (const it of Array.isArray(fields.displacement) ? fields.displacement : []) {
      if (!it || (it.missing || []).includes("unit")) continue;
      if (isLitre(it) && typeof it.value === "number" && Number.isFinite(it.value) && it.value > 0 && it.value <= 400) continue;
      if (isOne(it)) { otherOne++; continue; }
      if (!Array.isArray(it.ids)) return null;
      for (const id of it.ids) if (typeof id === "string" && !counted.has(id) && !unit.has(id) && !number.has(id)) other.add(id);
    }
    const out = { unit: unit.size + oneSource, number: number.size, other: other.size + otherOne };
    return out.unit || out.number || out.other ? out : null;
  };
  // Dòng ghi dưới nhóm; mỗi loại nói đúng lý do: bộ đọc chưa xác định được đơn vị (nhiều trang CÓ ghi "L" nhưng lệch cột),
  // số chưa đọc chắc được ("22,921 L"), hoặc lý do khác (chung). Không có gì → "".
  const dispLeftText = (left) => {
    if (!left) return "";
    const parts = [left.unit ? `${left.unit} nguồn ghi số mà bộ đọc chưa xác định được đơn vị` : "", left.number ? `${left.number} nguồn ghi số chưa đọc chắc được` : "",
      left.other ? `${left.other} nguồn khác` : ""].filter(Boolean);
    return parts.length ? `Còn ${parts.join(", ")}, chưa tính.` : "";
  };

  // Nhóm gộp làm tròn: nhãn của mỗi giá trị và của các cách nguồn ghi.
  const labelled = (c, label, text, num) => c && { ...c, values: c.values.map((v) => ({ ...v, label: label(v.n, num), ...(v.members ? { written: v.members.map((m) => ({ label: label(m.n, num), suppliers: m.suppliers })) } : {}) })), text: text(c, num) };

  // ---------- Số của hãng ↔ số nhà cung cấp (man-dong-co-chinh-hang, Khoa 14/12/2026) ----------
  // "Chính hãng" = định nghĩa SẴN CÓ của bản chuẩn: cờ `maker` của mục (spec-standard.mjs isPartMaker: NCC vai engine_maker, model
  // chưa rõ hãng hoặc hãng của model là hãng của NCC; tờ "Datasheet:" NCC tổ máy lưu lại không tính; nguồn MAKER_EXCLUDE không
  // tính) và `makers` của doc (id các NCC hãng đó). Trang không tự suy NCC nào là hãng.
  // makerSplit: các trường `names` của một dòng bản chuẩn → { mk, ncc } (cùng dạng `fields`, đưa thẳng vào groupOf). Mục có cờ:
  // phần hãng = `ids` ∩ makers, phần NCC = `ids` còn lại (cùng số ghi bởi cả hãng lẫn NCC thì có ở CẢ hai bên); mục không cờ (kể
  // cả giá trị một nguồn internet) chỉ ở phần NCC. Mục có cờ mà thiếu `ids` → null (không tách được, trang giữ cách hiện cũ).
  function makerSplit(fields, names, makers) {
    const mk = {}, ncc = {}, put = (o, f, it) => (o[f] ||= []).push(it);
    for (const f of names) for (const it of Array.isArray(fields && fields[f]) ? fields[f] : []) {
      if (!it || typeof it !== "object" || !it.maker) { put(ncc, f, it); continue; }
      if (!Array.isArray(it.ids)) return null;
      const own = it.ids.filter((id) => makers.has(id)), rest = it.ids.filter((id) => !makers.has(id));
      if (!own.length) { put(ncc, f, it); continue; }
      const { maker, ...plain } = it;
      // `mkPart`: mục của phần hãng (powerOf gộp điều kiện trùng của cùng một số hãng, so-hang-tiep E).
      put(mk, f, { ...plain, ids: own, suppliers: own.length, mkPart: true });
      if (rest.length) put(ncc, f, { ...plain, ids: rest, suppliers: rest.length });
    }
    return { mk, ncc };
  }
  // Đường cũ (giá trị catalog `{ value, label, rows, suppliers: [id] }`, không có cờ): giá trị có NCC hãng → phần hãng (chỉ các id
  // hãng), phần NCC = các id còn lại. Nguồn MAKER_EXCLUDE không tách được ở đây (giá trị catalog không mang số nguồn): NCC hãng có
  // nguồn khác của model được tính là hãng ở mọi giá trị nó ghi.
  function makerSplitOld(values, makers) {
    const mk = [], ncc = [];
    for (const v of Array.isArray(values) ? values : []) {
      const ids = Array.isArray(v && v.suppliers) ? v.suppliers : [], own = ids.filter((id) => makers.has(id)), rest = ids.filter((id) => !makers.has(id));
      if (own.length) mk.push({ ...v, suppliers: own });
      if (rest.length || !own.length) ncc.push({ ...v, suppliers: rest });
    }
    return { mk, ncc };
  }

  // Một nhóm của một doc → null | { values (mỗi giá trị kèm `label` để hiện, `written` = các cách nguồn ghi khi gộp), top,
  // text, layouts?, note? }. `unread` = khoá `unread` của dòng bản chuẩn (chỉ nhóm dung tích dùng).
  // `opts.part`: `fields` là một phần đã tách (makerSplit), xem powerOf.
  function groupOf(name, fields, num = String, unread = null, opts = {}) {
    if (name === "cyl") { const c = cylOf(fields); return c && { ...c, values: c.values.map((v) => ({ ...v, label: String(v.n) })), text: cylText(c) }; }
    if (name === "compr") return labelled(comprOf(fields), comprLabel, comprText, num);
    if (name === "speed") { const c = speedOf(fields); return c && { ...c, values: c.values.map((v) => ({ ...v, label: v.label || speedLabel(v.n) })), text: speedText(c) }; }
    if (name === "power") return powerOf(fields, { part: !!opts.part });
    if (name === "ratings") return ratingsOf(fields);
    if (name === "ctl") return ctlOf(fields);
    if (GROUPS[name] && GROUPS[name].fig) return figOf(fields && fields[GROUPS[name].fig], num);
    if (name === "disp") { const c = labelled(dispOf(fields), dispLabel, dispText, num), note = c && dispLeftText(dispLeftOf(fields, unread)); return note ? { ...c, note } : c; }
    return null;
  }

  // ---------- Dấu phiên bản chung (Q1 bước 5, Khoa 30/11/2026: "dữ liệu chỉ là 1, không được lệch") ----------
  // Dòng spec_std `meta:current` (suppliers/spec-stamp.mjs, bước "Spec stamp" của workflow supplier-publish.yml) ghi bản chuẩn
  // đang đăng được dựng từ ĐÚNG những bản ghi NCC nào (updated_at trên web) và mã đọc nào (sha256 từng tệp). Trang và bot dùng
  // CHUNG luật so dưới đây; khác dấu thì không trộn bản chuẩn với đường cũ.
  // READERS: mọi tệp mã quyết nội dung bản chuẩn (cùng danh sách `paths` của workflow, test giữ khớp). `web/` là phần trang tự
  // kiểm được (tệp nó tải); bot kiểm cả danh sách trên checkout của nó (Q1-B: kiểm chặt). Test suppliers/spec-readers.test.mjs
  // tính bao đóng import và đo hàm được gọi khi dựng bản chuẩn: tệp trên đường tính mà thiếu ở đây thì đỏ. suppliers/supplier-family.mjs
  // ở đây vì familyOf quyết NCC là hãng nào (isEngineMakerOf → cờ `maker`, thông số tờ hãng); hàm này tách khỏi web/bidprice.js
  // (tệp tính giá, nằm ngoài dấu) để sửa giá không làm lệch dấu.
  const READERS = ["web/catalog.js", "web/spec-norm.js", "web/conversions.js", "web/spec-std.js", "suppliers/supplier-family.mjs",
    "suppliers/spec-standard.mjs", "suppliers/spec-fields.json", "suppliers/ratings.mjs", "suppliers/brochure-ratings.mjs", "suppliers/config-bot.mjs", "suppliers/ctl-module.mjs",
    "suppliers/ctl-variants.mjs", "suppliers/controllers-features.mjs", "suppliers/controllers-features-loai.json", "suppliers/one-source.json", "suppliers/one-source-rules.mjs",
    "suppliers/verify.mjs", "suppliers/ctl-manual.mjs", "suppliers/ctl-req.mjs"];
  const WEB_READERS = READERS.filter((f) => f.startsWith("web/"));
  const STAMP_ID = "meta:current";
  const sameTime = (a, b) => { const x = Date.parse(a), y = Date.parse(b); return Number.isFinite(x) && x === y; };
  // stamp: data của meta:current (null = chưa có / không đọc được). suppliers: [{ id, u }] NCC bên đọc đang dùng (u = updated_at
  // trên web). readers: { tệp: sha } bên đọc tự băm (chỉ các tệp có trong object được so).
  // Bên đọc không đưa được mã đọc (readers null / {}) hoặc danh sách NCC (thiếu / rỗng) thì KHÔNG có gì để so → lệch
  // ("reader-empty"), không coi là cùng dấu (soát 01/12/2026).
  // → { ok, reason: null | "none" | "writing" | "reader-empty" | "readers" | "suppliers", readers: [tệp khác], stale: [{ id, why }] }.
  // why: "new" (dấu không có NCC này), "changed" (updated_at khác dấu), "ahead" (bản ghi web khác bản ghi git đã dựng bản chuẩn).
  function stampCheck(stamp, { suppliers = [], readers = null } = {}) {
    const out = { ok: false, reason: null, readers: [], stale: [] };
    if (!stamp || typeof stamp !== "object" || !stamp.suppliers || typeof stamp.suppliers !== "object") { out.reason = "none"; return out; }
    if (stamp.state !== "done") { out.reason = "writing"; return out; }
    if (!readers || typeof readers !== "object" || !Object.keys(readers).length || !Array.isArray(suppliers) || !suppliers.length) { out.reason = "reader-empty"; return out; }
    if (readers) for (const f of Object.keys(readers).sort()) if (!stamp.readers || stamp.readers[f] !== readers[f]) out.readers.push(f);
    const ahead = new Set((Array.isArray(stamp.ahead) ? stamp.ahead : []).map((a) => (a && typeof a === "object" ? a.id : a)));
    for (const s of suppliers) {
      if (!s || typeof s.id !== "string") continue;
      const e = hasOwn(stamp.suppliers, s.id) ? stamp.suppliers[s.id] : null;
      const why = ahead.has(s.id) ? "ahead" : !e ? "new" : !sameTime(e.u, s.u) ? "changed" : null;
      if (why) out.stale.push({ id: s.id, why });
    }
    out.reason = out.readers.length ? "readers" : out.stale.length ? "suppliers" : null;
    out.ok = !out.reason;
    return out;
  }

  const api = { GROUPS, FIG_GROUPS, figOf, makerSplit, makerSplitOld, LAYOUT_VI, decsOf, roundCompat, roundGroups, exactOf, numsOf, roundJoin, cylOf, cylText, layoutText, comprOf, comprText, isLitre, dispOf, dispText, dispLeftOf, dispLeftText, speedOf, speedText, powerEntries, powerSkipped, powerOf, powerText, ratingsOf, ratingsText, ratingDutyText, RATING_COLS, windingMeets, CTL_SECTIONS, CTL_FIELDS, PROT_CANON, PROT_SIDE, PROT_SUBS, IO_KINDS, protCanonOf, protCanonAll, ctlOf, groupOf,
    READERS, WEB_READERS, STAMP_ID, stampCheck,
    BLOCK, majorityOf, majorityRound, majExact, geoKeep, voteOf, lowOf, overOf, exactOff, comprOffOf, comprFit, comprVerdictOf, stdVotes, READ_CYL, READ_DISP, READ_COMPR };
  // perkins-87-sua: dòng riêng (không sửa dòng `api`).
  Object.assign(api, { sheetKeep });
  // to-may-bdk: dòng riêng (không sửa dòng `api`, nhánh khác cũng sửa dòng đó).
  Object.assign(api, { GENERATION, ctlDocsOf, ctlDocCandidates, ctlAlias, CTL_MANY_GEN, ctlManyGen });
  root.GenbidSpecStd = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

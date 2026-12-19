// Model trong tờ thông số của hãng (hang-model, Khoa 19/12/2026 "Làm cả 2"): hồ sơ của hãng sản xuất (role engine_maker /
// alternator_maker / controller_maker) liệt kê các model mà tờ thông số của CHÍNH hãng ghi. Danh mục (catalog.js build) không có các
// model này dưới tên hãng: tờ hãng chỉ bổ sung thông số cho model NCC khác chào (suppliers/CLAUDE.md "bảng 'Datasheet: …' của NCC hãng
// chỉ vào modelFacts"). Chỉ để HIỂN THỊ: không vào danh mục, Gợi ý cấu hình không đọc tệp này.
// Hàm thuần, không DOM, không mạng: index.html gọi; Node (suppliers/hang-model.test.mjs) gọi lại trên hồ sơ thật.
// Chỉ ba cách đọc, mỗi cách một luật, model phải là mã (CAT.isCode) ghi nguyên văn trong tờ:
//   (1) bảng "Datasheet: <model> …" (tờ một model, maker-datasheets.mjs): model = mã đầu của tiêu đề, trước " - " / " – " / "Wdg" / "Winding".
//   (2) bảng nhiều model của hãng mà catalog.js `makerAcrossFacts` đọc (Yuchai, Cummins G-Drive, Volvo Penta…): mỗi model của nó.
//   (3) bảng có cột tiêu đề "Model" / "型号" (Faraday, Shengdong): ô của cột đó ở mỗi dòng.
//   (4) bảng cột: dòng tiêu đề đầu chỉ gồm mã (từ hai mã): mỗi ô một model.
// Không đoán: tiêu đề nhiều mã, ô không phải mã, bảng không có cột model thì không lấy.
(function (root) {
  "use strict";
  const KIND = { engine_maker: "engine", alternator_maker: "alternator", controller_maker: "controller" };
  // Chữ loại đứng trước mã ("ALTERNATOR PRO18L"): bỏ, mã giữ nguyên.
  const LEAD = /^(?:ALTERNATORS?|GENERATORS?|ENGINES?)\s+/i;
  const MODEL_HEAD = /^(model|models|type|型\s*号|产品型号|机型)$/i;
  // NCC không phải hãng mà bảng lưu là tờ của chính hãng đó (doc-7-ncc, Khoa 19/12/2026 "Làm cả 7 cái"): honda-power (vai genset_oem)
  // chỉ có tờ động cơ xăng "Datasheet: GX630" / "Datasheet: GX390" của Honda → đọc như tờ hãng động cơ. Danh sách tường minh.
  const ROLE_OF = { "honda-power": "engine_maker" };

  function titleModel(C, title) {
    const m = /^Datasheet:\s*(.+)$/.exec(String(title || "").replace(/&nbsp;/g, " ").trim());
    if (!m) return null;
    const head = m[1].split(/\s[-–—]\s|\s(?:Wdg\.?|Winding)\b/i)[0].trim().replace(LEAD, "");
    const first = head.split(/\s+/)[0];
    if (C.isCode(first)) return first;
    // "GCCP 1.2 Control Panel", "PRO18L F/4": mã gồm hai chữ đầu.
    const two = head.split(/\s+/).slice(0, 2).join(" ");
    return /\d/.test(two) && C.isCode(two.replace(/\s+/g, "")) ? two : null;
  }

  // Mọi model trong tờ của hãng `s`: [{ key, model, tables }] (tables = số bảng ghi model), theo thứ tự gặp. [] khi không phải hãng.
  function modelsOf(C, s) {
    const kind = KIND[ROLE_OF[s?.id] || s?.role];
    if (!kind || !C) return [];
    const out = new Map();
    const add = (model, ti) => {
      // Chữ tần số / công suất không phải model ("PowerKit 50Hz", "21KW Weifang").
      if (/\d\s*(?:hz|kw|kva|rpm)\b/i.test(model)) return;
      const k = C.keyOf(model);
      if (!k) return;
      if (!out.has(k)) out.set(k, { key: k, model, kind, tables: new Set() });
      out.get(k).tables.add(ti);
    };
    (s.specTables || []).forEach((t, ti) => {
      let across = [];
      if (t.header?.length) try { across = C.makerAcrossFacts(s, t) || []; } catch { across = []; }
      if (across.length) { for (const x of across) if (x.model) add(x.model, ti); return; }
      const tm = titleModel(C, t.title);
      if (tm) { add(tm, ti); return; }
      if (!t.header?.length) return;
      // (4) bảng cột: dòng tiêu đề đầu chỉ gồm mã, từ hai mã trở lên (AGCO "| | | CORE80 | CORE75 | …"): mỗi ô là một model.
      const top = C.cellsOf(t.header[0]).map((c) => String(c).trim()).filter(Boolean);
      if (top.length >= 2 && top.every((c) => C.isCode(c))) { for (const c of top) add(c, ti); return; }
      const head = C.cellsOf(t.header[t.header.length - 1]);
      const cols = head.map((c, i) => (MODEL_HEAD.test(String(c).trim()) ? i : -1)).filter((i) => i >= 0);
      if (!cols.length) return;
      for (const line of t.rows || []) {
        const cells = C.cellsOf(line);
        for (const i of cols) { const c = String(cells[i] || "").trim().replace(LEAD, ""); if (c && C.isCode(c)) add(c, ti); }
      }
    });
    return [...out.values()].map((x) => ({ ...x, tables: x.tables.size }));
  }

  root.GenbidHangModel = { modelsOf, titleModel, KIND, ROLE_OF };
})(typeof globalThis !== "undefined" ? globalThis : this);

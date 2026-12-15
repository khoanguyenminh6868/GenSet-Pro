// Thay web/shim.js khi thử (web/test/serve.mjs): window.claude.use("db") trả DB giả trong bộ nhớ, cùng giao diện với
// db của shim.js (doc/collection/onSnapshot/get/set/update/delete/full/refresh), nạp dữ liệu mẫu /__test/seed.json.
// Mọi lần ghi được ghi lại ở window.__gb.writes [{ path, data, updated_at, op }] như upsert của shim.js thật đổi updated_at.
// Không gọi mạng; /api/* (genbidApi) trả lời giả và ghi vào window.__gb.api.
// Dữ liệu riêng của một ca: page.addInitScript đặt window.__gbPatch trước khi trang chạy (fixtures.mjs withPatch):
//   colls: { coll: { id: doc | null } } trộn vào dữ liệu mẫu (null = bỏ tài liệu);
//   full: { "coll/id": doc } bản đầy đủ của tài liệu rút gọn (_lite, như api/lite.js): db.full(path) thay vào như shim.js;
//   scratch: "fail" → genbidScratch ném lỗi (trang đọc chữ trong tệp bằng thư viện); mặc định trả danh sách tệp giả.
//   failColls: ["analysis", ...] → collection nạp lỗi (onSnapshot gọi hàm báo lỗi) tới khi test gọi __gb.recover(coll).
//   failSet: ["tracked", ...] → set() của các collection này ném lỗi mất kết nối, không ghi (ca "DB không ghi được").
(() => {
  const patch = window.__gbPatch || {};
  const gb = (window.__gb = { writes: [], api: [], colls: null, stamps: {}, fulls: [], scratch: [] });
  const seeded = fetch("/__test/seed.json").then((r) => r.json()).then((s) => {
    gb.colls = s.colls;
    for (const [c, docs] of Object.entries(patch.colls || {})) {
      const next = { ...(gb.colls[c] || {}) };
      for (const [id, d] of Object.entries(docs)) { if (d === null) delete next[id]; else next[id] = d; }
      gb.colls[c] = next;
    }
    for (const [c, docs] of Object.entries(gb.colls)) gb.stamps[c] = Object.fromEntries(Object.keys(docs).map((id) => [id, s.stamp]));
  });
  gb.failing = new Set(patch.failColls || []);
  gb.recover = (c) => { gb.failing.delete(c); notify(c); }; // collection nạp lại được: báo người nghe
  const listeners = {}; // coll -> Set(fn)
  const split = (p) => { const i = p.indexOf("/"); return [p.slice(0, i), p.slice(i + 1)]; };
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const snapDoc = (id, data) => ({ id, exists: data !== undefined, data: () => clone(data) });
  const notify = (c) => setTimeout(() => (listeners[c] || new Set()).forEach((fn) => fn()), 0);
  // Mốc ghi tăng dần, kể cả hai lần ghi trong cùng một mili giây.
  let last = "";
  const now = () => { let t = new Date().toISOString(); if (t <= last) t = new Date(Date.parse(last) + 1).toISOString(); return (last = t); };
  function watch(c, fn) {
    (listeners[c] ||= new Set()).add(fn);
    seeded.then(() => setTimeout(fn, 0));
    if (patch.catchUp) seeded.then(() => setTimeout(() => catchUp(c), 0)); // như loadColl: catchUp chạy dù trang có hỏi hay không
    return () => listeners[c].delete(fn);
  }
  // Như catchUp của shim.js (trang hiện bản trên máy trước, bản mới trên máy chủ về sau): patch.catchUp = { ms, colls,
  // hang } → sau ms mili giây trộn colls (như patch.colls, đổi updated_at) vào collection rồi báo người nghe, xong mới coi là
  // đã đồng bộ; hang: true = không bao giờ xong. gb.synced[coll] = số lần trang hỏi db.synced(coll).
  gb.synced = {};
  // Test đẩy một bản ghi mới như realtime của máy chủ (người khác / bot vừa ghi): page.evaluate(() => __gb.push(c, id, doc)).
  gb.push = (c, id, d) => {
    gb.colls[c] = { ...(gb.colls[c] || {}), [id]: d };
    (gb.stamps[c] ||= {})[id] = now();
    (listeners[c] || new Set()).forEach((fn) => fn());
  };
  const catchUps = {};
  const catchUp = (c) => (catchUps[c] ||= seeded.then(() => new Promise((res) => {
    const cu = patch.catchUp;
    if (!cu) return res();
    if (cu.hang) return;
    setTimeout(() => {
      const docs = cu.colls?.[c];
      if (docs) {
        const next = { ...(gb.colls[c] || {}) };
        for (const [id, d] of Object.entries(docs)) {
          if (d === null) { delete next[id]; delete gb.stamps[c]?.[id]; } else { next[id] = d; (gb.stamps[c] ||= {})[id] = now(); }
        }
        gb.colls[c] = next;
        (listeners[c] || new Set()).forEach((fn) => fn()); // như notify của shim.js: báo trước khi coi là xong
      }
      res();
    }, cu.ms || 0);
  })));
  const db = {
    async refresh() {},
    // Như shim.js: xong khi collection đã nạp và (nếu hiện từ bản trên máy) đã đồng bộ với máy chủ.
    synced(c) { gb.synced[c] = (gb.synced[c] || 0) + 1; return catchUp(c); },
    // Như shim.js: chỉ đọc khi tài liệu đang giữ là bản rút gọn; xong thì báo người nghe của collection.
    async full(path) {
      await seeded;
      const [c, id] = split(path);
      if (!gb.colls[c]?.[id]?._lite) return;
      gb.fulls.push(path);
      const whole = patch.full?.[path];
      if (!whole) return;
      gb.colls[c] = { ...gb.colls[c], [id]: clone(whole) };
      notify(c);
    },
    doc(path) {
      const [c, id] = split(path);
      return {
        id,
        onSnapshot(fn) { return watch(c, () => fn(snapDoc(id, gb.colls[c]?.[id]))); },
        async get() { await seeded; await db.full(path); return snapDoc(id, gb.colls[c]?.[id]); },
        async set(data) {
          await seeded;
          if ((patch.failSet || []).includes(c)) throw { code: "unavailable", message: "Mất kết nối (server thử)" };
          const at = now();
          gb.colls[c] = { ...(gb.colls[c] || {}), [id]: clone(data) };
          (gb.stamps[c] ||= {})[id] = at;
          gb.writes.push({ op: "set", path, data: clone(data), updated_at: at });
          notify(c);
        },
        async update(patch) { const cur = (await this.get()).data() || {}; await this.set({ ...cur, ...patch }); },
        async delete() {
          await seeded;
          if (gb.colls[c]) { const next = { ...gb.colls[c] }; delete next[id]; gb.colls[c] = next; }
          if (gb.stamps[c]) delete gb.stamps[c][id];
          gb.writes.push({ op: "delete", path, updated_at: now() });
          notify(c);
        },
      };
    },
    collection(c) {
      return {
        doc: (id) => db.doc(c + "/" + id),
        // patch.failColls: ["analysis"] → collection nạp LỖI (người nghe lỗi chạy, không có snapshot) cho tới khi test gọi __gb.recover(c).
        onSnapshot(fn, onErr) { return watch(c, () => { if (gb.failing.has(c)) { onErr?.({ code: "unavailable", message: "Không tải được (server thử)" }); return; } const m = gb.colls[c] || {}; fn({ docs: Object.keys(m).map((id) => ({ ...snapDoc(id, m[id]), updatedAt: gb.stamps[c]?.[id] })), size: Object.keys(m).length }); }); },
      };
    },
  };
  window.genbidWeb = true;
  window.genbidEmail = "test@example.invalid";
  window.genbidRole = patch.role || "superadmin"; // ca thử quyền đặt patch.role (vd. "member")
  window.genbidApi = async (path, body) => {
    gb.api.push({ path, body: clone(body) });
    if (path === "/api/webreq") {
      const at = now();
      return { saved: (body.items || []).map((it) => ({ key: it.key, data: { ...it, requestedAt: at, by: window.genbidEmail } })) };
    }
    return {};
  };
  window.genbidFetch = async () => { throw { message: "Không có tệp ở server thử." }; };
  // Bản chuẩn (api/specstd.js): ca thử đặt patch.specstd = { engine: [{ id, key, hash, model, make, fields }] }; không đặt thì
  // như API lỗi, trang dùng đường đọc cũ. Mọi lần gọi ghi vào gb.specstd.
  // `sup` như shim.js (ghi vào lần gọi khi bật; dữ liệu giả trả nguyên, có `ids` thì có).
  window.GENBID_SPECSTD_TIMEOUT_MS = 30000; // như shim.js: câu "quá N giây" của trang đọc hằng này
  // patch.specstdDelayMs: mỗi yêu cầu bản chuẩn (dấu, mã đọc, doc tổ máy / bộ phận, đồng bộ) chờ chừng ấy ms (mạng chậm giả lập).
  const slow = () => (patch.specstdDelayMs ? new Promise((r) => setTimeout(r, patch.specstdDelayMs)) : null);
  const hung = (what) => new Promise((_, rej) => setTimeout(() => rej({ message: `${what}: quá ${window.GENBID_SPECSTD_TIMEOUT_MS / 1000} giây`, timeout: true }), patch.specstdHangMs || 200));
  window.genbidSpecStd = async (part, fields, has, sup = false) => {
    (gb.specstd ||= []).push({ part, fields: clone(fields), has, ...(sup ? { sup: true } : {}) });
    // Ca lỗi tải (spec-std-loi.spec.mjs): patch.specstdHang = yêu cầu treo, sau patch.specstdHangMs (mặc định 200) ném lỗi quá hạn
    // như shim.js thật (hạn thật 30 s ở shim.js, test node shim-specstd.test.mjs; ở đây chỉ mô phỏng thời gian trôi);
    // patch.specstdFailCalls = [chỉ số lần gọi (từ 0) ném lỗi HTTP như shim.js thật, có `status`]; patch.specstdFailStatus (mặc định 500).
    if (patch.specstdHang) return hung(`specstd ${part}`);
    if (patch.specstdFailCalls?.includes(gb.specstd.length - 1)) { const status = patch.specstdFailStatus || 500; throw { message: `specstd ${part}: HTTP ${status}`, status }; }
    const rows = patch.specstd?.[part];
    if (!rows) throw { message: "Không có bản chuẩn ở server thử." };
    return clone(rows);
  };
  // NCC hãng của từng doc động cơ (api/specstd.js ?part=engine&makers=1): lấy `makers` của dòng trong patch.specstd[part] (như
  // API: chỉ dòng có makers). patch.specstdMakersFail = lỗi HTTP (patch.specstdFailStatus). Mọi lần gọi vào gb.specstdMakers.
  window.genbidSpecStdMakers = async (part) => {
    (gb.specstdMakers ||= []).push(part);
    if (patch.specstdHang) return hung(`specstd makers ${part}`);
    if (patch.specstdMakersFail) { const status = patch.specstdFailStatus || 500; throw { message: `specstd makers ${part}: HTTP ${status}`, status }; }
    const rows = patch.specstd?.[part];
    if (!rows) throw { message: "Không có bản chuẩn ở server thử." };
    // `sheet` như API (makersRowOf, man-dong-co-3): mục có cờ maker + ids của năm trường ô lọc đọc từ tờ hãng (thêm khí thải, loc-dong-co-cs), giữ value / unit / ids.
    const sheetOf = (r) => { const o = {}; for (const f of ["governor", "cooling", "starting", "aspiration", "emission"]) { const xs = (r.fields?.[f] || []).filter((it) => it && it.maker && Array.isArray(it.ids)).map((it) => clone({ value: it.value, ...(it.unit ? { unit: it.unit } : {}), ids: it.ids })); if (xs.length) o[f] = xs; } return Object.keys(o).length ? { sheet: o } : {}; };
    return rows.filter((r) => r && Array.isArray(r.makers) && r.makers.length).map((r) => ({ id: r.id, key: r.key, makers: clone(r.makers), makerKeys: clone(r.makerKeys || []), ...sheetOf(r) }));
  };
  // Một model tổ máy (tab Tổ máy, api/specstd.js ?part=genset&sid=&key=): patch.specstdGenset = { "<NCC>": { "<khoá>": { model, fields } } }
  // (không có NCC / model → null như API); "fail" = lỗi HTTP (patch.specstdFailStatus, mặc định 500); patch.specstdGensetHang = treo.
  // Không đặt: như API lỗi. Mọi lần gọi vào gb.specstdGenset.
  window.genbidSpecStdGenset = async (sid, key) => {
    await slow();
    (gb.specstdGenset ||= []).push({ sid, key });
    if (patch.specstdGensetHang) return hung(`specstd genset ${sid}`);
    const g = patch.specstdGenset;
    if (!g || g === "fail") { const status = patch.specstdFailStatus || 500; throw { message: `specstd genset: HTTP ${status}`, status }; }
    const m = g[sid]?.[key];
    return m ? clone({ id: `genset:${sid}`, hash: "h", key, model: m.model ?? null, fields: m.fields || {}, via: "model" }) : null;
  };
  // Một doc động cơ / đầu phát / BĐK (chi tiết tổ máy, api/specstd.js ?part=<part>&key=): patch.specstdPart = { "<part>:<khoá>": doc }
  // (không có → null như API); "fail" = lỗi HTTP (patch.specstdFailStatus). Không đặt: null. Mọi lần gọi vào gb.specstdPart.
  window.genbidSpecStdPart = async (part, key) => {
    await slow();
    (gb.specstdPart ||= []).push({ part, key });
    const g = patch.specstdPart;
    if (g === "fail") { const status = patch.specstdFailStatus || 500; throw { message: `specstd ${part}: HTTP ${status}`, status }; }
    const d = g?.[`${part}:${key}`];
    return d ? clone(d) : null;
  };
  // Đồng bộ doc bộ phận về máy (api/specstd.js ?sync=part, to-may-hien-ngay): patch.specstdSync = { part: [{ id, hash, at, doc }] }
  // — như DB: MỖI doc MỘT dòng (ghi lại = đổi at). Lọc + sắp + con trỏ keyset (at, id) như API; mỗi lượt patch.specstdSyncPage dòng
  // (mặc định 50). "fail" = lỗi HTTP (patch.specstdFailStatus), hàm (kind, cursor) → lượt tuỳ ý. Không đặt: lỗi 404 (trang đi đường
  // tải từng doc như trước). Mọi lần gọi vào gb.specstdSync.
  window.genbidSpecStdSync = async (kind, cursor) => {
    await slow();
    await seeded;
    (gb.specstdSync ||= []).push({ kind, cursor: cursor ? { ...cursor } : null });
    const s = patch.specstdSync;
    if (typeof s === "function") return clone(await s(kind, cursor));
    if (!s || s === "fail") { const status = s === "fail" ? patch.specstdFailStatus || 500 : 404; throw { message: `specstd sync ${kind}: HTTP ${status}`, status }; }
    const cmp = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const all = [...(s[kind] || [])].sort(cmp).filter((r) => !cursor?.since || r.at > cursor.since || (r.at === cursor.since && r.id > cursor.after));
    const n = patch.specstdSyncPage || 50, rows = all.slice(0, n);
    if (!rows.length) return { rows: [], more: false, cursor: cursor || null };
    const last = rows[rows.length - 1];
    return clone({ rows, more: all.length > n, cursor: { since: last.at, after: last.id } });
  };
  // Dấu phiên bản (api/specstd.js ?meta=1 | head): patch.specstdMeta = object (hoặc null = chưa có dấu, "fail" = API lỗi).
  // Không đặt: dấu "done" khớp mọi NCC đang có trong DB giả và mã đọc mặc định (một tệp, cùng băm ở hai phía).
  // patch.readers = { tệp: hash } cho genbidReaderHashes ("fail" = lỗi, null = không đưa được mã đọc → trang coi là lệch);
  // không đặt thì băm mặc định khớp dấu mặc định. patch.specstdHeadFail = lần đọc lại phần đầu của dấu lỗi. Mọi lần gọi vào gb.specstdMeta.
  const DEFAULT_READERS = { "web/catalog.js": "auto" };
  window.genbidSpecStdMeta = async (head = false) => {
    await slow();
    await seeded;
    (gb.specstdMeta ||= []).push(head ? "head" : "full");
    let m = patch.specstdMeta;
    // patch.specstdMetaHang: lần đọc dấu đầy đủ treo; patch.specstdHeadHang: lần đọc lại phần đầu treo (cùng cách mô phỏng).
    if (!head && patch.specstdMetaHang) return hung("specstd meta");
    if (head && patch.specstdHeadHang) return hung("specstd meta");
    // patch.specstdMetaRaw / specstdHeadRaw: trả NGUYÊN giá trị này (chuỗi, mảng, null…) cho lần đọc đầy đủ / phần đầu, như API trả thân lạ.
    if (head && "specstdHeadRaw" in patch) return clone(patch.specstdHeadRaw);
    if (!head && "specstdMetaRaw" in patch) return clone(patch.specstdMetaRaw);
    if (m === "fail" || (head && patch.specstdHeadFail)) throw { message: "Không đọc được dấu bản chuẩn (server thử)." };
    const auto = () => Object.fromEntries(Object.keys(gb.colls.supplier || {}).map((id) => [id, { u: gb.stamps.supplier?.[id] }]));
    if (m === undefined) m = { v: 1, state: "done", at: "auto", readers: DEFAULT_READERS, ahead: [], suppliers: "auto" };
    if (m === null) return null;
    // suppliers: "auto" = khớp mọi NCC hiện có (ca chỉ thử mã đọc / ahead).
    // autoDrop: NCC bỏ khỏi dấu "auto" (ca "NCC vừa sửa trên web sau lần đăng" của riêng NCC đó).
    if (m.suppliers === "auto") { const all = auto(); for (const id of m.autoDrop || []) delete all[id]; m = { ...m, suppliers: all }; }
    if (head) { const h = patch.specstdMetaHead || m; return { state: h.state ?? null, at: h.at ?? null, commit: h.commit ?? null }; }
    return clone(m);
  };
  window.genbidReaderHashes = async () => {
    await slow();
    if (patch.readersHang) return hung("web/catalog.js");
    if (patch.readers === "fail") throw { message: "Không băm được mã đọc (server thử)." };
    return patch.readers === undefined ? clone(DEFAULT_READERS) : patch.readers ? clone(patch.readers) : null;
  };
  // Như shim.js: mỗi tệp một đường dẫn trong bucket scratch; tên thật đi kèm yêu cầu.
  window.genbidScratch = async (key, files, dir = "hsdt") => {
    gb.scratch.push({ key, dir, names: [...files].map((f) => f.name) });
    if (patch.scratch === "fail") throw { message: "Không tải được tệp lên (server thử)" };
    return [...files].map((f, i) => ({ path: `${dir}/${key}/1/${String(i + 1).padStart(2, "0")}-${f.name}`, name: f.name, size: f.size }));
  };
  // Tải tệp về như shim.js (thẻ <a download>): Playwright bắt được sự kiện download và đọc nội dung.
  // patch.downloads = "declined": người dùng bấm "Từ chối" hộp thoại tải (claude.ai ném { code: "declined" }); gb.saves đếm lượt gọi.
  gb.saves = [];
  const downloads = {
    async save({ filename, data }) {
      gb.saves.push(filename);
      if (patch.downloads === "declined") throw { code: "declined" };
      const blob = data instanceof Blob ? data : new Blob([data]);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
    },
  };
  window.claude = {
    async use(name) {
      await seeded;
      if (name === "db") return db;
      if (name === "downloads") return downloads;
      if (name === "assets") return { async upload() { throw { message: "Không tải tệp lên ở server thử." }; } };
      return null;
    },
  };
})();

// Chữ HSMT của một gói như bot thật đọc, cho script đo (do-gop-hsmttext, 16/12/2026; test `do-gop-hsmttext.test.mjs`).
// Bot (`config-bot.mjs prep`): chữ = `hsmtTextOf(key, read)` = các chunk `hsmttext` theo `hsmt.textChunks` / `hsmt.textSet` nối liền,
// rồi phần "--- Thông báo mời thầu ---" (doc `notice`); "Yêu cầu khác" (`req.extra`, lượt gần nhất lưu ở `configmatch.result.extra`) đi
// riêng vào `hintsOf(text, extra, …)`. Bot KHÔNG đọc `bidhist.config.text` (bản trích Chương V của sync) khi chọn ứng viên.
// Ở đây không viết lại cách ghép: gọi CHÍNH `hsmtTextOf` của cây code đo, với `read` đọc từ kho doc đã tải (một lần, dùng chung gốc ↔ nhánh).
// Kho: { hsmt: { <TBMT>: data }, hsmttext: { <id chunk>: data }, notice: {…}, configmatch: {…} } (data như `doc()` trả về).

export const HSMT_COLLS = ["hsmt", "hsmttext", "notice", "configmatch"];

// `read(coll, id)` như `doc()` của config-bot, trên kho đã tải; doc không có → null (như web không có doc).
export const storeReader = (store) => async (coll, id) => store?.[coll]?.[id] ?? null;

// "Yêu cầu khác" của gói: cùng cắt như `extraOf` của config-bot (trim, 2.000 ký tự).
export const extraOfStore = (store, key) => String(store?.configmatch?.[key]?.result?.extra || "").trim().slice(0, 2000);

// Chữ bot đọc cho gói `key`: { text } hoặc { text: null, why } khi bot sẽ dừng (không có chữ tệp HSMT lẫn thông báo).
// `B` = module config-bot của cây code đo; cây không có `hsmtTextOf` thì ném lỗi (đo kiểu cũ bằng --text bidhist).
export async function botTextOf(B, key, store) {
  if (typeof B?.hsmtTextOf !== "function") throw new Error("cây code không có hsmtTextOf: đo kiểu cũ bằng --text bidhist");
  try { return { text: (await B.hsmtTextOf(key, storeReader(store))).text }; }
  catch (e) { return { text: null, why: String(e?.message || e) }; }
}

// Chữ của lượt đo: mode "bidhist" = kiểu cũ (`bidhist.config.text`); mode "bot" = chữ bot (`bot`: kết quả botTextOf), gói bot không có
// chữ thì lấy lại chữ bidhist để gói vẫn được đo (`src: "bidhist-thay"`, ghi vào meta; bot thật sẽ báo lỗi "chưa có văn bản HSMT").
export function runTextOf(mode, d, bot = null, extra = "") {
  if (mode === "bidhist") return { text: d.config.text, extra: "", src: "bidhist" };
  if (bot?.text && bot.text.trim()) return { text: bot.text, extra, src: "hsmttext" };
  return { text: d.config.text, extra, src: "bidhist-thay", why: bot?.why || "" };
}

// ---- Cỡ máy của lượt như bot thật (do-gop-co-may, 16/12/2026; test `do-gop-co-may.test.mjs`) ----
// Bot (`answer` / `prep` của config-bot): found = partSizesOf(sizesFor(key, req.bidName), chữ hsmtTextOf); nhiều cỡ (found > 1) thì mỗi cỡ
// (≤ MAX_SIZES) một lượt với `{ size, sizes: found }`, cap = size.cap; một cỡ thì một lượt cap = prepCapOf(bidName, analysis.result, hsmt).
// `sizesFor` đọc Phân tích (`analysis.result.keyInfo.generatorCapacity`, không ngữ cảnh), không có thì tên gói. Ở đây gọi CHÍNH các hàm
// đó của cây code đo, với `read` trên kho đã tải (analysis qua `unwrapAnalysisDoc` như `doc()` của bot).
export const SIZE_COLLS = ["analysis", "hsmt"];
export const sizeReader = (B, store) => async (coll, id) => {
  const d = store?.[coll]?.[id] ?? null;
  return coll === "analysis" && d && typeof B.unwrapAnalysisDoc === "function" ? B.unwrapAnalysisDoc(d) : d;
};
// Cây code không có prepCapOf (trước do-gop-co-may): cùng biểu thức của prep.
const capOf = (B, bidName, a, hsmt) => (typeof B.prepCapOf === "function" ? B.prepCapOf(bidName, a, hsmt)
  : B.capacity([bidName, a?.keyInfo?.generatorCapacity, hsmt?.capacity, ...(a?.technicalSpecs || []).filter((s) => /công suất|capacity|power/i.test(s.item || "")).map((s) => s.requirement)]));
// { found, runs, src } cho gói `d` (bidhist: notifyNo, bidName) trên kho `store`, chữ lượt `text` (cho partSizesOf, như bot).
// src: "phan-tich" (Phân tích có generatorCapacity), "ten" (không có: cỡ theo tên gói). `noPower`: tên lẫn Phân tích không nêu công suất
// (bot tự bỏ yêu cầu Sync tự động, ghi meta; do-gop vẫn đo như yêu cầu bấm tay).
export async function botSizesOf(B, d, store, text) {
  if (typeof B?.sizesFor !== "function") throw new Error("cây code không có sizesFor: đo kiểu cũ bằng --size bidhist");
  const read = sizeReader(B, store), key = d.notifyNo;
  const a = (await read("analysis", key))?.result, hsmt = await read("hsmt", key);
  const found = await B.sizesFor(key, d.bidName, read);
  const runs = B.runsOf(found, text || "", () => capOf(B, d.bidName, a, hsmt));
  const BP = globalThis.GenbidBidprice;
  const texts = [d.bidName, a?.keyInfo?.generatorCapacity, ...(a?.technicalSpecs || []).map((x) => `${x.item || ""} ${x.requirement || ""}`)];
  return { found, runs, src: a?.keyInfo?.generatorCapacity ? "phan-tich" : "ten", noPower: !!BP?.kvaOf && !texts.some((t) => BP.kvaOf(t)) };
}

// Tải kho cho các gói `keys` qua `get(query)` (như do-gop: /api/requests, chỉ ĐỌC). Chunk hsmttext lấy theo danh sách stamps (id mở
// bằng "<TBMT>_"), không đoán id: `hsmtTextOf` tự chọn đúng id theo `textSet`. Thiếu doc sau khi đọc theo id → lỗi (không đo trên kho thiếu).
export async function fetchHsmtStore(get, keys, colls = HSMT_COLLS) {
  const want = new Set(keys), store = {};
  const byIds = async (coll, ids) => {
    const out = {};
    for (let i = 0; i < ids.length; i += 50) for (const d of await get(`kind=docs&coll=${coll}&ids=${ids.slice(i, i + 50).map(encodeURIComponent).join(",")}`)) out[d.id] = d.data;
    const miss = ids.filter((id) => !(id in out));
    if (miss.length) throw new Error(`${coll}: thiếu ${miss.length} doc sau khi đọc theo id (${miss.slice(0, 3).join(", ")}…)`);
    return out;
  };
  // Id chunk = "<TBMT>_<i>" hoặc "<TBMT>_<textSet>_<i>": thuộc gói khi một phần đầu trước dấu "_" là số TBMT cần đo.
  const ofKey = (id) => { for (let i = id.indexOf("_"); i > 0; i = id.indexOf("_", i + 1)) if (want.has(id.slice(0, i))) return true; return false; };
  for (const coll of colls) {
    const stamps = await get(`kind=stamps&coll=${coll}`);
    if (!Array.isArray(stamps)) throw new Error(`${coll}: không đọc được danh sách`);
    const ids = stamps.map((s) => s.id).filter((id) => (coll === "hsmttext" ? ofKey(id) : want.has(id))).sort();
    store[coll] = await byIds(coll, ids);
  }
  return store;
}

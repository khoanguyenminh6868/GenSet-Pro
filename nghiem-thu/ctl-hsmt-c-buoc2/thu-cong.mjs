// Thử cổng bản chuẩn BĐK như bot thật, CHỈ ĐỌC: allDocs("supplier") + stdOfRun/ctlOfRun với io thật qua /api/requests.
// Cloud: proxy tự gắn token cho host web → bỏ header Authorization mà config-bot gửi (token giả).
//   NODE_USE_ENV_PROXY=1 GENBID_INGEST_TOKEN_FILE=<giả> GENBID_DOC_CACHE=<thư mục> node thu-cong.mjs <repo> <out.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, out] = process.argv.slice(2);
const real = globalThis.fetch;
const log = [];
globalThis.fetch = (u, o = {}) => { const h = { ...(o.headers || {}) }; delete h.Authorization; log.push(String(u).replace(/^https?:\/\/[^/]+/, "")); return real(u, { ...o, headers: h }); };
const C = await import(pathToFileURL(path.join(repo, "suppliers", "config-bot.mjs")).href);
const SC = await import(pathToFileURL(path.join(repo, "suppliers", "std-ctl.mjs")).href);
const t0 = Date.now();
const all = (await C.allDocs("supplier")).map((d) => d.data);
console.error(`NCC: ${all.length} (incomplete ${all.filter((s) => s.status === "incomplete").length}), ${Date.now() - t0} ms`);
const eng = await C.stdOfRun(all, { memo: null });
console.error(`động cơ: std ${eng.std ? eng.std.size : null}; note "${eng.note}"`);
const ctl = await C.ctlOfRun(all, { memo: null });
console.error(`BĐK: std ${ctl.std ? ctl.std.size : null}; note "${ctl.note}"`);
// Mô phỏng "sau merge + workflow đăng lại dấu": CHỈ thay băm mã đọc bằng băm của cây main (đúng mã đang có dấu), mọi io khác thật.
const MAIN = process.env.MAIN_TREE;
let engMain = null, ctlMain = null;
if (MAIN) {
  const SG = await import(pathToFileURL(path.join(repo, "suppliers", "stamp-gate.mjs")).href);
  const readers = async () => SG.readersOf(MAIN);
  // stdOfRun gộp io thật với io truyền vào ({ ...real, ...io }): chỉ readers đổi.
  const realIo = { readers };
  engMain = await C.stdOfRun(all, { memo: null, io: realIo }).catch((e) => ({ note: String(e) }));
  console.error(`động cơ (băm main): std ${engMain.std ? engMain.std.size : null}; note "${engMain.note}"`);
  ctlMain = await C.ctlOfRun(all, { memo: null, io: realIo }).catch((e) => ({ note: String(e) }));
  console.error(`BĐK (băm main): std ${ctlMain.std ? ctlMain.std.size : null}; note "${ctlMain.note}"`);
}
// API đang chạy (main) với full=1: xem có raw không; lấy bản rút gọn để so GIÁ TRỊ với bản dựng tại chỗ.
const get = (q) => C.api(q, { timeoutMs: 30000 });
const remote = [];
for (let from = 0; ; from += 1000) { const p = await get(`${SC.QUERY}&from=${from}`); remote.push(...p); if (p.length < 1000) break; }
const items = remote.flatMap((d) => Object.values(d.fields || {}).flat());
console.error(`API hiện tại part=controller full=1: ${remote.length} doc, ${items.length} giá trị, có raw: ${items.filter((i) => i && "raw" in i).length}, có src: ${items.filter((i) => i && "src" in i).length}, ${JSON.stringify(remote).length} byte`);
const meta = await get("kind=specstd-meta&head=1");
fs.writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), meta, suppliers: all.length, engine: { size: eng.std?.size ?? null, note: eng.note }, ctl: { size: ctl.std?.size ?? null, note: ctl.note },
  engineMain: engMain && { size: engMain.std?.size ?? null, note: engMain.note }, ctlMain: ctlMain && { size: ctlMain.std?.size ?? null, note: ctlMain.note },
  remote: remote.map((d) => ({ key: d.key, fields: d.fields })), calls: log }, null, 1));

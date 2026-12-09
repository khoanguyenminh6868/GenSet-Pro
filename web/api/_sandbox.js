// Bot GenBid dự phòng trong Vercel Sandbox, theo nhu cầu (Khoa, 2026-11-17). Chạy ngay trong hàm Vercel (xác thực
// Sandbox bằng OIDC của project, không cần token), không dùng GitHub Actions (repo private, Actions bị chặn / hết phút):
// - up(): web có yêu cầu mà không bot nào có tim 1 phút (api/_wake.js) → nối lại / tạo sandbox "genbid-bot" (sin1,
//   persistent), lần đầu cài (bot/sandbox/setup-sandbox.sh), rồi chạy bot/sandbox/start-bot.sh nền (lệnh detached).
// - tick(): mỗi nhịp tim của bot sandbox (api/requests.js ?host=sandbox, ~1 phút) → dừng khi máy Windows bật lại hoặc
//   rảnh 5 phút, gia hạn phiên khi còn việc. Bot treo không có tim thì phiên tự hết sau SESSION_MS.
// Bật bằng biến Vercel SANDBOX_WAKE=1. Bí mật cho bot lấy từ biến của project: INGEST_TOKEN, ANTHROPIC_API_KEY,
// CLAUDE_CODE_OAUTH_TOKEN (nếu có), GH_BOT_TOKEN hoặc GITHUB_TOKEN, FIRECRAWL_KEY, FIRECRAWL_KEY_2 (nếu có).
const MIN = 60e3;
export const NAME = "genbid-bot";
export const IMAGE = "vercel/sandbox/ubuntu";
export const SNAPSHOT_MS = 5 * 365 * 24 * 60 * MIN; // Khoa 17/11/2026: giữ snapshot 5 năm (trước 1 năm)
export const PC_SILENT_MS = MIN; // như trang web: im 1 phút = máy tắt (Khoa 17/11/2026, trước là 3 phút)
export const IDLE_STOP_MS = 5 * MIN; // Khoa 17/11/2026: rảnh 5 phút thì dừng (trước 20 phút)
export const SESSION_MS = 60 * MIN;
const HOBBY_SESSION_MS = 45 * MIN;
export const EXTEND_BELOW_MS = 20 * MIN;
export const EXTEND_BY_MS = 60 * MIN;
const SETUP_MARK = "$HOME/genset-pro/.sandbox-setup-done";
export const BOT_UP_CMD = "pgrep -f '[G]enBid-Bot.ps1' >/dev/null && echo UP || echo DOWN"; // [G]: không khớp chính nó
const RAW = (file) => `https://raw.githubusercontent.com/${process.env.GITHUB_REPO || "khoanguyenminh6868/GenSet-Pro"}/main/${file}`;
const LIVE = new Set(["pending", "running"]);

export const sandboxOn = () => process.env.SANDBOX_WAKE === "1";

let impl = null;
export function _setSandbox(x) { impl = x; } // test
async function sdk() { return impl || (await import("@vercel/sandbox")).Sandbox; }

// Chạy p sau khi trả lời (waitUntil của Vercel); ngoài Vercel (test) thì p tự chạy tiếp. Không chờ p, không ném lỗi.
// lastBackground: để test chờ p xong.
export let lastBackground = Promise.resolve();
export async function background(p) {
  const safe = Promise.resolve(p).catch((e) => console.warn(`sandbox: ${e?.message || e}`));
  lastBackground = safe;
  try { (await import("@vercel/functions")).waitUntil(safe); } catch { /* không có gói: để chạy tiếp */ }
}

const isNotFound = (e) => e?.response?.status === 404 || e?.status === 404 || /not.?found|\b404\b/i.test(String(e?.message || ""));
const ms = (v) => (v == null ? 0 : new Date(v).getTime() || 0);

// st: { pending, pc: {lastPollAt}, sandbox: {lastPollAt, running}, sandboxBusyAt }; box: { status, statusUpdatedAt } hoặc null.
// "up" | "stop" | "none".
export function decide(st, box, now = Date.now()) {
  const pcOn = now - ms(st?.pc?.lastPollAt) < PC_SILENT_MS;
  const live = !!box && LIVE.has(box.status);
  if (!live) return st?.pending && !pcOn ? "up" : "none";
  // Đang làm dở một việc: để làm xong.
  if (st?.sandbox?.running && now - ms(st.sandbox.lastPollAt) < PC_SILENT_MS) return "up";
  // Máy Windows đã bật: nó nhận việc khi sandbox im 2 phút (api/requests.js).
  if (pcOn) return "stop";
  const lastBusy = Math.max(ms(st?.sandboxBusyAt), ms(box.statusUpdatedAt));
  if (!st?.pending && now - lastBusy >= IDLE_STOP_MS) return "stop";
  return "up";
}

// Bí mật truyền cho start-bot.sh (chỉ biến có giá trị). Token Vercel / Supabase không vào sandbox.
export function botEnv(env = process.env) {
  const out = {
    GENBID_INGEST_TOKEN: env.INGEST_TOKEN, ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY, CLAUDE_CODE_OAUTH_TOKEN: env.CLAUDE_CODE_OAUTH_TOKEN,
    GH_TOKEN: env.GH_BOT_TOKEN || env.GITHUB_TOKEN, FIRECRAWL_KEY: env.FIRECRAWL_KEY,
    FIRECRAWL_KEY_2: env.FIRECRAWL_KEY_2, // khoá dự phòng khi khoá chính hết credit (Khoa 24/11/2026)
    // Cờ (không phải bí mật): Gợi ý cấu hình đọc bản chuẩn (bước 5). Bot sandbox chạy cùng config-bot.mjs với máy Windows nên phải
    // mang CÙNG cờ (A5 soát #1299): biến Vercel GENBID_STD_ENGINE; không đặt = BẬT (mặc định trong mã, Khoa 07/12/2026) như máy
    // Windows chưa đặt biến. Chỉ "0" là tắt (tắt khẩn cấp).
    GENBID_STD_ENGINE: env.GENBID_STD_ENGINE,
    // Bản chuẩn bộ điều khiển cho `check` (việc C bước 2, soát #1346 N2): cùng luật, mặc định BẬT (Khoa 08/12/2026), chỉ "0" là tắt.
    GENBID_STD_CTL: env.GENBID_STD_CTL,
    // Gợi ý 8 cấu hình (cấu hình ghép, đầu phát ghép): cùng luật, mặc định BẬT (Khoa 09/12/2026), chỉ "0" là tắt.
    GENBID_COMPOSED: env.GENBID_COMPOSED,
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
}

async function sh(sb, script) {
  const r = await sb.runCommand({ cmd: "bash", args: ["-lc", script] });
  return String((typeof r.stdout === "function" ? await r.stdout() : "") || "").trim();
}

// Nối lại / tạo sandbox và chạy bot. "running" | "started" | "installing".
export async function up({ env = process.env, log = console.log } = {}) {
  const Sandbox = await sdk();
  const secrets = botEnv(env);
  if (!secrets.GENBID_INGEST_TOKEN || !(secrets.ANTHROPIC_API_KEY || secrets.CLAUDE_CODE_OAUTH_TOKEN)) throw new Error("thiếu INGEST_TOKEN hoặc khoá Claude trong biến Vercel");
  let sb;
  try { sb = await Sandbox.get({ name: NAME }); }
  catch (e) {
    if (!isNotFound(e)) throw e;
    // Ubuntu: setup-sandbox.sh dùng apt-get (image mặc định không có, thử thật 17/11). Snapshot giữ 5 năm (Khoa 17/11).
    const base = { name: NAME, persistent: true, image: IMAGE, region: "sin1", resources: { vcpus: 4 }, snapshotExpiration: SNAPSHOT_MS, keepLastSnapshots: { count: 1, expiration: SNAPSHOT_MS, deleteEvicted: true } };
    try { sb = await Sandbox.create({ ...base, timeout: SESSION_MS }); }
    catch (e2) {
      // Hobby (phiên tối đa 45 phút) hoặc gói không cho giữ snapshot 5 năm: thử phiên 45 phút, snapshot 30 ngày.
      log(`sandbox: tạo không được (${String(e2.message).slice(0, 160)}), thử phiên 45 phút + snapshot 30 ngày`);
      const d30 = 30 * 24 * 60 * MIN;
      sb = await Sandbox.create({ ...base, timeout: HOBBY_SESSION_MS, snapshotExpiration: d30, keepLastSnapshots: { ...base.keepLastSnapshots, expiration: d30 } });
    }
    log("sandbox: đã tạo");
  }
  // Sandbox tạo trước khi đổi SNAPSHOT_MS giữ mốc cũ: cập nhật (không được thì vẫn chạy bot).
  if (sb.snapshotExpiration !== SNAPSHOT_MS && typeof sb.update === "function") {
    try { await sb.update({ snapshotExpiration: SNAPSHOT_MS, keepLastSnapshots: { count: 1, expiration: SNAPSHOT_MS, deleteEvicted: true } }); log("sandbox: snapshot giữ 5 năm"); }
    catch (e) { log(`sandbox: không đổi được hạn snapshot (${String(e.message).slice(0, 160)})`); }
  }
  // Lệnh đầu tiên nối lại phiên nếu sandbox đang dừng.
  if ((await sh(sb, BOT_UP_CMD)) === "UP") return "running";
  const installed = (await sh(sb, `test -f ${SETUP_MARK} && echo DONE || echo TODO`)) === "DONE";
  // Một lượt cài đang chạy (lần bật trước, hoặc cài tay): đừng chạy thêm lượt thứ hai (tranh khoá apt).
  if (!installed && (await sh(sb, "pgrep -f '[s]etup-sandbox.sh' >/dev/null && echo BUSY || echo IDLE")) === "BUSY") return "installing";
  // Image Ubuntu của Vercel tối giản: không có curl / git (thử thật 17/11). Mọi lỗi cài vào $HOME/setup.log.
  const steps = [
    installed ? null : `{ { command -v curl >/dev/null || { sudo apt-get update -qq && sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends curl ca-certificates git >/dev/null; }; } && curl -fsSL ${RAW("bot/sandbox/setup-sandbox.sh")} -o /tmp/setup-sandbox.sh && bash /tmp/setup-sandbox.sh main && touch ${SETUP_MARK}; } > $HOME/setup.log 2>&1`,
    "mkdir -p $HOME/genset-pro/genbid-bot-logs",
    // Kéo mã mới TRƯỚC khi chạy start-bot.sh: script đó tự kéo, nhưng bash đã đọc bản cũ trong snapshot, nên bước mới của
    // nó (vd. cài agy, ghi đăng nhập Gemini) chỉ chạy từ lần khởi động sau (thử thật 17/11).
    "{ git -C $HOME/genset-pro/GenSet-Pro fetch -q origin main && git -C $HOME/genset-pro/GenSet-Pro merge -q --ff-only origin/main; } >> $HOME/genset-pro/genbid-bot-logs/sandbox.out 2>&1 || true",
    "exec bash $HOME/genset-pro/GenSet-Pro/bot/sandbox/start-bot.sh >> $HOME/genset-pro/genbid-bot-logs/sandbox.out 2>&1 < /dev/null",
  ].filter(Boolean);
  await sb.runCommand({ cmd: "bash", args: ["-lc", steps.join(" && ")], env: secrets, detached: true });
  log(`sandbox: ${installed ? "đã chạy bot" : "đang cài lần đầu rồi chạy bot"}`);
  return installed ? "started" : "installing";
}

// Theo nhịp tim của bot sandbox: "stop" | "up" | "none" (sandbox không chạy / chưa tạo).
export async function tick(st, { now = Date.now(), log = console.log } = {}) {
  const Sandbox = await sdk();
  let sb;
  try { sb = await Sandbox.get({ name: NAME }); } // không nối lại phiên
  catch (e) { if (isNotFound(e)) return "none"; throw e; }
  const action = decide(st, { status: sb.status, statusUpdatedAt: sb.statusUpdatedAt }, now);
  if (action === "stop") { await sb.stop(); log("sandbox: đã dừng (giữ snapshot)"); return "stop"; }
  if (action === "up" && LIVE.has(sb.status) && sb.expiresAt && ms(sb.expiresAt) - now < EXTEND_BELOW_MS) {
    try { await sb.extendTimeout(EXTEND_BY_MS); } catch (e) { log(`sandbox: không gia hạn được (${String(e.message).slice(0, 100)})`); }
  }
  return LIVE.has(sb.status) ? action : "none";
}

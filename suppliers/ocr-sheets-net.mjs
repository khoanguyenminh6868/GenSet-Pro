// Thử lại khi lỗi mạng của runner (điều phối 13/12/2026: web Keypower trả 200 từ máy Windows / Edge, chỉ runner GitHub lúc nối
// được lúc không — ConnectTimeoutError sau 10 s của undici). CHỈ lỗi hết giờ kết nối / đứt kết nối mới thử lại; mã HTTP (401 /
// 403 / 429 …), CAPTCHA, trang lạ không qua đây (ocr-sheets-run.mjs dừng ngay như cũ).
// UND_ERR_SOCKET: undici báo đứt kết nối giữa chừng ("other side closed") — cùng loại với ECONNRESET.
export const NET_CODES = ["UND_ERR_CONNECT_TIMEOUT", "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "UND_ERR_SOCKET"];
// Chờ trước lần thử thứ 2, 3, 4, 5 (ms): tối đa 5 lần mỗi địa chỉ.
export const NET_WAITS = [30000, 60000, 120000, 300000];

export const netCode = (e) => e?.cause?.code ?? e?.code ?? null;
export const isNetErr = (e) => NET_CODES.includes(netCode(e));

// Lỗi mạng đã thử hết lượt (để bên gọi phân biệt với lỗi khác).
export class NetGiveUp extends Error {
  constructor(url, code, tries) { super(`hết ${tries} lần thử kết nối (${code}) ở ${url}`); this.code = code; this.tries = tries; }
}

// fn(): một lần gọi. Lỗi mạng → chờ waits[i] rồi gọi lại; hết lượt → NetGiveUp. Lỗi khác ném nguyên.
export async function withNetRetry(fn, { url = "", waits = NET_WAITS, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = () => {} } = {}) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      if (!isNetErr(e)) throw e;
      if (i >= waits.length) throw new NetGiveUp(url, netCode(e), i + 1);
      log(`lỗi mạng ${netCode(e)} ở ${url} (lần ${i + 1}), chờ ${waits[i] / 1000} s rồi thử lại`);
      await sleep(waits[i]);
    }
  }
}

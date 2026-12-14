// Tệp đã tải: thư mục "Tai-ve" trong vùng tài liệu của app (iOS: thấy trong app Tệp; Android: lưu ra ngoài bằng nút Lưu).
import { Directory, File, Paths } from "expo-file-system";
import * as Legacy from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { SHARE, nameFromHeader, safeName, typeOf } from "./names";

const dir = new Directory(Paths.document, "Tai-ve");
const ready = () => { if (!dir.exists) dir.create({ intermediates: true, idempotent: true }); };

// Không ghi đè: trùng tên thì "(1)", "(2)".
function freeFile(name) {
  const n = safeName(name), dot = n.lastIndexOf("."), [stem, ext] = dot > 0 ? [n.slice(0, dot), n.slice(dot)] : [n, ""];
  for (let i = 0; ; i++) { const f = new File(dir, i ? `${stem} (${i})${ext}` : n); if (!f.exists) return f; }
}

export function listFiles() {
  ready();
  return dir.list().filter((f) => f instanceof File && !f.name.startsWith(".")).map((f) => ({ uri: f.uri, name: f.name, size: f.size || 0, at: f.modificationTime || 0 })).sort((a, b) => b.at - a.at);
}

let seq = 0;
export async function download({ url, name }, onProgress) {
  if (!SHARE.test(url)) throw new Error("Link tải không phải của muasamcong");
  ready();
  const part = new File(dir, `.${Date.now()}-${++seq}.part`);
  try {
    const r = await Legacy.createDownloadResumable(url, part.uri, {}, (p) => onProgress?.(p.totalBytesWritten, p.totalBytesExpectedToWrite)).downloadAsync();
    if (!r || r.status !== 200) throw new Error(`Máy chủ trả lỗi HTTP ${r?.status ?? "?"}`);
    const want = Number(Object.entries(r.headers || {}).find(([k]) => k.toLowerCase() === "content-length")?.[1] || 0);
    const size = new File(part.uri).size || 0;
    if (!size) throw new Error("Tệp tải về rỗng");
    if (want && size !== want) throw new Error(`Tệp tải thiếu (${size}/${want} byte)`);
    const to = freeFile(name || nameFromHeader(r.headers));
    await new File(part.uri).move(to);
    return to.name;
  } catch (e) { try { const p = new File(part.uri); if (p.exists) p.delete(); } catch { /* bỏ qua */ } throw e; }
}

export async function saveBase64(name, base64) {
  ready();
  const f = freeFile(name);
  await f.write(base64, { encoding: "base64" });
  return f.name;
}

export async function openFile(f) {
  const file = new File(f.uri);
  if (await File.canPreview(file)) return File.preview(file, { title: f.name });
  return shareFile(f);
}
export const shareFile = (f) => Sharing.shareAsync(f.uri, Platform.OS === "android" ? { mimeType: typeOf(f.name).mimeType, dialogTitle: f.name } : {});
// Android: chép ra thư mục người dùng chọn (Download…). Trả false khi người dùng bấm huỷ.
export async function saveTo(f) {
  let to;
  try { to = await Directory.pickDirectoryAsync(); } catch { return false; }
  if (!to) return false;
  await new File(f.uri).copy(to);
  return true;
}
export const removeFile = (f) => new File(f.uri).delete();

// Số gói HSMT (Phân tích, dòng BĐK của ../ctl-hsmt-de-xuat/scan.mjs) đòi từng Ý của concepts.mjs.
//   node hsmt.mjs <repo> <ctlrows.json> <out.json>
// Ý đã có id trong ctl-req (protClause: ENGINE_SRC + bảng web) đếm theo vế đọc TRỌN của bộ đọc việc C; ý chưa có id đếm theo từ khoá
// trên chữ yêu cầu (trần trên, ghi rõ là từ khoá). Không chép chữ HSMT ra tệp kết quả, chỉ số gói + số mẫu.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, rowsFile, out] = process.argv.slice(2);
const R = await import(pathToFileURL(path.join(repo, "suppliers", "ctl-req.mjs")).href);
const rows = JSON.parse(fs.readFileSync(rowsFile, "utf8"));
const KW = {
  sensor_open: /(s[ựu] c[ốo]|l[ỗo]i|h[ỏo]ng|h[ởo] m[ạa]ch|đ[ứu]t)\s*(d[âa]y\s*)?c[ảa]m bi[ếe]n|c[ảa]m bi[ếe]n[^.;]{0,30}(h[ởo] m[ạa]ch|đ[ứu]t|l[ỗo]i|h[ỏo]ng|s[ựu] c[ốo])|sensor (fail|open|fault)/i,
  speed_signal_loss: /m[ấa]t t[íi]n hi[ệe]u (t[ốo]c đ[ộo]|v[òo]ng quay)|loss of speed/i,
  ecu_fault: /\bECU\b[^.;]{0,30}(l[ỗo]i|c[ảa]nh b[áa]o|s[ựu] c[ốo]|m[ấa]t)|(l[ỗo]i|c[ảa]nh b[áa]o|s[ựu] c[ốo])[^.;]{0,20}\bECU\b/i,
  maintenance_due: /(nh[ắa]c|c[ảa]nh b[áa]o|b[áa]o|th[ôo]ng b[áa]o)[^.;]{0,30}b[ảa]o (d[ưư][ỡo]ng|tr[ìi])|đ[ếe]n h[ạa]n b[ảa]o (d[ưư][ỡo]ng|tr[ìi])|maintenance (due|alarm)/i,
  sync_fail: /h[òo][àa] (đ[ồo]ng b[ộo]|l[ưư][ớo]i)[^.;]{0,15}(kh[ôo]ng th[àa]nh|th[ấa]t b[ạa]i|l[ỗo]i|s[ựu] c[ốo])|l[ỗo]i h[òo][àa]|fail to sync/i,
  breaker_op_fail: /(m[áa]y c[ắa]t|\bATS\b|chuy[ểe]n ngu[ồo]n|\bACB\b)[^.;]{0,30}(kh[ôo]ng (đ[óo]ng|m[ởo]|c[ắa]t|th[àa]nh)|l[ỗo]i|s[ựu] c[ốo]|h[ỏo]ng)/i,
  low_pf: /h[ệe] s[ốo] c[ôo]ng su[ấa]t[^.;]{0,10}th[ấa]p/i,
  thd_high: /\bTHD\b|s[óo]ng h[àa]i/i,
  gas_engine: /r[òo] (r[ỉi] )?kh[íi]|k[íi]ch n[ổo]/i,
  module_comm: /(m[ấa]t|l[ỗo]i) (li[êe]n l[ạa]c|k[ếe]t n[ốo]i|truy[ềe]n th[ôo]ng)/i,
  avr_gov_limit: /gi[ớo]i h[ạa]n (AVR|đi[ềe]u t[ốo]c)/i,
  low_oil_level: /m[ứu]c (d[ầa]u b[ôo]i tr[ơo]n|nh[ớo]t)[^.;]{0,10}th[ấa]p/i,
  room_temp: /nhi[ệe]t đ[ộo] ph[òo]ng/i,
};
const cnt = new Map(), add = (id, r, how) => { if (!cnt.has(id)) cnt.set(id, { how, all: new Set(), moi: new Set(), ve: 0 }); const e = cnt.get(id); e.all.add(r.id); if (!r.repair) e.moi.add(r.id); e.ve++; };
for (const r of rows) {
  const { parts } = R.splitClauses(r.req || "");
  for (const p of parts) { const pc = R.protClause(p); if (pc) for (const id of pc.ids) add(id, r, "vế đọc trọn (ctl-req)"); }
  const t = `${r.req || ""} ${r.quote || ""}`.normalize("NFC");
  for (const [id, re] of Object.entries(KW)) if (re.test(t)) add(id, r, "từ khoá (trần trên)");
}
const res = Object.fromEntries([...cnt].map(([id, e]) => [id, { how: e.how, goi: e.all.size, goiMuaMoi: e.moi.size, dong_hoac_ve: e.ve }]).sort((a, b) => b[1].goi - a[1].goi));
fs.writeFileSync(out, JSON.stringify(res, null, 1));
console.log(JSON.stringify(res));

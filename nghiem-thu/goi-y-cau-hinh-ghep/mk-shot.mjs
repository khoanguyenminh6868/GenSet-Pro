// Dữ liệu ảnh: kết quả check + rankConfigs cờ bật (on3.json) + cấu hình ghép prep cờ bật CÙNG CỠ MÁY (ghep3.json) gắn sau, CHƯA qua agent
// (một check "chưa rõ" giữ chỗ). Thêm một lượt chỉ gồm cấu hình ghép có askBy (nếu có, cỡ máy riêng).
// node mk-shot.mjs <on3.json> <ghep3.json> <out.json>
import fs from "node:fs";
const [onF, gF, outF] = process.argv.slice(2);
const on = JSON.parse(fs.readFileSync(onF, "utf8")), g = JSON.parse(fs.readFileSync(gF, "utf8"));
const hold = (c, rank) => ({ ...c, rank, checks: [{ item: "(ảnh minh hoạ)", requirement: "cấu hình ghép prep cờ bật, chưa qua agent chấm", status: "unclear", part: "genset" }] });
const out = [];
for (const [key, runs] of Object.entries(on)) {
  const r = structuredClone(runs[0].result);
  const comp = g.filter((x) => x.key === key && x.full?.length);
  const pick = comp.find((x) => x.size && (r.summary || "").includes(x.size.replace(/\s*kVA/, " kVA"))) || (comp.length === 1 ? comp[0] : null);
  const n = r.configs.length;
  for (const c of (pick?.full || []).slice(0, 3)) r.configs.push(hold(c, r.configs.length + 1));
  const sheet = r.configs.findIndex((c) => c.alternator?.sheetBelow);
  const cards = [...new Set([0, sheet, n].filter((i) => i >= 0 && i < r.configs.length))];
  out.push({ key, size: "", r, cards });
  console.log(key, "cấu hình", n, "+ ghép", r.configs.length - n, `(${pick?.size || "-"})`, "ảnh thẻ", cards.map((i) => i + 1).join(","));
  const ask = comp.find((x) => x !== pick && x.full.some((c) => c.controller?.askBy));
  if (ask) {
    const configs = ask.full.filter((c) => c.controller?.askBy).map((c, i) => hold(c, i + 1));
    out.push({ key, size: `ghep-${ask.size.replace(/\s+/g, "")}`, r: { summary: `(Ảnh minh hoạ: chỉ cấu hình ghép prep cờ bật ${ask.size}, có BĐK NCC khác chào; chưa qua agent.)`, configs }, cards: [0] });
    console.log(key, "lượt askBy", ask.size, configs.length);
  }
}
fs.writeFileSync(outF, JSON.stringify(out));

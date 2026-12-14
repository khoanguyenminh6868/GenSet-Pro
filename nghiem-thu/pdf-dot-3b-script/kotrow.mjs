// Đọc một dòng bảng catalogue series koten (OCR): Model | PRP kW kVA | ESP kW kVA | Engine Model | Engine Prime Power | Cyl | Gov |
// Displacement (L) | Alternator | Dim (mm) | G.W. (Kgs). Trả {model, raw, cells} hoặc null. KHÔNG sửa số: ô nào không đúng dạng thì
// để null (chỉ chuẩn hoá chữ của MÃ tổ máy: O→0, S→5, I/l→1 trong phần số, "DS"→"D5" khi tờ 50 Hz — rồi mã phải khớp kVA).
const NUM = /^\d+(\.\d+)?$/;
export function modelOf(tok, hz) {
  // Trang 2 tờ Perkins 60 Hz đặt tên "KDP-250" … "KDP-1700" (không đuôi tần số): chỉ nhận khi mọi chữ số là số thật.
  const d = tok.match(/^K([A-Z]{2,3})-(\d{2,4})$/);
  if (d) return `K${d[1]}-${d[2]}`;
  const m = tok.match(/^K([A-Za-z]{1,3})([0-9OoSsIl]{2,4})(D[S56G])$/);
  if (!m) return null;
  const digits = m[2].replace(/[Oo]/g, "0").replace(/[Ss]/g, "5").replace(/[Il]/g, "1");
  let suf = m[3];
  if (suf === "DS") suf = hz === 50 ? "D5" : null;
  if (suf === "DG") suf = hz === 60 ? "D6" : null;
  if (!suf || suf !== (hz === 50 ? "D5" : "D6")) return null;
  return `K${m[1].toUpperCase()}${digits}${suf}`;
}
export function rowOf(line, hz) {
  const toks = line.replace(/[|\[\]{}‘’'"“”«»—_~;:!,]/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const at = toks.findIndex((t, i) => i <= 3 && modelOf(t, hz));
  if (at < 0) return null;
  const model = modelOf(toks[at], hz);
  const t = toks.slice(at + 1);
  const c = { prime: null, standby: null, engine: null, engPrime: null, cyl: null, gov: null, disp: null, alt: null, dim: null, weight: null };
  if (t.length < 5) return { model, raw: toks.slice(at).join(" "), cells: c, bad: "ngắn" };
  const n4 = t.slice(0, 4);
  if (n4.every((x) => NUM.test(x))) { c.prime = [+n4[0], +n4[1]]; c.standby = [+n4[2], +n4[3]]; }
  else return { model, raw: toks.slice(at).join(" "), cells: c, bad: "công suất" };
  let r = t.slice(4);
  // Từ cuối: khối lượng, kích thước, đầu phát, dung tích, điều tốc, xi lanh, công suất động cơ; còn lại là mã động cơ.
  if (r.length && /^\d{3,5}$/.test(r[r.length - 1])) c.weight = r.pop();
  if (r.length && /^\d{3,4}[*x×X%]\d{3,4}[*x×X%]\d{3,4}$/.test(r[r.length - 1])) c.dim = r.pop();
  const gi = r.findIndex((x) => /^(Electronic|Mechanical|ECU|EUP|Electric|Mechanic)$/i.test(x));
  if (gi >= 0) {
    c.gov = r[gi];
    const after = r.slice(gi + 1), before = r.slice(0, gi);
    if (after.length >= 1 && NUM.test(after[0])) c.disp = after[0];
    if (after.length >= 2) c.alt = after.slice(1).join(" ");
    // Xi lanh "4" / "V8" (lượt B hay đọc "4" thành "a"): ô xi lanh hỏng thì vẫn tách được mã động cơ trước công suất động cơ.
    if (before.length >= 3 && NUM.test(before[before.length - 2]) && before[before.length - 1].length <= 3) {
      const cy = before[before.length - 1].match(/^[Vv]?(\d{1,2})$/);
      c.cyl = cy ? (/^[Vv]/.test(before[before.length - 1]) ? "V" : "") + cy[1] : null; // nguyên văn "V8" / "6"
      c.engPrime = before[before.length - 2];
      c.engine = before.slice(0, -2).join("");
    } else c.engine = null;
  }
  return { model, raw: toks.slice(at).join(" "), cells: c };
}

// Bỏ phiếu: nhận v khi ≥ 2 lượt ra v, v qua kiểm chéo, và không lượt nào ra giá trị KHÁC cũng qua kiểm chéo.
export function vote(vals, valid, key) {
  const g = new Map();
  for (const [x, v] of vals) if (v != null && v !== "") { const k = key(v); (g.get(k) || g.set(k, { v, by: [] }).get(k)).by.push(x); }
  const list = [...g.values()], txt = list.map((e) => `${e.by.join("")}=${typeof e.v === "string" ? e.v : JSON.stringify(e.v)}`).join(" | ");
  const win = list.filter((e) => e.by.length >= 2);
  if (win.length !== 1) return { ok: false, why: `không đủ 2 lượt giống: ${txt}` };
  if (!valid(win[0].v)) return { ok: false, why: `qua 2 lượt nhưng trượt kiểm chéo: ${txt}` };
  if (list.some((e) => e !== win[0] && valid(e.v))) return { ok: false, why: `lượt khác ra giá trị khác cũng hợp lệ: ${txt}` };
  return { ok: true, v: win[0].v, by: win[0].by.join("") };
}

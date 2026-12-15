// node gmverify.mjs <wt>: MỌI dòng bảng n5001 / n5002 của genmac ↔ chữ -layout của PDF (tự viết, soát độc lập)
import fs from "node:fs"; import path from "node:path";
const WT = process.argv[2], P = "/tmp/claude-0/s/360024846181/scratchpad/pdf/";
const S = JSON.parse(fs.readFileSync(path.join(WT, "suppliers/cn/genmac.json"), "utf8"));
const cells = (r) => r.replace(/^\|/, "").split("|").map((c) => c.trim());
const lay = { 50: fs.readFileSync(P + "genmac__GENMAC_CG50Hz-Industrial.layout.txt", "utf8").split("\n"), 60: fs.readFileSync(P + "genmac__GENMAC_CG60Hz-Industrial.layout.txt", "utf8").split("\n") };
const txt = { 50: fs.readFileSync(P + "genmac__GENMAC_CG50Hz-Industrial.txt", "utf8").split("\n"), 60: fs.readFileSync(P + "genmac__GENMAC_CG60Hz-Industrial.txt", "utf8").split("\n") };
const out = []; const tally = {};
const bump = (k) => (tally[k] = (tally[k] || 0) + 1);
for (const t of S.specTables) {
  if (t.n !== 5001 && t.n !== 5002) continue;
  const f = t.n === 5001 ? 50 : 60, other = f === 50 ? 60 : 50;
  const hdr = t.header[0];
  for (const r of t.rows) {
    const c = cells(r), model = c[0];
    // vị trí cột mong đợi (theo tiêu đề bảng của PR, sẽ đối chiếu với tiêu đề -layout đã đọc bằng mắt: 50Hz LTP, PRP; 60Hz PRP kW, kVA, LTP kW, kVA)
    let exp;
    if (f === 50) exp = { ltp: c[1], prp: c[2], eng: c[3], rpm: c[4], cyl: c[5], kg: c[6] };
    else exp = { prpkw: c[1], prpkva: c[2], ltpkw: c[3], ltpkva: c[4], eng: c[5], cyl: c[6], kg: c[7] };
    const L = lay[f], Lo = lay[other];
    const mpos = L.map((l, i) => (l.includes(model) ? i : -1)).filter((i) => i >= 0);
    const tokLine = (l) => l.trim().split(/\s+/);
    const hasSeq = (l, seq) => { const tk = tokLine(l); for (let i = 0; i + seq.length <= tk.length; i++) if (seq.every((v, j) => tk[i + j] === v)) return true; return false; };
    const seqA = f === 50 ? [exp.ltp, exp.prp, exp.eng, exp.rpm] : [exp.prpkw, exp.prpkva, exp.ltpkw, exp.ltpkva, exp.eng];
    const tailB = (l) => { const tk = tokLine(l); const fi = tk.findIndex((x) => /^(diesel|gas|gpl|gpl-lpg)$/i.test(x)); return fi >= 0 && tk[fi + 1] === exp.cyl && tk[tk.length - 1] === exp.kg; };
    const W = 14; let near = 0, nearA = false, nearB = false;
    for (const p of mpos) { const win = L.slice(Math.max(0, p - W), p + W + 1); const a = win.some((l) => hasSeq(l, seqA)), b = win.some(tailB); if (a && b) near++; nearA ||= a; nearB ||= b; }
    // đếm toàn tệp (để biết tính duy nhất): dòng có đúng chuỗi A
    const glA = L.filter((l) => hasSeq(l, seqA)).length, glB = L.filter(tailB).length;
    const inOther = Lo.some((l) => l.includes(model));
    let st = near ? "OK(gần dòng model, đủ A+B)" : mpos.length && (nearA || nearB) ? "MỘT NỬA" : !mpos.length ? (inOther ? "CHỈ Ở FILE TẦN SỐ KHÁC" : "KHÔNG THẤY MODEL") : "KHÔNG KHỚP";
    if (!near && glA && glB) st = "OK-toàn-tệp(không gần model)";
    const ok = near, cand = mpos, why = [`A${nearA ? 1 : 0}B${nearB ? 1 : 0} glA${glA} glB${glB}`];
    // T0: cặp dòng trong .txt (-table): dòng model + dòng ngay dưới
    let t0 = false;
    { const T = txt[f]; for (let i = 0; i + 1 < T.length; i++) { const a = cells(T[i] || ""), b = cells(T[i + 1] || ""); if (a[0] !== model) continue;
      const okA = f === 50 ? a[1] === exp.ltp && a[2] === exp.prp && a[3] === exp.eng && a[4] === exp.rpm : a[1] === exp.prpkw && a[2] === exp.prpkva && a[3] === exp.ltpkw && a[4] === exp.ltpkva && a[5] === exp.eng;
      const okB = /^diesel$/i.test(b[0]) && b[1] === exp.cyl && b[b.length - 1] === exp.kg;
      if (okA && okB) t0 = true; } }
    // T2: mọi ô số / mã có trong ±14 dòng quanh dòng model của -layout (token nguyên)
    let t2 = false;
    const need = f === 50 ? [exp.ltp, exp.prp, exp.eng, exp.rpm, exp.cyl, exp.kg] : [exp.prpkw, exp.prpkva, exp.ltpkw, exp.ltpkva, exp.eng, exp.cyl, exp.kg];
    for (const p of mpos) { const tk = new Set(L.slice(Math.max(0, p - 14), p + 15).flatMap(tokLine)); if (need.every((v) => tk.has(v))) t2 = true; }
    // T3: số trong model ↔ PRP kVA (kVA đầu bảng 50Hz: "G250" ↔ 250; 60Hz "GU17" ↔ PRP kVA 15 / LTP 17)
    const dg = +(model.match(/(\d+)/)?.[1] || 0);
    const prpk = f === 50 ? +exp.prp : +exp.prpkva, ltpk = f === 50 ? +exp.ltp : +exp.ltpkva;
    const t3 = [prpk, ltpk, f === 60 ? +exp.prpkw : -1, f === 60 ? +exp.ltpkw : -1].includes(dg) || Math.abs(dg - prpk) / prpk < 0.1;
    bump(`${f}Hz T0(.txt cặp dòng)=${t0} T2(token gần, layout)=${t2} T3(số model khớp)=${t3}`);
    // vật lý: LTP ≥ PRP; kW ≈ 0,8 kVA
    const phys = [];
    if (f === 50 && +exp.ltp < +exp.prp) phys.push("LTP<PRP");
    if (f === 60) { if (+exp.ltpkva < +exp.prpkva) phys.push("LTPkVA<PRPkVA"); for (const [kw, kva] of [[exp.prpkw, exp.prpkva], [exp.ltpkw, exp.ltpkva]]) { const q = +kw / +kva; if (q < 0.7 || q > 0.9) phys.push(`kW/kVA=${q.toFixed(2)}`); } }
    
    bump(f + "Hz " + st); if (phys.length) bump(f + "Hz vật-lý-lạ");
    out.push([f, t.n, model, `${st} T0=${t0} T2=${t2} T3=${t3}`, cand.length, why.join(" ; "), phys.join(","), r].join("\t"));
  }
}
fs.writeFileSync(process.argv[3], out.join("\n") + "\n"); console.log(tally);

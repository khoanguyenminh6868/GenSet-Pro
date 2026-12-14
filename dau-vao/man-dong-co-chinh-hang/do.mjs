// Đo man-dong-co-chinh-hang trên MỌI động cơ: tách số hãng / NCC đúng như catEngSplit của index.html (bản sao logic,
// dùng chung hàm thuần web/spec-std.js). In: số động cơ có / không có số hãng theo từng nhóm, số nhóm không tách được,
// so trước ↔ sau (mọi chữ đang hiện phải còn), số NCC trước = hợp hãng + NCC sau.
// node do.mjs <repo> <new.json> <out.tsv>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [ROOT, DATA, OUT] = process.argv.slice(2);
await import(pathToFileURL(path.join(ROOT, "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;
const d = JSON.parse(fs.readFileSync(DATA, "utf8"));
const docs = new Map(d.docs.map((x) => [x.key, x]));
const SPECVI = {};
const num = (n) => String(n).replace(".", ",");
const shown = (c) => (c ? [...c.values.flatMap((v) => (v.written ? v.written.map((w) => w.label) : [v.label])), ...(c.layouts || []).map((l) => `bố trí ${l.vi}`)] : []);
const engGroups = Object.entries(S.GROUPS).filter(([, g]) => g.part === "engine");
const stat = {}; // nhóm → { co, khong, khongTach }
const tsv = ["key\tmodel\tnhom\tduong\tso_hang\thang\tso_ncc\tncc_truoc\tncc_sau\tmat"];
let engines = 0, anyMk = 0, lost = 0, supBad = 0, noSplit = 0, rowsTotal = 0, hiddenRows = 0, onlyHidden = 0, noneAll = 0;
for (const e of d.engines) {
  engines++;
  const row = docs.get(e.key), mk = new Set(row?.makers || []);
  // catGroups: nhóm cũ phạm vi động cơ, thay bằng nhóm bản chuẩn khi groupOf có số.
  const list = (e.specs || []).filter((g) => g.scope !== "genset").map((g) => ({ ...g }));
  for (const [name, g] of engGroups) {
    const c = S.groupOf(name, row?.fields, num, row?.unread);
    if (!c) continue;
    const ng = { key: g.catKey, std: c, sname: name, fields: Object.fromEntries(g.fields.filter((f) => row.fields[f]).map((f) => [f, row.fields[f]])), unread: row.unread || null };
    const i = list.findIndex((x) => x.key === g.catKey);
    if (i >= 0) list[i] = ng; else list.push(ng);
  }
  let has = false, hasHidden = false;
  for (const g of list) {
    rowsTotal++;
    const st = (stat[g.key] ||= { co: 0, khong: 0, khongTach: 0, coBanChuan: 0, coCu: 0 });
    let mkLabels = [], nccLabels = [], before = [], ok = true, nccIds = new Set(), mkIds = new Set(), supB = 0, supA = 0;
    if (!g.std) {
      const sp = S.makerSplitOld(g.values, mk);
      mkLabels = sp.mk.map((v) => v.value); nccLabels = sp.ncc.map((v) => v.value); before = g.values.map((v) => v.value);
      for (const v of sp.mk) v.suppliers.forEach((x) => mkIds.add(x));
      for (const v of sp.ncc) v.suppliers.forEach((x) => nccIds.add(x));
      // số NCC từng giá trị: trước = hãng + NCC sau
      for (const v of g.values) { const a = sp.mk.find((x) => x.value === v.value), b = sp.ncc.find((x) => x.value === v.value); if (v.suppliers.length !== (a ? a.suppliers.length : 0) + (b ? b.suppliers.length : 0)) supBad++; }
    } else {
      const sp = S.makerSplit(g.fields, S.GROUPS[g.sname].fields, mk);
      if (!sp) { ok = false; }
      else {
        const any = (o) => Object.keys(o).length > 0;
        const mg = any(sp.mk) ? S.groupOf(g.sname, sp.mk, num, null, { part: true }) : null, nn = any(sp.ncc) ? S.groupOf(g.sname, sp.ncc, num, g.unread, { part: true }) : null;
        mkLabels = shown(mg); nccLabels = shown(nn); before = shown(g.std);
        const after = new Set([...mkLabels, ...nccLabels]);
        if (!before.every((t) => after.has(t))) ok = false;
        for (const it of Object.values(sp.mk).flat()) (it.ids || []).forEach((x) => mkIds.add(x));
        for (const it of Object.values(sp.ncc).flat()) if (it && it.origin !== "one-source") (it.ids || []).forEach((x) => nccIds.add(x));
        // số NCC của từng mục: trước = hãng + NCC
        for (const f of S.GROUPS[g.sname].fields) for (const it of g.fields[f] || []) {
          if (!it || !it.maker || !Array.isArray(it.ids)) continue;
          const own = it.ids.filter((x) => mk.has(x)).length;
          if (own && own + (it.ids.length - own) !== it.suppliers && it.suppliers != null) supBad++;
        }
      }
    }
    if (!ok) { st.khongTach++; noSplit++; }
    const isMk = ok && mkLabels.length > 0, hidden = ok && !isMk && (row?.makerKeys || []).includes(g.key);
    if (isMk) { st.co++; has = true; } else if (hidden) { st.an = (st.an || 0) + 1; hiddenRows++; hasHidden = true; } else st.khong++;
    if (g.std) st.coBanChuan++; else st.coCu++;
    tsv.push([e.key, e.model, g.key, g.std ? "ban-chuan" : "cu", mkLabels.join(" ; "), [...mkIds].join(","), nccLabels.join(" ; "), "", nccIds.size, ok ? "" : "KHONG-TACH"].join("\t"));
  }
  if (has) anyMk++; else if (hasHidden) onlyHidden++; else noneAll++;
}
fs.writeFileSync(OUT, tsv.join("\n") + "\n");
console.log(JSON.stringify({ engines, coSoHang: anyMk, chiToHangChuaHien: onlyHidden, khongCoGiCuaHang: noneAll, dongThongSo: rowsTotal, dongToHangChuaHien: hiddenRows, khongTach: noSplit, soNccLech: supBad }, null, 1));
console.log("nhom\tco_so_hang\tto_hang_chua_hien\tkhong_co\tkhong_tach\tban_chuan\tduong_cu");
for (const [k, s] of Object.entries(stat).sort((a, b) => b[1].co + b[1].khong - a[1].co - a[1].khong)) console.log([k, s.co, s.an || 0, s.khong, s.khongTach, s.coBanChuan, s.coCu].join("\t"));

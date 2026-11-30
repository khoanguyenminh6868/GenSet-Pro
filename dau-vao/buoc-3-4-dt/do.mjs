// Do con lai buoc 3 + 4 tren MOI bang specTables (suppliers/cn). Chi doc.  node do.mjs <repo> <old.tsv> <outdir>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [REPO, OLD, OUT] = process.argv.slice(2);
const imp = (p) => import(pathToFileURL(path.join(REPO, p)).href);
const STD = await imp("suppliers/spec-standard.mjs");
const CB = await imp("suppliers/config-bot.mjs");
const CAT = globalThis.GenbidCatalog;
const S = fs.readdirSync(path.join(REPO, "suppliers/cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(REPO, "suppliers/cn", f), "utf8")));
const active = S.filter((s) => s.status !== "incomplete" && s.role !== "controller_maker");
const built = CAT.build(S.filter((s) => s.status !== "incomplete"));
const engKeys = new Set(built.engines.map((e) => e.key));
const allKeys = new Set([...built.engines, ...built.alternators].map((e) => e.key).concat(built.gensets.map((e) => e.key.split("|")[1])));

// gia tri vao ban chuan, theo bang
const captured = new Map(); // sup|table -> Set(norm text)
const dropped = new Map(); // reason -> count
const nt = (s) => String(s ?? "").normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
const capOf = (k) => { let x = captured.get(k); if (!x) captured.set(k, (x = new Set())); return x; };
STD.standardOf(S, { built, audit: (ev) => {
  if (!ev.fid || ev.drop) { if (ev.drop) dropped.set(ev.drop, (dropped.get(ev.drop) || 0) + 1); return; }
  const k = `${ev.u.supplierId}|${ev.u.table}`, c = capOf(k);
  c.add(nt(ev.sp.value)); if (ev.sp.fixed) c.add(nt(ev.sp.fixed.from));
} });
console.error("standard xong");

const notes = [];
for (const s of active) { CAT.unread([s]).forEach((x) => notes.push(x)); }
console.error("notes", notes.length);

const BLANK = /^(?:[-–—/\\*.]+|n\/?a|nil)?$/i;
const NUMERIC = (c) => /\d/.test(c) && !/[a-z]{4,}/i.test(c);
const pureNum = (s) => /^[\d\s.,:/%~≈<>≤≥+\-–()±*×xX]*$/.test(s);
const labelOk = (s) => s && s.length >= 2 && s.length <= 70 && !pureNum(s) && /[a-zA-Z㐀-鿿À-ɏ]/.test(s) && !/^https?:/.test(s);
const normLabel = (s) => String(s).normalize("NFKC").replace(/\s+/g, " ").replace(/\s*[:：]+\s*$/, "").trim().toLowerCase();
// nhan cau truc: model / cong suat / hang: bo doc rieng, khong qua specKey
const STRUCT = /model|型号|\bgen-?set\b|^机组|^engine$|^alternator$|^generator$|power|\bkva\b|\bkwe?m?\b|功率|容量|\bprime\b|stand\s*-?by|\besp\b|\bprp\b|brand|\bmake\b|品牌|manufacturer|^type$|^型$|^no\.?$|^序号$|frequency|频率|\bhz\b/i;

const tables = [], labels = new Map(), cnt = new Map();
for (const s of S) {
  const bdk = s.role === "controller_maker";
  if (s.status === "incomplete") continue;
  const nsink = [];
  const recs = bdk ? [] : [...CAT.fromSupplier(s, nsink), ...CAT.gensetsOf(s, nsink)];
  const byTable = new Map(), also = new Set(), repRows = new Set();
  for (const o of recs) {
    if (!byTable.has(o.table)) byTable.set(o.table, []);
    byTable.get(o.table).push(o);
    for (const a of o.also || []) { also.add(a.table); repRows.add(`${a.table}|${a.row}`); }
  }
  const ratingFiles = null;
  (s.specTables || []).forEach((t, ti) => {
    const rows = (t.rows || []).filter((r) => String(r).trim());
    if (!rows.length) return;
    const rs = byTable.get(ti) || [];
    const status = bdk ? "bdk" : rs.length ? "doc" : also.has(ti) ? "lap" : "zero";
    const rc = (t.rows || []).map((r) => CAT.cellsOf(r));
    const rowsWith = new Set(rs.map((o) => o.row)); const lineWith = new Set(rs.map((o) => nt(o.line)).filter(Boolean));
    let machine = 0, missing = 0, numCells = 0, takenCells = 0, dataRows = 0, engHit = 0;
    const missCodes = new Set(), missRows = [];
    const cap = captured.get(`${s.id}|${ti}`) || new Set();
    const ext = new Set(rs.flatMap((o) => (o.specs || []).flatMap((x) => [nt(x.value), nt(x.fixed?.from ?? x.value)])));
    const own = new Set();
    for (const o of rs) {
      for (const v of [o.model, o.genset, o.other]) if (v) own.add(nt(v));
      for (const p of Object.values(o.power || {})) for (const v of [p.kVA, p.kW]) if (v != null) own.add(String(v));
    }
    const taken = (c) => { const x = nt(c); if (cap.has(x) || own.has(x)) return true; const n = x.replace(/,/g, "").replace(/\s*(kva|kwe?|kw)$/, ""); if (own.has(n)) return true; if (x.length >= 2) for (const v of cap) if (v.length > x.length && v.includes(x)) return true; for (const v of own) if (x.length >= 4 && v.length >= 3 && x.includes(v)) return true; return false; };
    rc.forEach((c, ri) => {
      if (!c.filter(Boolean).length) return;
      dataRows++;
      const codes = c.filter((x) => x && CAT.isCode(x));
      const nums = c.filter((x) => x && NUMERIC(x));
      for (const x of codes) if (engKeys.has(CAT.keyOf(x))) engHit++;
      numCells += nums.length; takenCells += nums.filter(taken).length;
      if (codes.length && c.filter((x) => /^[\d.,\s/~-]+$/.test(x) && /\d/.test(x)).length >= 2) {
        machine++;
        if (!bdk && !rowsWith.has(ri) && !lineWith.has(nt(t.rows[ri])) && !repRows.has(`${ti}|${ri}`)) {
          missing++; for (const x of codes) if (!allKeys.has(CAT.keyOf(x)) && /\d/.test(x) && /[a-z]/i.test(x)) missCodes.add(CAT.keyOf(x));
          if (missRows.length < 2) missRows.push(String(t.rows[ri]).slice(0, 200));
        }
      }
    });
    const reasons = {};
    for (const x of nsink) if (x.table === ti) reasons[x.reason] = (reasons[x.reason] || 0) + 1;
    tables.push({ id: s.id, role: s.role, n: t.n, ti, title: String(t.title || "").replace(/\s+/g, " "), status, rows: dataRows, numCells, takenCells, records: rs.length, machine, missing, missCodes: [...missCodes], engHit, reasons, h: String((t.header || [])[0] || rows[0]).slice(0, 200), sample: missRows.join(" ⏎ ") || String(rows[0]).slice(0, 200) });
    if (bdk || status === "lap") return;
    // ---- nhan ----
    const put = (raw, vals, line, kind) => {
      if (!labelOk(String(raw).trim()) || CAT.isCode(String(raw).trim())) return;
      vals = vals.filter((v) => v && !BLANK.test(String(v).trim()));
      if (!vals.length) return;
      const lost = vals.filter((v) => !taken(v));
      const L = normLabel(raw);
      if (!L) return;
      const sk = CAT.specKey(String(raw).trim()) || "";
      const grp = sk ? "nhan-duoc" : STRUCT.test(L) ? "cau-truc" : "chua-nhan";
      let e = labels.get(L);
      if (!e) labels.set(L, (e = { L, raw: String(raw).trim(), sk, grp, cells: 0, lost: 0, lostRead: 0, lostZero: 0, lines: 0, sups: new Map(), row: 0, col: 0, eng: 0, ext: 0, extNoSet: 0, ex: [] }));
      // bo doc DA rut (co trong specs cua ban ghi bang nay) nhung ban chuan khong nhan
      const got = lost.filter((v) => ext.has(nt(v)));
      e.ext += got.length; if (rs.length && !rs.some((o) => o.genset || o.kind === "genset")) e.extNoSet += got.length;
      e.cells += vals.length; e.lines++; e.lost += lost.length; e[kind] += lost.length;
      if (status === "doc") e.lostRead += lost.length; else e.lostZero += lost.length;
      if (lost.length) { e.sups.set(s.id, (e.sups.get(s.id) || 0) + lost.length); if (engHit || rs.some((o) => o.kind === "engine")) e.eng += lost.length; }
      if (lost.length && e.ex.length < 4 && !e.ex.some((x) => x.id === s.id)) e.ex.push({ id: s.id, n: t.n, ti, line: String(line).replace(/\s+/g, " ").slice(0, 160) });
    };
    const isMachine = (c) => c.length >= 3 && c[0] !== undefined && c.slice(0, 3).some((x) => x && CAT.isCode(x)) && c.filter((x) => x && NUMERIC(x)).length >= 2;
    const nm = rc.filter(isMachine).length;
    if (nm && nm >= dataRows * 0.5) {
      const width = new Map(); rc.filter(isMachine).forEach((c) => width.set(c.length, (width.get(c.length) || 0) + 1));
      const W = [...width].sort((a, b) => b[1] - a[1])[0][0];
      const heads = (t.header || []).map((h) => ({ h, c: CAT.cellsOf(h) })).filter((x) => x.c.length === W);
      const data = rc.filter((c) => c.length === W && isMachine(c));
      if (!heads.length) { const k = `khong-thang|${status}`; const v = data.reduce((a, c) => a + c.filter((x) => x && NUMERIC(x) && !taken(x)).length, 0); const e = cnt.get(k) || { tables: 0, cells: 0 }; e.tables++; e.cells += v; cnt.set(k, e); return; }
      for (let i = 0; i < W; i++) {
        const hs = [...heads].reverse().find((x) => x.c[i] && labelOk(x.c[i]));
        if (!hs) continue;
        put(hs.c[i], data.map((c) => c[i]), hs.h, "col");
      }
    } else {
      rc.forEach((c, ri) => {
        if (c.length < 2 || isMachine(c)) return;
        const pair = c.length === 4 && labelOk(c[2]) && !CAT.isCode(c[2]) && c[3];
        if (pair) { put(c[0], [c[1]], t.rows[ri], "row"); put(c[2], [c[3]], t.rows[ri], "row"); }
        else put(c[0], c.slice(1), t.rows[ri], "row");
      });
    }
  });
}

// ghep ho cu
const old = fs.readFileSync(OLD, "utf8").split(/\r?\n/).filter(Boolean);
const H = old[0].split("\t"), ix = Object.fromEntries(H.map((h, i) => [h, i]));
const oldBy = new Map(), oldByTitle = new Map();
for (const l of old.slice(1)) {
  const c = l.split("\t"); const o = { ho: c[ix.ho], loai: c[ix.loai], rows: +c[ix.so_dong] };
  const base = `${c[ix.ncc]}|${c[ix.n]}`;
  oldBy.set(`${base}|${c[ix.ti]}`, { ...o, title: nt(c[ix.ten_bang]) });
  const tk = `${base}|${nt(c[ix.ten_bang])}|${o.rows}`; oldByTitle.set(tk, oldByTitle.has(tk) ? null : o);
}
for (const x of tables) {
  const base = `${x.id}|${x.n}`, a = oldBy.get(`${base}|${x.ti}`), b = oldByTitle.get(`${base}|${nt(x.title)}|${x.rows}`);
  const m = a && a.title === nt(x.title) && a.rows === x.rows ? a : b || (a && a.title === nt(x.title) ? a : null);
  x.oldHo = m ? m.ho || "" : "(mới)"; x.oldLoai = m ? m.loai : "(mới)";
  x.cat = x.status === "bdk" || x.status === "lap" ? x.status : x.status === "zero" ? "zero" : x.missing >= 3 && x.missing >= x.machine * 0.2 ? "thieu-dong" : x.numCells >= 10 && x.takenCells < x.numCells * 0.2 ? "thieu-o" : "doc";
}
const tsv = (rows) => rows.map((r) => r.map((v) => String(v ?? "").replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n") + "\n";
fs.writeFileSync(path.join(OUT, "bang.tsv"), tsv([["ncc", "vai", "n", "ti", "ho_24_11", "loai_24_11", "loai_nay", "so_dong", "o_so", "o_so_vao_chuan", "ban_ghi", "dong_may", "dong_may_khong_ra", "ma_chua_co_uoc", "o_ma_dong_co", "ly_do_ghi_chu", "ten_bang", "tieu_de_dau", "vi_du"],
  ...tables.filter((x) => x.cat !== "doc").map((x) => [x.id, x.role, x.n, x.ti, x.oldHo, x.oldLoai, x.cat, x.rows, x.numCells, x.takenCells, x.records, x.machine, x.missing, x.missCodes.length, x.engHit, Object.entries(x.reasons).map(([k, v]) => `${k}: ${v}`).join("; "), x.title, x.h, x.sample])]));
const L = [...labels.values()].filter((e) => e.lost > 0).sort((a, b) => b.lost - a.lost || a.L.localeCompare(b.L));
fs.writeFileSync(path.join(OUT, "nhan.tsv"), tsv([["nhan", "nhan_mau", "nhom", "specKey", "o_bo", "o_bo_bang_da_doc", "o_bo_bang_0_ban_ghi", "o_nhan_ngang", "o_nhan_cot", "o_tong_co_nhan", "so_ncc", "o_bang_co_dong_co", "ncc_nhieu_nhat", "vi_du_1", "vi_du_2", "vi_du_3"],
  ...L.map((e) => [e.L, e.raw, e.grp, e.sk, e.lost, e.lostRead, e.lostZero, e.row, e.col, e.cells, e.sups.size, e.eng, [...e.sups].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v}`).join(", "), ...[0, 1, 2].map((i) => e.ex[i] ? `${e.ex[i].id} n${e.ex[i].n} b${e.ex[i].ti}: ${e.ex[i].line}` : "")])]));
fs.writeFileSync(path.join(OUT, "tables.json"), JSON.stringify(tables));
fs.writeFileSync(path.join(OUT, "labels.json"), JSON.stringify(L.map((e) => ({ ...e, sups: [...e.sups] }))));

// tom tat
const agg = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); let e = m.get(k); if (!e) m.set(k, (e = { k, t: 0, sups: new Set(), rows: 0, miss: 0, codes: new Set(), num: 0, lostNum: 0, engT: 0 })); e.t++; e.sups.add(x.id); e.rows += x.rows; e.miss += x.missing; x.missCodes.forEach((c) => e.codes.add(c)); e.num += x.numCells; e.lostNum += x.numCells - x.takenCells; if (x.engHit) e.engT++; } return [...m.values()].sort((a, b) => b.t - a.t).map((e) => [e.k, e.t, e.sups.size, e.rows, e.miss, e.codes.size, e.num, e.lostNum, e.engT].join("\t")); };
const out = [];
out.push(`bang ${tables.length}; NCC co bang ${new Set(tables.map((x) => x.id)).size}`);
out.push("## loai\tbang\tncc\tdong\tdong_may_khong_ra\tma_chua_co\to_so\to_so_khong_vao\tbang_co_ma_dc", ...agg(tables, (x) => x.cat));
for (const c of ["zero", "thieu-dong", "thieu-o"]) out.push(`## ${c} theo ho 24/11`, ...agg(tables.filter((x) => x.cat === c), (x) => `${x.oldHo || "(doc binh thuong 24/11)"}`));
for (const c of ["zero", "thieu-dong"]) out.push(`## ${c} theo NCC (top 25)`, ...agg(tables.filter((x) => x.cat === c), (x) => x.id).slice(0, 25));
out.push("## chuyen loai 24/11 -> nay", ...agg(tables, (x) => `${x.oldLoai}>${x.cat}`));
out.push("## khong thang cot", ...[...cnt].map(([k, v]) => `${k}\t${v.tables}\t${v.cells}`));
const rs = new Map(); for (const x of tables) for (const [k, v] of Object.entries(x.reasons)) { const e = rs.get(k) || [0, new Set(), new Set()]; e[0] += v; e[1].add(`${x.id}|${x.ti}`); e[2].add(x.id); rs.set(k, e); }
out.push("## ghi chu cua bo doc: ly do\tmuc\tbang\tncc", ...[...rs].sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => `${k}\t${v[0]}\t${v[1].size}\t${v[2].size}`));
for (const g of ["chua-nhan", "cau-truc", "nhan-duoc"]) { const l = L.filter((e) => e.grp === g); out.push(`## nhan ${g}: ${l.length} nhan, ${l.reduce((a, e) => a + e.lost, 0)} o bo (${l.reduce((a, e) => a + e.lostRead, 0)} o bang da doc), ${new Set(l.flatMap((e) => [...e.sups.keys()])).size} NCC; nhan >=100 o: ${l.filter((e) => e.lost >= 100).length}; >=20: ${l.filter((e) => e.lost >= 20).length}`); }
out.push("## drop cua spec-standard", ...[...dropped].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}\t${v}`));
// to dau phat chua ra dinh muc
const RT = CB.sourceRatings(S.filter((s) => s.status !== "incomplete"), path.join(REPO, "suppliers/sources"));
const got = new Set(); for (const [, l] of RT.alt) for (const r of l) got.add(`${r.supplierId}|${r.n}`);
const altRows = [];
for (const s of S.filter((s) => s.role === "alternator_maker" || ["gfe-power", "wintpower"].includes(s.id))) for (const src of s.sources || []) {
  const f = path.join(REPO, "suppliers/sources", s.id, `${src.n}.md`); if (!fs.existsSync(f)) continue;
  const lines = fs.readFileSync(f, "utf8").split("\n");
  const hit = lines.filter((l) => /\bk(va|w)\b|容量|功率/i.test(l) && (l.match(/\d+(\.\d+)?/g) || []).length >= 3);
  const key = `${s.id}|${src.n}`;
  const engRec = CAT.fromSupplier(s).some((o) => o.n === src.n && o.kind === "engine");
  altRows.push({ id: s.id, n: src.n, got: got.has(key), eng: engRec, hit: hit.length, ex: (hit[0] || "").slice(0, 200) });
}
const al = altRows.filter((x) => !x.got && !x.eng && x.hit >= 2);
out.push(`## to dau phat: tep ${altRows.length}, ra dinh muc ${altRows.filter((x) => x.got).length}, khong ra nhung co >=2 dong kVA/kW >=3 so: ${al.length}`);
const am = new Map(); for (const x of al) { const e = am.get(x.id) || []; e.push(x); am.set(x.id, e); }
out.push(...[...am].sort((a, b) => b[1].length - a[1].length).map(([k, v]) => `${k}\t${v.length}\t${v.map((x) => x.n).slice(0, 12).join(",")}\t${v[0].ex}`));
fs.writeFileSync(path.join(OUT, "dau-phat.tsv"), tsv([["ncc", "n", "dong_kva_kw", "vi_du"], ...al.map((x) => [x.id, x.n, x.hit, x.ex])]));
// bdk
const bk = [];
for (const s of S.filter((s) => s.role === "controller_maker" && s.status !== "incomplete")) (s.specTables || []).forEach((t, ti) => { const r = CB.controllerSheetFacts(s, t); const n = Array.isArray(r) ? r.length : r?.size ?? (r?.facts?.length ?? Object.keys(r || {}).length); bk.push({ id: s.id, n: t.n, ti, title: t.title, rows: (t.rows || []).length, facts: n }); });
out.push(`## bdk: bang ${bk.length}, 0 dong gan model: ${bk.filter((x) => !x.facts).length}`, ...bk.filter((x) => !x.facts).map((x) => `${x.id}\t${x.n}\t${x.rows}\t${x.title}`));
fs.writeFileSync(path.join(OUT, "tom.txt"), out.join("\n"));
console.error("xong");

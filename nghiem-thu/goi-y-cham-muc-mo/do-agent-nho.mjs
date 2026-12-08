// Đo độ chuẩn của agent nhỏ chấm mục code mở (goi-y-8-cau-hinh bước 1; điều phối 08/12/2026). TỐN AGENT: chạy trên máy Khoa.
//   node do-agent-nho.mjs <worktree nhánh PR> <thư mục ra> <TBMT> [<TBMT>…] [--max 3]
// Cần: token bot như lượt thường (đọc configmatch / supplier / HSMT qua web), `claude` trong PATH. Không đăng gì lên web.
// Hai phần, mỗi gói (mỗi cỡ máy):
//  (1) ĐỐI CHỨNG: lấy tối đa --max cấu hình GỐC (không bản sao, không đầu phát code thay), mở MỌI lá agent chính đã chấm
//      (openedByCode), cho agent nhỏ chấm lại đúng đường của lượt bot (checkOpenedConfigs → mergeOpened → check), rồi so TỪNG LÁ
//      với kết quả của agent chính sau cùng phép `check`: trùng kết luận (met / not_met / unclear / confirm), lá khác, lá "chưa
//      khớp nguồn" (unverified). Ra: doi-chung.tsv + tóm tắt ở tom-tat.json.
//  (2) MỤC MỞ THẬT: chạy đúng đường lượt bot trên kết quả đã lưu (check → agent nhỏ → check), ghi MỌI lá agent nhỏ chấm của bản
//      sao / đầu phát hãng kèm câu trích, nguồn (factSrc / dòng tổ máy / BĐK) để đối chiếu tay: muc-mo.tsv.
// Kết quả agent nhỏ luôn qua `check` như agent chính: câu trích không có nguyên văn trong nguồn → unverified, không tính "đạt".
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const args = process.argv.slice(2), mi = args.indexOf("--max"), max = mi >= 0 ? Number(args.splice(mi, 2)[1]) : 3;
// --thu <configmatch.json>: THỬ script, không agent, không web (NCC = suppliers/cn của worktree, chữ HSMT = câu trích đã lưu,
// "agent nhỏ" giả trả "chưa rõ" cho mọi mục). Chỉ để kiểm đường chạy, số đo không có nghĩa.
const ti = args.indexOf("--thu"), thu = ti >= 0 ? JSON.parse(fs.readFileSync(args.splice(ti, 2)[1], "utf8")) : null;
const [repo, out, ...keys] = args;
if (!repo || !out || !keys.length) { console.error("node do-agent-nho.mjs <worktree> <thư mục ra> <TBMT>… [--max 3]"); process.exit(2); }
const CB = await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href);
fs.mkdirSync(out, { recursive: true });
const norm = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const clean = (s) => String(s ?? "").replace(/[\t\n\r]+/g, " ").slice(0, 400);
const cnDir = path.join(path.resolve(repo), "suppliers", "cn");
const suppliers = (thu ? fs.readdirSync(cnDir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(cnDir, f), "utf8"))) : (await CB.allDocs("supplier")).map((d) => d.data)).filter((s) => s && s.status !== "incomplete");
const OK = '{"type":"result","subtype":"success","is_error":false,"result":"xong"}\n';
const fakeRun = async (d) => {
  const r = JSON.parse(fs.readFileSync(path.join(d, "result.json"), "utf8"));
  for (const c of r.configs) c.checks = c.openItems.map((item) => { const q = r.requirements.find((y) => norm(y.item) === norm(item)) || {}; return { item, requirement: q.requirement || "", part: q.part || "genset", status: "unclear", offered: "", note: "thử", ...(q.parts?.length ? { parts: q.parts.map((p) => ({ item: p.item, status: "unclear", offered: "" })) } : {}) }; });
  fs.writeFileSync(path.join(d, "result.json"), JSON.stringify(r));
  return { stdout: OK, stderr: "" };
};
const io = (hsmtText) => ({ hsmtText, ...(thu ? { run: fakeRun } : {}) });
const leafList = (c) => (c.checks || []).flatMap((x) => (x.parts?.length ? x.parts.map((p) => ({ x, p, k: `${x.item}/${p.item}` })) : [{ x, p: x, k: x.item }]));
const name = (c) => `${c.engine?.model || ""} + ${c.alternator?.model || ""} + ${c.controller?.model || ""}`;
const cmpRows = [["tbmt", "co", "cau_hinh", "muc", "phan", "agent_chinh", "agent_nho", "trung", "chinh_unverified", "nho_unverified", "chinh_trich", "nho_trich", "nho_ghi_chu"].join("\t")];
const openRows = [["tbmt", "co", "cau_hinh", "loai", "muc", "phan", "trang_thai", "unverified", "offered", "trich_nguon", "factSrc", "dong_to_may", "bdk_nguon", "ghi_chu"].join("\t")];
const summary = [];
for (const key of keys) {
  const cm = thu ? thu.find((d) => d.id === key)?.data : await CB.doc("configmatch", key);
  const saved = cm?.result;
  if (!saved) { console.error(`${key}: không có configmatch`); continue; }
  const quotes = (r) => [...(r.requirements || []).map((q) => q.quote), ...(r.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
  const hsmtText = thu ? (saved.sizes || [{ result: saved }]).map((s) => quotes(s.result || {})).join("\n") : (await CB.hsmtTextOf(key)).text;
  const found = thu ? [] : await CB.sizesFor(key, cm.bidName || "").catch(() => []);
  const runs = saved.sizes ? saved.sizes.filter((s) => s.result).map((s) => ({ size: s, result: s.result })) : [{ size: null, result: saved }];
  for (const { size, result } of runs) {
    const tag = size ? `${size.label || size.kva}` : "";
    const cap = size?.cap || (found.length === 1 ? found[0].cap : null);
    const sizing = size && found.length > 1 ? { size: found.find((f) => f.kva === size.kva) || size, sizes: found } : null;
    const origin = result.originScope === "parts" ? "all" : result.origin || "all";
    const checkOf = (r) => { const o = CB.check(r, { hsmtText, suppliers, readWeb: () => null, origin, basis: r.originBasis, sized: !!size, cap }); CB.rankConfigs(o.result); return o.result; };
    // (1) Đối chứng.
    const ref = checkOf(JSON.parse(JSON.stringify(result)));
    // Lá agent chính đã chấm: không phải của code (byCode, luật nhiên liệu) và không phải mục code mở (đầu phát hãng còn mở).
    const graded = (x, p) => !x.byCode && !p.byCode && !x.fuelRule && !p.openedByCode;
    const bases = ref.configs.filter((c) => !c.ctlTwin && c.genset?.src?.kind !== "internet").slice(0, max);
    const probe = { ...JSON.parse(JSON.stringify(ref)), configs: JSON.parse(JSON.stringify(bases)) };
    for (const c of probe.configs) for (const { x, p } of leafList(c)) if (graded(x, p)) { for (const k of ["offered", "sourceQuote", "factSrc", "unverified", "hint", "conversions"]) delete p[k]; p.status = "unclear"; p.openedByCode = true; if (x !== p) x.openedByCode = true; }
    const a = await CB.checkOpenedConfigs(`${key}-dc`, probe, suppliers, cap, sizing, io(hsmtText));
    const got = a.taken ? checkOf(probe) : probe;
    let same = 0, diff = 0, nUnv = 0;
    for (const c0 of bases) {
      const c1 = got.configs.find((y) => name(y) === name(c0) && !y.ctlTwin);
      if (!c1) continue;
      const l1 = new Map(leafList(c1).map((l) => [norm(l.k), l.p]));
      for (const { x, p, k } of leafList(c0)) {
        if (!graded(x, p)) continue;
        const q = l1.get(norm(k));
        if (!q) continue;
        const ok = q.status === p.status && !!q.unverified === !!p.unverified;
        ok ? same++ : diff++;
        if (q.unverified) nUnv++;
        cmpRows.push([key, tag, name(c0), x.item, x.parts?.length ? p.item : "", p.status, q.openedByCode ? "(chưa chấm)" : q.status, ok ? "có" : "KHÁC", p.unverified ? "có" : "", q.unverified ? "có" : "", clean(p.sourceQuote), clean(q.sourceQuote), clean(q.note)].join("\t"));
      }
    }
    // (2) Mục mở thật.
    const real = checkOf(JSON.parse(JSON.stringify(result)));
    const before = real.configs.reduce((s, c) => s + (c.openCount || 0), 0);
    const b = before ? await CB.checkOpenedConfigs(`${key}-mo`, real, suppliers, cap, sizing, io(hsmtText)) : { taken: 0 };
    const after = b.taken ? checkOf(real) : real;
    for (const c of after.configs) for (const { x, p, k } of leafList(c)) {
      if (!p.openChecked && !x.openChecked) continue;
      openRows.push([key, tag, name(c), c.ctlTwin ? "bản sao BĐK" : "đầu phát hãng", x.item, x.parts?.length ? p.item : "", p.status, p.unverified ? "có" : "", clean(p.offered), clean(p.sourceQuote), p.factSrc ? `${p.factSrc.supplierId} [${p.factSrc.n}] ${clean(p.factSrc.line)}` : "", c.genset?.src ? `${c.genset.src.supplierId} [${c.genset.src.n}] ${clean(c.genset.src.line)}` : "", c.controller?.src ? `${c.controller.src.kind} ${c.controller.src.supplierId} [${c.controller.src.n ?? ""}]` : "", clean(p.note)].join("\t"));
    }
    const s = { key, size: tag, doiChung: { configs: bases.length, taken: a.taken, error: a.error || "", same, diff, unverified: nUnv, rate: same + diff ? +(same / (same + diff)).toFixed(3) : null },
      mucMo: { before, taken: b.taken, error: b.error || "", after: after.configs.reduce((t, c) => t + (c.openCount || 0), 0) } };
    summary.push(s);
    console.log(JSON.stringify(s));
  }
}
fs.writeFileSync(path.join(out, "doi-chung.tsv"), cmpRows.join("\n") + "\n");
fs.writeFileSync(path.join(out, "muc-mo.tsv"), openRows.join("\n") + "\n");
const tot = summary.reduce((t, s) => ({ same: t.same + s.doiChung.same, diff: t.diff + s.doiChung.diff }), { same: 0, diff: 0 });
fs.writeFileSync(path.join(out, "tom-tat.json"), JSON.stringify({ at: new Date().toISOString(), repo: path.resolve(repo), max, tong: { ...tot, rate: tot.same + tot.diff ? +(tot.same / (tot.same + tot.diff)).toFixed(3) : null }, runs: summary }, null, 1));
console.log(`Đối chứng: trùng ${tot.same} / ${tot.same + tot.diff} lá. Tệp ở ${out}`);

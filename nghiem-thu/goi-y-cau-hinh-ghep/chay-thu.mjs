// Chạy thử TRỌN lượt Gợi ý (prep → agent → check) có / không cấu hình ghép, KHÔNG đăng gì lên web. TỐN AGENT: máy Khoa.
//   node chay-thu.mjs <worktree nhánh PR> <thư mục ra> <TBMT>[:<cỡ thứ mấy>] … [--chi-bat]
// Mỗi gói (cỡ): lượt A cờ GENBID_COMPOSED tắt (y main), lượt B cờ bật; ghi thời gian prep / agent / check, số cấu hình (agent / ghép),
// số "không đạt" / "chưa rõ" mỗi cấu hình (scoreOf), và câu trích của cấu hình ghép chưa khớp nguồn. --chi-bat: chỉ lượt B.
// Đọc web bằng token bot như lượt thường (analysis, HSMT, NCC). Kết quả: <ra>/<TBMT>-<cỡ>-<A|B>/ (thư mục lượt) + tom-tat.json.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const args = process.argv.slice(2), onlyOn = args.includes("--chi-bat");
const [repo, out, ...items] = args.filter((a) => a !== "--chi-bat");
if (!repo || !out || !items.length) { console.error("node chay-thu.mjs <worktree> <thư mục ra> <TBMT>[:cỡ] … [--chi-bat]"); process.exit(2); }
const CB = await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href);
fs.mkdirSync(out, { recursive: true });
const suppliers = (await CB.allDocs("supplier")).map((d) => d.data);
const summary = [];
for (const it of items) {
  const [key, sz] = it.split(":");
  const an = await CB.doc("analysis", key).catch(() => null), bidName = an?.result?.keyInfo?.bidName || "";
  const sizes = sz ? await CB.sizesFor(key, bidName) : [], size = sz ? sizes[Number(sz) - 1] : null;
  for (const on of onlyOn ? [true] : [false, true]) {
    if (on) process.env.GENBID_COMPOSED = "1"; else delete process.env.GENBID_COMPOSED;
    const dir = path.resolve(out, `${key}-${sz || 1}-${on ? "B" : "A"}`);
    fs.rmSync(dir, { recursive: true, force: true });
    const t0 = Date.now();
    const info = await CB.prep(key, dir, { bidName, origin: "all" }, suppliers, size ? { size, sizes } : null);
    const t1 = Date.now();
    const r = await CB.runClaude(dir, CB.agentInput(dir), "config");
    fs.writeFileSync(path.join(dir, "agent.log"), `${r.stdout || ""}\n${r.stderr || ""}`, "utf8");
    const t2 = Date.now();
    let res = null, problems = [];
    try { ({ result: res, problems } = CB.checkDir(dir, suppliers, [], info.origin)); } catch (e) { problems = [`check lỗi: ${e.message}`]; }
    const t3 = Date.now();
    if (res) fs.writeFileSync(path.join(dir, "result.checked.json"), JSON.stringify(res, null, 1));
    const cfgs = res?.configs || [];
    const s = { key, size: size?.label || "", composedOn: on, giay: { prep: (t1 - t0) / 1000, agent: (t2 - t1) / 1000, check: (t3 - t2) / 1000 },
      composedBuilt: fs.existsSync(path.join(dir, "composed.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "composed.json"), "utf8")).length : 0,
      configs: cfgs.map((c) => ({ rank: c.rank, composed: !!c.composed, name: [c.engine?.model, c.alternator?.model, c.controller?.model].filter(Boolean).join(" + "), score: CB.scoreOf(c, res.requirements).join(","), checks: (c.checks || []).length })),
      problems: problems.length, composedProblems: problems.filter((p) => cfgs.some((c) => c.composed && p.startsWith(`#${c.rank}`))) };
    summary.push(s);
    console.log(JSON.stringify(s));
  }
}
fs.writeFileSync(path.join(out, "tom-tat.json"), JSON.stringify(summary, null, 1));

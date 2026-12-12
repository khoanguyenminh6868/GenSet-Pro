// Đột biến từng phần của #1522 trong worktree phụ: áp, chạy test s1s4 (+c1c2, g1b), hoàn lại.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
const R = "/home/user/wt-1522m/";
const G = "suppliers/ocr-sheets-gate.mjs", RUN = "suppliers/ocr-sheets-run.mjs", WF = ".github/workflows/sheets-ocr.yml";
const M = [
  ["S1 ghi _gate TRƯỚC tệp chặn (thứ tự cũ)", G, (s) => {
    const a = "  writeJsonAtomic(path.join(dir, gateName), { run, at: new Date().toISOString(), ids: recs.map((x) => x.id), ...g });\n";
    if (!s.includes(a)) throw new Error("S1 anchor");
    s = s.replace(a, "");
    return s.replace("  if (g.stop.length) dung(g.stop, { review: g.review.length, broken });", a + "  if (g.stop.length) dung(g.stop, { review: g.review.length, broken });");
  }],
  ["S2a bỏ dừng theo nhóm (GROUP_MIN_SHEETS = 9999)", G, (s) => s.replace("GROUP_MIN_SHEETS = 8,", "GROUP_MIN_SHEETS = 9999,")],
  ["S2b bỏ chặn 3σ của nhóm", G, (s) => s.replace("Math.max(GROUP_SHARE * expect, 3 * sd)", "GROUP_SHARE * expect")],
  ["S2d GROUP_SHARE trả về 0,5", G, (s) => s.replace("GROUP_SHARE = 0.8", "GROUP_SHARE = 0.5")],
  ["S2e GROUP_SHARE 1,0 (chỉ dừng khi mất > 100 %: không bao giờ)", G, (s) => s.replace("GROUP_SHARE = 0.8", "GROUP_SHARE = 1")],
  ["S2f GROUP_SHARE 0,7", G, (s) => s.replace("GROUP_SHARE = 0.8", "GROUP_SHARE = 0.7")],
  ["S2g GROUP_SHARE 0,9", G, (s) => s.replace("GROUP_SHARE = 0.8", "GROUP_SHARE = 0.9")],
  ["S2c không đẩy lý do dừng theo nhóm vào stop", G, (s) => s.replace('if (G.verdict === "dừng")\n    stop.push', 'if (false)\n    stop.push')],
  ["S3a bỏ ghi -2 / -3 (ghi đè _gate cũ)", G, (s) => s.replace("for (let i = 2; fs.existsSync(path.join(dir, gateName)); i++) gateName = `_gate-${run}-${i}.json`;", "")],
  ["S3b workflow --run lại github.run_id", WF, (s) => s.replace('--run "$RUN"', '--run "${{ github.run_id }}"')],
  ["S3c workflow bỏ RUN có run_attempt", WF, (s) => s.replace("RUN: ${{ github.run_id }}-${{ github.run_attempt }}", "RUN: ${{ github.run_id }}")],
  ["S4a runner xoá .part SAU kiểm tệp chặn", RUN, (s) => {
    const l = 'for (const f of fs.readdirSync(out)) if (f.endsWith(".part")) fs.rmSync(path.join(out, f));\n';
    if (!s.includes(l)) throw new Error("S4 anchor");
    return s.replace(l, "").replace("if (T.gate) {", l + "if (T.gate) {");
  }],
  ["S4b workflow bỏ find -delete .part", WF, (s) => s.replace(`          find "ocr-data/$NCC" -name '*.part' -delete\n`, "")],
];
const orig = {};
const test = () => { const r = spawnSync(process.execPath, ["--test", "suppliers/ocr-sheets-s1s4.test.mjs", "suppliers/ocr-sheets-c1c2.test.mjs", "suppliers/ocr-sheets-g1b.test.mjs", "suppliers/ocr-sheets.test.mjs"], { cwd: R, encoding: "utf8" }); const f = (r.stdout.match(/^# fail (\d+)/m) || [])[1], fails = [...r.stdout.matchAll(/^not ok \d+ - (.*)$/gm)].map((x) => x[1].slice(0, 70)); return { fail: +f, fails }; };
console.log("nguyên bản:", JSON.stringify(test()));
for (const [name, file, fn] of M) {
  orig[file] ??= fs.readFileSync(R + file, "utf8");
  let out;
  try { out = fn(orig[file]); } catch (e) { console.log(name, "→ KHÔNG ÁP ĐƯỢC", e.message); continue; }
  if (out === orig[file]) { console.log(name, "→ KHÔNG ĐỔI GÌ (mốc không khớp)"); continue; }
  fs.writeFileSync(R + file, out);
  const t = test();
  fs.writeFileSync(R + file, orig[file]);
  console.log(name, "→", t.fail > 0 ? "ĐỎ" : "XANH (!!)", JSON.stringify(t.fails));
}

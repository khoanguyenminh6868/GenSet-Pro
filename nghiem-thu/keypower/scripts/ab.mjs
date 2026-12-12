// So thứ tự cũ ↔ mới trên trang thật, cùng ngân sách 40 trang, hồ sơ trong thư mục tạm (không đụng repo).
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const S = "C:/Users/Khoa/AppData/Local/Temp/claude/s/704924207444/scratchpad/kp", R = "C:/Projects/GenSet Pro/wt-crawl-luot/suppliers";
const cn = fs.readdirSync(R + "/cn").map((f) => JSON.parse(fs.readFileSync(R + "/cn/" + f)));
const many = cn.filter((r) => r.website && r.id !== "keypower" && (r.sources || []).filter((s) => s.n > 100 && s.n < 1000).length >= 15).map((r) => r.id);
const ids = many.filter((_, i) => i % Math.ceil(many.length / 10) === 0).slice(0, 10); console.log(many.length, ids.join(" "));
for (const [k, src] of [["old", S + "/old-crawl.mjs"], ["new", R + "/crawl-specs.mjs"]]) {
  const d = `${S}/ab-${k}`; fs.rmSync(d, { recursive: true, force: true }); for (const x of ["cn", "specs", "sources"]) fs.mkdirSync(`${d}/${x}`, { recursive: true });
  fs.copyFileSync(src, d + "/crawl-specs.mjs"); for (const id of ids) fs.copyFileSync(`${R}/cn/${id}.json`, `${d}/cn/${id}.json`);
  console.log(k, "\n" + execFileSync(process.execPath, [d + "/crawl-specs.mjs", ...ids, "--max", "40"], { encoding: "utf8", env: { ...process.env, CRAWL_SUPPLIER_MIN: "8" } }));
}

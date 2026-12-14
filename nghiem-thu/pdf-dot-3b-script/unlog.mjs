// node unlog.mjs <log.txt> <outdir> — lấy ảnh PNG (base64) giữa "=== IMG <nhãn>" và "=== END" của log job.
import fs from "node:fs";
import path from "node:path";
const [, , f, out] = process.argv;
fs.mkdirSync(out, { recursive: true });
let cur = null, buf = [];
for (const raw of fs.readFileSync(f, "utf8").split("\n")) {
  const l = raw.replace(/^\S+Z /, "").trimEnd();
  const m = l.match(/^=== IMG (\S+)/);
  if (m) { cur = m[1]; buf = []; continue; }
  if (cur && l.startsWith("=== END")) { fs.writeFileSync(path.join(out, cur + ".png"), Buffer.from(buf.join(""), "base64")); cur = null; continue; }
  if (cur) buf.push(l);
}
console.log(fs.readdirSync(out).length, "ảnh");

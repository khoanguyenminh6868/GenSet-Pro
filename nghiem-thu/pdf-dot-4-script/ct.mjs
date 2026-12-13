// node ct.mjs <wt> <id> [--dry] — chạy suppliers/catalog-text.mjs của cây <wt> (nạp web/catalog.js trước), chữ ở nhánh tải
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id, ...rest] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const f = path.join(wt, "suppliers", "catalog-text.mjs");
process.argv = [process.argv[0], f, id, "--text", `/home/user/wt-tai/pdf-dot-4/text/${id}`, "--accessed", "2026-12-13", "--log", `/tmp/claude-0/s/710776586862/scratchpad/${id}-ct.json`, ...rest];
await import(pathToFileURL(f).href);

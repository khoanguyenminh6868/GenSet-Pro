// Soát #1655-#1658: nạp hai bên + records (dùng spec-diff.mjs của worktree).
import path from "node:path";
import { pathToFileURL } from "node:url";
export const SC = "/tmp/claude-0/s/888779305525/scratchpad";
export async function load(dirName) {
  const dir = path.join(SC, dirName);
  const sd = await import(pathToFileURL(path.join(SC, "w1656", "suppliers", "spec-diff.mjs")).href);
  const side = sd.loadSide(dir);
  return { ...side, records: () => sd.records(side), gensetRecords: () => sd.gensetRecords(side), sd };
}

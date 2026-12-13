// node from.mjs <worktree> <id> <links.tsv> → url \t from (the product page a stored source of the same URL names; else the URL)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const [, , wt, id, links] = process.argv;
const from = new Map();
let names = [];
try { names = execFileSync("git", ["-C", wt, "ls-tree", "--name-only", `HEAD:suppliers/sources/${id}`]).toString().split("\n").filter(Boolean); } catch {}
for (const f of names) {
  const t = execFileSync("git", ["-C", wt, "show", `HEAD:suppliers/sources/${id}/${f}`]).toString();
  const u = (t.match(/^URL: (.+)$/m) || [])[1], fr = (t.match(/^From: (.+)$/m) || [])[1];
  if (u && fr) from.set(u.trim(), fr.trim());
}
for (const l of fs.readFileSync(links, "utf8").split(/\r?\n/).filter(Boolean)) { const u = l.split("\t")[0]; console.log(`${u}\t${from.get(u) || u}`); }

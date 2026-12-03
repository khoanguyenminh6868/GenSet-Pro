// node size.mjs <repo> <ctl.json>: cỡ thêm (byte JSON, rowOf slim) nếu tải 13 trường mới cùng lượt.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, ctlJson] = process.argv.slice(2);
const { rowOf } = await import(pathToFileURL(path.join(repo, "web", "api", "specstd.js")).href);
const { docs } = JSON.parse(fs.readFileSync(ctlJson, "utf8"));
const F = ["protections","alarms","prot_overcurrent","prot_earth_fault","prot_reverse_power","prot_mains_decoupling","emergency_stop","display","languages","event_log","io","max_sets","ul"];
const wire = docs.map((d) => rowOf({ id: `controller:${d.key}`, hash: "h", model: d.model, make: d.brand, ...Object.fromEntries(F.map((f) => [`f_${f}`, d.f[f] ?? null])) }, F, false, false, false));
const base = docs.map((d) => rowOf({ id: `controller:${d.key}`, hash: "h", model: d.model, make: d.brand }, F, false, false, false));
const a = Buffer.byteLength(JSON.stringify(wire)), b = Buffer.byteLength(JSON.stringify(base));
console.log("cả 13 trường", a, "byte; khung rỗng", b, "; thêm", a - b);

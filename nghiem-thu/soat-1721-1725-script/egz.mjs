import fs from "node:fs";import path from "node:path";import zlib from "node:zlib";import { pathToFileURL } from "node:url";
const API = await import(pathToFileURL(path.resolve("wB", "web/api/specstd.js")).href);
const get=(f)=>JSON.parse(fs.readFileSync(f,"utf8")).filter(d=>d.part==="engine");
const A=get("dM.json"),B=get("dB.json");const ha=new Map(A.map(d=>[d.id,d.hash]));
const mk=(d)=>JSON.stringify(API.partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, "engine", d.key));
const chg=B.filter(d=>ha.get(d.id)!==d.hash).map(mk).join("\n");const all=B.map(mk).join("\n");
console.log("changed raw",chg.length,"gz",zlib.gzipSync(chg).length,"| all raw",all.length,"gz",zlib.gzipSync(all).length);

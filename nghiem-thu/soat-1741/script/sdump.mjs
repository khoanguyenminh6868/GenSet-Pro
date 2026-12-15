import fs from "node:fs";
import { docs } from "./load.mjs";
const rows=[...docs.values()].map(d=>({id:d.id,key:d.key,hash:d.hash||"h",model:d.model,make:d.make,makers:d.makers||[],makerKeys:d.makerKeys||[],unread:d.unread||null,fields:d.fields}));
fs.writeFileSync("specstd-engine.json", JSON.stringify(rows)); console.log("ok",rows.length, Object.keys([...docs.values()][0]).join(","));

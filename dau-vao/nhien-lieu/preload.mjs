import fs from "node:fs";
if (process.env.GENBID_FUELTAB) globalThis.__FUELTAB = JSON.parse(fs.readFileSync(process.env.GENBID_FUELTAB, "utf8"));

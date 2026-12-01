import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
export const REPO = process.env.REPO || "/home/user/GenSet-Pro";
await import(pathToFileURL(path.join(REPO, "suppliers/spec-standard.mjs")).href);
export const CAT = globalThis.GenbidCatalog;
export const S = fs.readdirSync(path.join(REPO, "suppliers/cn")).filter(f=>f.endsWith(".json")).sort().map(f=>JSON.parse(fs.readFileSync(path.join(REPO,"suppliers/cn",f),"utf8")));
export const norm=(c)=>String(c ?? "").normalize("NFKC").replace(/\s+/g," ").trim();
export const nl=(c)=>norm(c).replace(/\s*[:：]+\s*$/,"").toLowerCase();
// nhãn loại nhiên liệu (không phải tiêu hao / bồn / hệ thống / mức)
export const TYPELAB = /^(?:(?:the\s+)?fuel(?:\s*(?:type|kind|used|grade|spec\w*|name|source|\(type\)))?|type\s*of\s*fuel|fuel\s*type\s*\/\s*\w+|燃料(?:种类|类型|类别|名称|规格)?|燃油(?:种类|类型|规格|牌号|标号|等级|规格、等级)|燃气(?:种类|类型)|燃气机类型|燃料\s*fuel|nhiên liệu|loại nhiên liệu|combustible|combustibile|carburant|carburante|brennstoff|kraftstoff(?:art)?|bahan bakar|jenis bahan bakar)$/i;
// giá trị -> loại
export function kindsOf(v){
  const t=norm(v); const r=new Set();
  if(/diesel|柴油|gasoil|gasóleo|gasolio|gazole|\bdo\b|hvo|lig(ht)?\s*oil|轻柴|0#|-10#|-35#/i.test(t)) r.add("diesel");
  if(/gasoline|\bpetrol\b|汽油|xăng|benzina|gasolina|\bunleaded\b/i.test(t)) r.add("gasoline");
  if(/\blpg\b|液化气|液化石油气|\bgpl\b|\bpropane\b|丙烷/i.test(t)) r.add("lpg");
  if(/natural[\s-]*gas|天然气|\bcng\b|\blng\b|(?<![\p{L}\p{N}_])ng(?![\p{L}\p{N}_])|methane|metano|燃气|煤层气|oil[\s-]*field\s*gas|associated\s*gas|asociated\s*gas|syngas|coal\s*gas|\bgas\b/iu.test(t)) r.add("gas");
  if(/bio-?gas|沼气|biomass\s*gas|生物质|landfill|bio-?methane/i.test(t)) r.add("biogas");
  if(/\bhfo\b|heavy\s*fuel|fuel\s*oil|\bmdo\b|\bldo\b|380\s*cst|180\s*cst|重油/i.test(t)) r.add("hfo");
  if(/dual[\s-]*fuel|bi-?fuel|双燃料|两用燃料|dual-?fuel/i.test(t)) r.add("dualfuel");
  if(/hydrogen|氢|ammonia|methanol|甲醇|ethanol/i.test(t)) r.add("other");
  return [...r];
}
export const cellsOf=(l)=>CAT.cellsOf(l);

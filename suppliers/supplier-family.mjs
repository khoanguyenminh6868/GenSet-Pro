// Họ hãng (maker family) của một hãng / model được nêu trong chữ: tách khỏi web/bidprice.js (Khoa 01/12/2026 "Sao ko fix?")
// để dấu phiên bản của bản chuẩn (READERS, web/spec-std.js) chỉ chứa tệp nhỏ này chứ không chứa cả tệp tính giá.
// Trang web KHÔNG gọi hàm này (web/bidprice.js không còn familyOf); chỉ bot / script ở suppliers/ dùng.
//
// The maker family of a make or model named in a text: a genset maker's alternators and controllers carry its own
// brand or one of its group (Stamford / AvK and PowerCommand are Cummins; Perkins, FG Wilson, Olympian and EMCP are
// Caterpillar; SDMO and Decision-Maker are Kohler / Rehlko). null when no make is named.
// Cần globalThis.GenbidCatalog (web/catalog.js, ENGINE_BRANDS / ALT_BRANDS) đã nạp, như config-bot.mjs vẫn nạp.
export const FAMILY = [
  ["Cummins", /cummins|stamford|\bavk\b|power\s*command|\bDCEC\b|\bCCEC\b|康明斯|斯坦福/i], ["Caterpillar", /caterpillar|\bcat\b|perkins|fg\s*wilson|olympian|\bemcp\b|卡特|珀金斯/i],
  ["Kohler", /kohler|rehlko|\bsdmo\b|decision[\s-]*maker|^\s*APM\s?\d{3}|^\s*KH\d{4,5}|科勒/i], ["MTU", /\bmtu\b|rolls[\s-]*royce/i], ["Mitsubishi", /mitsubishi|三菱/i],
  ["Denyo", /denyo/i], ["Doosan", /doosan|斗山/i], ["Volvo Penta", /volvo/i], ["Weichai", /weichai|潍柴/i], ["Yuchai", /yuchai|玉柴/i],
  ["SDEC", /\bsdec\b|shangchai|上柴/i], ["Leroy-Somer", /leroy[\s-]*somer|\bleroy\b/i], ["Mecc Alte", /mecc[\s-]*alte|meccalte/i],
  ["Marathon", /marathon/i], ["Engga", /engga/i], ["Nianfeng", /nianfeng|^\s*NFS?\d/i], ["Bobig", /bobig|^\s*BW-?\d/i], ["Jet-Power", /jet[\s-]*power|^\s*JET\d/i],
  ["Wintpower", /wintpower|^\s*WT\d/i], ["Deep Sea", /deep\s*-?sea|\bDSE\s?\d/i], ["SmartGen", /smart\s*gen|\bHGM\s?\d/i], ["ComAp", /comap|inteli\s?(lite|gen|sys|compact)|\b(AMF|MRS)\s?\d/i],
  ["DEIF", /\bdeif\b/i], ["Datakom", /datakom|\bDKG/i], ["Woodward", /woodward|easy\s?gen/i], ["Harsen", /harsen/i], ["Mebay", /mebay/i], ["Lixise", /lixise/i], ["Emko", /emko/i],
];
export const familyOf = (...texts) => {
  for (const t of texts) { const s = String(t || ""); if (!s.trim()) continue; const f = FAMILY.find(([, re]) => re.test(s)); if (f) return f[0]; }
  const C = globalThis.GenbidCatalog, s = texts.join(" ");
  const b = C && [...C.ENGINE_BRANDS, ...C.ALT_BRANDS].find(([re]) => re.test(s));
  return b ? b[1] : null;
};
export default { FAMILY, familyOf };

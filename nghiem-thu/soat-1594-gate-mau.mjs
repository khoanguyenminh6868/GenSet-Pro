// Mẫu chốt nhỏ nhất (đề xuất, không nằm trong PR): kvas chỉ lấy ở dòng nói máy phát điện, hoặc dòng nằm ≤ 3 dòng sau dòng nói máy phát
// mà giữa chừng không có dòng nói thiết bị khác.
const GEN = /m[áa]y\s*ph[áa]t|\bmp[đd]\b|t[ổo]\s*m[áa]y|genset|diesel|đi[ệe]n\s*gen/i;
const OTHER = /m[áa]y\s*(h[àa]n|c[ắa]t|bi[ếe]n\s*[áa]p|b[ơo]m|n[éeẻ]n|đi[ềe]u\s*h[òo]a|x[úu]c|ủi|c[ẩa]u|ti[ệe]n|khoan|nén)|bi[ếe]n\s*[áa]p|thang\s*m[áa]y|đi[ềe]u\s*h[òo]a|\bUPS\b|m[áa]y\s*thi\s*c[ôo]ng/i;
const POW = /(\d+(?:[.,]\d+)?)\s*(kva|kw|mva)\b/gi;
export function genKvas(text) {
  const lines = String(text).split(/\r?\n/), out = []; let ctx = -99;
  lines.forEach((l, i) => {
    if (OTHER.test(l) && !GEN.test(l)) ctx = -99;
    else if (GEN.test(l)) ctx = i;
    if (i - ctx <= 3) for (const m of l.matchAll(POW)) out.push(m[0]);
  });
  return out;
}
const t = ["Máy hàn 23 kW", "Máy cắt thép 5 kW", "Máy biến áp 250 kVA", "Máy phát điện diesel", "Công suất liên tục: 500 kVA", "Bảo hành 24 tháng", "Thiết bị khác", "x", "y", "Động cơ 400 kW"].join("\n");
console.log(genKvas(t));

// Kiểm chữ bị cắt / đè / cuộn ngang trong một vùng của trang (loc-dong-co-cs, Khoa 15/12/2026 "tránh các ô bị mất chữ").
// clipReport(page, sel, { allOptions }) → [{ what, id, text, need, have }] (mảng rỗng = không có chữ nào bị cắt):
// - vùng và trang không cuộn ngang (scrollWidth ≤ clientWidth);
// - nhãn, chữ, nút: scrollWidth ≤ clientWidth (chữ tràn khỏi chính nó);
// - ô nhập: chữ đang có (giá trị, hoặc chữ gợi ý khi trống) vừa phần trong của ô;
// - ô chọn: chữ của lựa chọn đang chọn (allOptions: của MỌI lựa chọn, lần lượt chọn từng cái như người dùng, kể cả fitSel trên điện
//   thoại) vừa ô: đo bằng một ô chọn tạm cùng phông / lề, rộng tự nhiên, chỉ một lựa chọn (đúng bề rộng trình duyệt cần để hiện hết chữ);
// - mỗi phần tử nằm trọn trong khung cha có overflow ẩn (.gspow) và trong vùng; hai ô cạnh nhau không đè nhau.
export async function clipReport(page, sel, { allOptions = false } = {}) {
  return page.evaluate(async ({ sel, allOptions }) => {
    const root = document.querySelector(sel), out = [];
    if (!root) return [{ what: "không thấy vùng", id: sel }];
    const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
    const name = (el) => el.id || el.getAttribute("aria-label") || el.className || el.tagName;
    const de = document.documentElement;
    if (de.scrollWidth > de.clientWidth + 1) out.push({ what: "trang cuộn ngang", id: "html", need: de.scrollWidth, have: de.clientWidth });
    if (root.scrollWidth > root.clientWidth + 1) out.push({ what: "vùng cuộn ngang", id: sel, need: root.scrollWidth, have: root.clientWidth });
    const rb = root.getBoundingClientRect();
    // Bề rộng ô chọn cần để hiện hết chữ của một lựa chọn: ô tạm cùng kiểu, rộng tự nhiên.
    const probe = document.createElement("select");
    probe.style.cssText = "position:absolute;left:-9999px;top:0;width:auto!important;min-width:0!important;max-width:none!important;flex:none!important";
    document.body.appendChild(probe);
    const needOf = (s, text) => {
      const cs = getComputedStyle(s);
      for (const p of ["font", "fontFamily", "fontSize", "fontWeight", "letterSpacing", "paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth", "boxSizing", "appearance", "backgroundImage", "backgroundPosition", "backgroundSize", "backgroundRepeat"]) probe.style[p] = cs[p];
      probe.innerHTML = ""; probe.appendChild(new Option(text, "x"));
      return probe.getBoundingClientRect().width;
    };
    const canvas = document.createElement("canvas").getContext("2d");
    const textW = (el, t) => { const cs = getComputedStyle(el); canvas.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return canvas.measureText(t).width; };
    const els = [...root.querySelectorAll("*")].filter(vis);
    for (const el of els) {
      const tag = el.tagName;
      if (tag === "OPTION") continue;
      if (tag === "SELECT") {
        const opts = allOptions ? [...el.options] : [el.selectedOptions[0]].filter(Boolean), keep = el.value;
        for (const o of opts) {
          if (allOptions && el.value !== o.value) { el.value = o.value; el.dispatchEvent(new Event("change", { bubbles: true })); }
          const s = document.getElementById(el.id) || el; // trang có thể vẽ lại ô sau khi đổi
          const have = s.getBoundingClientRect().width, need = needOf(s, o.text);
          if (need > have + 0.5) out.push({ what: "lựa chọn bị cắt", id: name(s), text: o.text, need: Math.ceil(need), have: Math.floor(have) });
          // Ô rộng ra theo chữ (fitSel) mà làm vùng / trang cuộn ngang, hay ô ra ngoài vùng: cũng là chữ không thấy hết.
          const sr = s.getBoundingClientRect(), rr = root.getBoundingClientRect();
          if (root.scrollWidth > root.clientWidth + 1 || de.scrollWidth > de.clientWidth + 1 || sr.right > rr.right + 1 || sr.left < rr.left - 1) out.push({ what: "lựa chọn làm tràn hàng", id: name(s), text: o.text, need: Math.ceil(sr.width), have: Math.floor(root.clientWidth) });
        }
        if (allOptions && el.value !== keep) { el.value = keep; el.dispatchEvent(new Event("change", { bubbles: true })); }
        continue;
      }
      if (tag === "INPUT") {
        const cs = getComputedStyle(el), t = el.value || el.placeholder || "";
        const inner = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        if (t && textW(el, t) > inner + 0.5) out.push({ what: "chữ ô nhập bị cắt", id: name(el), text: t, need: Math.ceil(textW(el, t)), have: Math.floor(inner) });
      } else if (el.childElementCount === 0 && el.textContent.trim()) {
        if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline") out.push({ what: "chữ bị cắt", id: name(el), text: el.textContent.trim(), need: el.scrollWidth, have: el.clientWidth });
        else if (getComputedStyle(el).display === "inline") { /* chữ trong dòng: xét khung cha */ }
      }
      // Nằm trọn trong khung cha có overflow ẩn, và trong vùng.
      const r = el.getBoundingClientRect();
      for (let p = el.parentElement; p && p !== root.parentElement; p = p.parentElement) {
        const ov = getComputedStyle(p).overflowX;
        if (p === root || ov === "hidden" || ov === "clip") {
          const pr = p.getBoundingClientRect();
          if (r.left < pr.left - 1 || r.right > pr.right + 1) out.push({ what: "tràn khỏi khung", id: name(el), text: (el.textContent || el.value || "").trim().slice(0, 60), need: Math.ceil(r.right - r.left), have: Math.floor(pr.right - Math.max(r.left, pr.left)), box: name(p) });
          break;
        }
      }
      if (r.right > rb.right + 1 || r.left < rb.left - 1) out.push({ what: "ra ngoài vùng", id: name(el), need: Math.ceil(r.right), have: Math.floor(rb.right) });
    }
    // Theo chiều dọc: phần tử (hoặc khung cuộn gần nhất chứa nó) không bị khung cha overflow ẩn che mất — phải cuộn tới được.
    const vClip = (el) => {
      let box = el;
      for (let p = el.parentElement; p; p = p.parentElement) {
        const ov = getComputedStyle(p).overflowY;
        if (ov === "auto" || ov === "scroll") { box = p; continue; }
        if (ov === "hidden" || ov === "clip") {
          const r = box.getBoundingClientRect(), pr = p.getBoundingClientRect();
          if (r.top < pr.top - 1 || r.bottom > pr.bottom + 1) return name(p);
        }
      }
      return null;
    };
    for (const el of els) if (el.childElementCount === 0 || ["INPUT", "SELECT", "BUTTON", "LABEL"].includes(el.tagName)) { const c = vClip(el); if (c) { out.push({ what: "bị che theo chiều dọc", id: name(el), box: c }); break; } }
    // Hai ô (con trực tiếp của lưới / hàng lọc) không đè nhau; các phần trong một khung (.gspow: nhãn, ô số, ô chọn) cũng vậy.
    const grids = [...root.querySelectorAll(".gsfilt, .suprow, .gspow")].filter(vis);
    for (const g of grids) {
      const kids = [...g.children].filter(vis).map((k) => [k, k.getBoundingClientRect()]);
      for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        const [a, ra] = kids[i], [b, rb2] = kids[j];
        if (ra.left < rb2.right - 1 && rb2.left < ra.right - 1 && ra.top < rb2.bottom - 1 && rb2.top < ra.bottom - 1) out.push({ what: "hai ô đè nhau", id: `${name(a)} / ${name(b)}` });
      }
    }
    probe.remove();
    return out;
  }, { sel, allOptions });
}

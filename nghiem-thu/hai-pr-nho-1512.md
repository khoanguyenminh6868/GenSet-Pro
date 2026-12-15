# hai-pr-nho-1512 — 2806C điều tốc + khí thải số La Mã (2026-12-15)

KẾT LUẬN: hai PR NHÁP base main, CI xanh trên đúng SHA đầu nhánh, không merge.
PR 1 #1775 `feat/dieu-toc-2806c` SHA **4bf43249**: 2806C-E18TAG1A điều tốc ĐIỆN TỬ theo tờ Perkins perkins[1020] (dieu-toc-52 C1, Khoa 15/12).
  - Tờ KHÔNG có chữ governor / governing. Căn cứ nguyên văn: "| Engine ECM, engine mounted | ü | ü | ü | ü" (Standard Equipment, cột
    TAG1A | TAG3 | TTAG6 | TTAG7); "Mechanically operated unit fuel injectors with electronic control" (Features) vỡ hai cột trong chữ tờ
    (dòng 131 / 133) nên không làm `line`. Tờ không ra fact `sheet` điều tốc → mục TƯỜNG MINH `GOV_MAKER_LINES` (chỉ đúng mã), không nới luật.
  - modelFacts + catalog: băm GIỐNG HỆT (5.557 khoá / 216.354 fact; 7.095 động cơ). govStateOf mọi động cơ: 1 đổi (2806CE18TAG1A both → sheet e,
    others = fdk-energy n1100 "Electric/Mechanical").
  - TOP 30 (do-gop, main 9b383309 ↔ 4bf43249, CÙNG bidhist tải 2026-12-15T11:23Z, 990 gói / 1.129 lượt, 0 lỗi hai bên):
    31 lượt đổi; 600 điểm dòng đổi, TẤT CẢ là dòng 2806C +40 (cả hai kiểu 0 → điện tử đạt), 0 dòng động cơ khác đổi điểm.
    Top đổi ở 7 lượt: 12 vào / 12 ra / 1 đổi điểm; mọi dòng vào là 2806C (trừ yongcai QSZ13G3 377 thay sanq QSZ13G3 377: đồng điểm, đổi chỗ
    khi 2806C chen vào), mọi dòng ra là dòng khác bị đẩy. 0 dòng không giải thích.
  - Lưu ý: main nay 3bb17ccb (#1765 điện áp HSMT, đụng config-bot) SAU lúc đo; hai PR gộp sạch. Luật của PR độc lập với điện áp; đo lại nếu cần.
PR 2 #1776 `feat/khi-thai-la-ma` SHA **72e623ba** (gộp main bfd45816; trước đó adcfee73): spec-norm số La Mã + Final / Interim → 4F / 4i (soat-1767-1768 C1).
  - Catalog (2.882 ô khí thải): 21 ô đổi, 0 mất / thêm, đều winco "EPA APPROVED | TIER IV FINAL" 4 → 4F.
  - Chữ nguồn sources/*/*.md (56.385 ô có chữ khí thải): 59 ô đổi, đều số La Mã + Final (winco 33, hipower 19, mpmc-powertech 6, engine-traits 1).
  - Bản chuẩn (11.512 doc): 5 doc đổi, chỉ `emission` (3CE1, C13ENTZW69, F5C, N67 4 → 4F; 4LE2T: mục winco "4" gộp vào mục airman "4F").
  - Ô lọc khí thải tab Động cơ (loc-dong-co-so, 0 lệch): 5 model đổi — "EPA Tier 4" 6 → 1, "EPA Tier 4 Final" 49 → 53.
  - quality --check: không chỉ số nào xấu đi (tự chạy; CI suppliers cũng chạy, xanh). Bot không đọc khí thải qua spec-norm → không đo top 30.
CÂU HỎI: 1 câu không chặn (C1 winco "TIER V FINAL" → 5F như nguồn ghi), `cau-hoi/hai-pr-nho-1512.md`.
CI: PR1 CI https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49529873937 · test-suppliers …/49529874009 (success).
    PR2 e623ba: test-suppliers …/49544847904 · test-web …/49544847835 · spec-diff …/49544847839 · CI …/49544847972 (success).
Chi tiết: `nghiem-thu/hai-pr-nho-1512.tsv` (21 ô catalog + 59 ô nguồn trước / sau; 25 dòng top 30 vào / ra / đổi điểm).

---

## Chi tiết
- PR 1 tệp: `suppliers/spec-wants.mjs` (1 mục GOV_MAKER_LINES), `suppliers/dieu-toc-doc-dung.test.mjs` (test mới 2806C; hai ca "cả hai kiểu"
  cũ dùng tên 2806C-E18TAG1A đổi sang 1104D-44TG2 vì 2806C nay theo tờ; số mục 11 → 12), `suppliers/CLAUDE.md`. Test 16 / 16.
- Ca âm PR 1: 2806C-E18TAG3, 2806A-E18TAG1A, 2806C-E18TTAG6 vẫn "both". Dòng fdk-energy n1100 (ô hai chữ) của cấu hình → "cần xác nhận" (confirm order).
- Các tờ perkins khác nhắc "2806C-E18" (n101–139, 2001–2010) chỉ là menu trang perkins.com; n2006 là 2806J-E18TAG1 (mã khác), không dùng.
- PR 2 tệp: `web/spec-norm.js` (token + levelOf), `web/test/spec-norm.test.mjs` (+6 ca; 293 / 293), `web/CLAUDE.md`.
  Ca âm: "Tier IVi" vẫn không đọc; "Stage IIIA / IIIB", "Tier 4 Final", "Tier 4i" như cũ. "Tier II Approved" → 2A là lỗi CŨ (không đổi, ngoài phạm vi).
- Cách đo (script tạm ở scratchpad, không commit): probe-gov (govStateOf mọi động cơ), mfhash (băm modelFacts), dump-em (normalizeRecord mọi bản
  ghi), scan-em (mọi ô bảng nguồn có chữ khí thải), spec-standard --out + so từng trường, loc-dong-co-so --json, do-gop hai cây.

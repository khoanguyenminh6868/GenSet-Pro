# Soát độc lập #1387 lần 4 (fix/s1l2-r1-pha e4e40e54, tờ đầu phát theo số pha) — 09/12/2026

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN: ĐẠT.** L1, L2a, L2b, N1 của lần 3 đã sửa đúng luật Khoa chốt 09/12. Top 30 tự đo khớp từng dòng với bảng tác giả; mọi lượt đổi
  đều giải thích được. CI xanh; gộp origin/main mới nhất (83cf35b8) sạch, test trên cây gộp qua. PR #1387 vẫn NHÁP, mergeable "clean".
- **L1 ĐẠT:** `altNeedOf()` trả `phase` theo HSMT; `contKva` (altFit / makerAltFix / makerAlts) và `altColumns` (comboChecks, `phase: setPhaseOf(c)`)
  lấy cột "1 ph." cho gói 1 pha, điện áp 220/230/240 V. Soát mọi chỗ gọi (grep `contKva(` / `altColumns(` / `x.phase === …`): không còn chỗ nào cố
  định cột 3 pha. Tự đo `makerAlts` (all) trên toàn `cn/`, đối chiếu kVA với hàng định mức Cont. cấp H 40 °C của chính model: gói 1 pha 12 kVA 50 Hz
  (11 model), 20 kVA 50 Hz (9), 40 kVA 60 Hz (6), 150 kVA 50 Hz (12), gói 3 pha 12 kVA (15): **0 model lấy kVA từ cột khác số pha.**
- **L2a ĐẠT:** mọi fact / thuộc tính thd + vreg của nguồn ghi cả hai số pha (`sourceBothPhases`) trên toàn `cn/`: **126 fact + 102 thuộc tính
  lsSheetAttrs, tất cả phase 3** (rộng hơn 30 + 18 của test tác giả: thêm LS 1001–1003 / 1011…, gfe-power 1025 bản chép tờ TAL 046 — đúng luật "đề mục
  không ghi pha coi là 3 pha"). 0 dòng phase null / 1.
- **L2b ĐẠT:** so main ↔ nhánh mọi fact thd / vreg: chỉ mất đúng **17 fact** vreg "| Voltage regulation (*) | ± 1 %" phần "Dedicated single-phase" LS
  1015 (4) / 1016 (6) / 1017 (7); chỉ thêm 1 fact (stamford-avk-china 1085 tờ mới, phase 1). Không còn vreg phần một pha ở đâu.
- **Đặc tính khung:** nguồn ghi cả hai số pha — excit 117, insul 98, ip 117 + 102, overspeed 24 + 102: tất cả không mang số pha (dùng cho mọi tổ máy).
- **N1 ĐẠT:** `s1l2-r1-hang1.tsv`: 91 dòng, câu "giữ điểm" ↔ cột điểm dòng mới: 0 lệch (33 giữ, 58 giảm).
- **Test:** `to-dau-phat-so-pha.test.mjs` nhánh 11 / 11; chép sang 6aae4c87 thì 7 qua / 4 đỏ đúng 4 ca L1 / L2a / L2b (như tác giả nói). CI e4e40e54:
  suppliers / server / Vercel success.
- **Gộp origin/main 83cf35b8** (main đã tiến thêm từ 4989283c: goi-y-pr3d, CLAUDE.md, bộ nhớ): tự động, không xung đột. Trên cây gộp: verify 440 bản ghi
  0 lỗi (one-source 236 / 0); `node --test suppliers/*.test.mjs` 2.552 (2.550 qua, 2 bỏ qua, 0 lỗi); web spec-norm 207 / 207.
- **Top 30 tự đo** (do-gop, main 4989283c ↔ nhánh e4e40e54, CHUNG bidhist tải 2026-12-09T09:30:53Z, 875 gói / 995 lượt, 0 lỗi): **181 lượt top 30
  đổi (142 HSMT 1 pha, 22 ba pha, 17 không nêu); 1.848 dòng top 30 giảm / 0 tăng; 7.238 dòng-lượt giảm trên mọi dòng ứng viên / 0 tăng; 91 lượt đổi
  hạng 1, cả 91 HSMT một pha.** Tập 91 lượt hạng 1 (lượt, dòng cũ / mới, điểm cũ → mới) khớp `s1l2-r1-hang1.tsv` 0 dòng khác; bảng top 30 (3.998
  dòng: lượt, dòng, điểm, hạng) khớp `s1l2-r1-top30.tsv` 0 dòng khác.
- **Giải thích 91 lượt hạng 1** (`soat-1387-lan4.tsv`, khoá mất theo `phaseFits` kèm nguồn, MỌI lượt): dòng hạng 1 cũ luôn giảm (85 lượt −18, 4 −15,
  2 −9) vì đầu phát của nó mất khoá chỉ có từ nguồn BA pha (S0L1H1 43 lượt, PI044F 36, S0L2G1 6, S0L2P1 2, S164G128 / S0L1P1 / PI144E / NF184G 1);
  dòng hạng 1 mới giữ điểm (33) hoặc giảm ít hơn (58); 91 / 91 thoả "cũ giảm, mới giảm ít hơn, điểm mới ≥ cũ".
- **39 lượt 3 pha / không nêu đổi top 30:** chỉ dòng đầu phát S0L1P1 / PI044H −3 (khoá airflow chỉ có ở trang himoinsa / himoinsa-china MỘT pha 117 /
  130 / 142 / 145), và 1 dòng −15: ade-power X25G2 / S0L1P1 ở IB2500287209 — dòng tự ghi "| Phase | Single" nên mất 5 khoá của tờ tổ máy fdk-energy
  1079 ba pha (altPhase, excit, vreg, insul, ip). Đúng luật.
- **Câu cần Khoa quyết:** không. Đề xuất điều phối: #1387 đủ điều kiện chuyển khỏi nháp / merge (Khoa / điều phối quyết).
- **Nhỏ, không chặn (N1 lần 4):** nhãn cột 1 pha của tờ Leroy-Somer ra "…, 50 Hz, 1 pha,  V" (cột "1 ph." không đọc được điện áp → danh sách volt
  rỗng); chỉ là chữ hiển thị, số kVA đúng. Còn mở từ trước (không chặn): N3 lần 2 (tờ Stamford / Wintpower ra 3 nhờ "rectifier" / "MX341 … rms"),
  kwise eff "50Hz400V", `check` lấy số pha HSMT cả bài (gói nhiều cỡ).
- Ghi chú phạm vi: tờ chỉ MỘT pha (stamford 1076 / 1077 / 1078 / 1080 thd, 1085 / long-gen 1001 vreg) mang phase 1 và dùng cho tổ máy 1 pha — luật
  "THD / vreg chỉ 3 pha" Khoa chốt cho tờ ghi CẢ HAI số pha nên không áp ở đây; nếu Khoa muốn áp cho mọi tờ thì là quyết định mới.

## Cách soát (script ngoài repo)
- `thdvreg.mjs <cây>`: `modelFacts` + `sourceRatings` trên toàn `cn/`, mọi fact / thuộc tính theo khoá, `phase`, `sourceBothPhases`, `sheetPhaseOf`;
  chạy trên main và nhánh rồi so tập (loại, model, nguồn, khoá, dòng).
- `l1.mjs <cây>`: `altNeedOf` + `makerAlts(all)` cho 5 kiểu gói; đối chiếu kVA với hàng định mức của model theo số pha.
- `do-gop.mjs` hai cây, CÙNG bidhist (lưu ngoài repo); `cmp.mjs` (top 30, hạng 1, đa tập điểm mọi dòng, số pha HSMT = `hintsOf(text, "", sizing).phase`
  như do-gop); `why.mjs` (khoá đầu phát mất theo `phaseFits` ở số pha lượt, kèm nguồn; dòng −15 tra tay chữ dòng).
- Test cũ: chép `to-dau-phat-so-pha.test.mjs` của nhánh sang worktree 6aae4c87. Gộp: worktree e4e40e54 + `git merge origin/main` (không đẩy lên).

# soat-1315-lan2 (soát độc lập lần 2 PR #1315, ban-chuan-winding d9ece2f0)
- 2026-12-03 UTC: XONG. Báo cáo `nghiem-thu/soat-1315-lan2.md` + `.tsv`. Không sửa nhánh, không merge.
- ĐẠT về mã / số / test: lỗi A, B, C hết; bộ đọc đổi đúng 64 dòng; main ↔ nhánh chỉ −65 dòng gfe-power n1025 + cột winding / raw; 35 nhóm dup = 21 ít chữ số + 14 hoà, đều giữ vì hiệu suất; 0 khác thật.
- Test: suppliers 2.317 pass / 0 fail, web 236, api 221, bot 183, verify 0 lỗi, Playwright spec-std* 53/53, DOM thật 12 model 12/12. CI PR xanh.
- CHỜ KHOA trước merge: quyết định (1) hoà → Ratings Book áp 0/14 nhóm vì (2) hiệu suất chặn. (a) giữ như nhánh, 35 nhóm dup (ĐỀ XUẤT); (b) hoà thắng cả khi có hiệu suất, 21 nhóm, mất 14 số hiệu suất.
- Sau merge: Supplier publish (đổi READERS).

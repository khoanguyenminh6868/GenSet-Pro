# zichai-genset-lbl — "Type of the sets" / "Set model" là cột mã tổ máy (C1 soat-zichai-to-may, bước 1)

PR #1828 (nháp, base main) — nhánh `fix/zichai-genset-lbl`, đầu `3e42fc31579dbb487b1fa58330e73567eb2dbbc5`, gốc `14e321db` (origin/main, đã có #1817).
1. KẾT LUẬN: ĐÃ SỬA. `web/catalog.js` `GENSET_LBL` thêm `type\s+of\s+the\s+sets|set\s+model`. Chỉ zichai đổi: bỏ đúng 17 khoá động cơ giả, 0 thêm, 0 bản ghi khác đổi — khớp ước của soát.
2. `fromSupplier` mọi NCC (439, so nguyên JSON từng bản ghi): 88.357 → 88.325; zichai −32 bản ghi động cơ (n107 11, n108 8, n109 13); 438 NCC khác 0 đổi.
3. `build()`: engines 7.344 → 7.327 (−17: CCFJ280/300/320/350/400/450/500/550/600/700/800/900/1000/1200/1300J-W…GF, 1000GF, 400GF); alternators 3.973, gensets 978, controllers 223, mọi khoá còn lại: 0 đổi.
4. `modelFacts`: 5.901 = 5.901, 0 khoá đổi (17 bản ghi không công suất, không có trong modelFacts).
5. Bản chuẩn (`spec-standard --out` hai cây): 11.793 → 11.776, đúng −17 doc `engine-CCFJ…` / `engine-1000GF` / `engine-400GF`; 0 doc thêm, 0 doc đổi. catalog.js trong READERS → đăng lại bản chuẩn sau merge.
6. Tab Tổ máy (`tab-to-may-so --std`, nhánh): 54.259 dòng, 0 lệch mọi loại (doc tổ máy không đổi).
7. Test: mới `suppliers/zichai-genset-lbl.test.mjs` 3 / 3 qua (gốc trượt 2 / 3: n107–n109 và bảng "Set model"); n110 / n113 (cột "Model" = động cơ thật) giữ nguyên. `node --test suppliers/*.test.mjs` 3.825 ca 0 trượt; `verify.mjs` 0 lỗi; `quality.mjs --check` không chỉ số nào xấu đi. Tất cả tự chạy.
8. Top 30: KHÔNG đo (điều phối giao soát cloud đo). CI PR #1828 trên 3e42fc31: 7 / 7 xanh; spec-diff: 88.357 → 88.325, 32 mất ở 3 bảng của 1 NCC, 0 đổi, 0 thêm, đảo vai 0, "bảng không cho bản ghi nào" 5.904 → 5.907 (+3 = n107–n109).
9. Chưa làm (việc riêng, chưa giao): n107–n109 thành bản ghi tổ máy không động cơ ở màn Tổ máy (bước 2 của C1).
10. Câu chờ Khoa: không. Danh sách: `zichai-genset-lbl.tsv`.

## Ghi chú
- `GENSET_LBL` dùng ở `hasEngineCol`, `engineTable`, `altFirst`. Nhiều tệp `cn` khác có chữ "set model" (acepow-fuan, biao-xiamen, depco-power …) nhưng so toàn danh mục: 0 bản ghi của họ đổi. zichai n106 ("| Set model | CCFJ(2100-2184)X-W …") cho 0 bản ghi cả trước lẫn sau.
- Script so (thư mục tạm, không commit): như báo cáo bang-to-may-hang-dong-co mục 2 (dump / cmp / facts / std-cmp).

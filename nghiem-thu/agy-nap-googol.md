# agy-nap-googol — nghiệm thu (16/12/2026, phiên con)
- KẾT LUẬN: KHÔNG mở PR. 10 model GPDG (trang 107 / 108 / 116 / 118) ĐÃ CÓ TRÊN MAIN từ cùng trang googol-power.com, chữ bảng
  TRÙNG từng dòng với bản HTML Firecrawl 16/12. Nạp lại bằng `maker-datasheets --html` chỉ thêm nguồn trùng, 0 thay đổi dữ liệu.
- Nguồn trên main (cn/googol.json, tier A): n104 = products/107.html (13/11), n103 = 108.html (13/11), n123 = 116.html (13/12),
  n119 = 118.html (13/12). So `pageSheets(htmlToText(...))` của 4 tệp `firecrawl-googol-raw-1612/*.html` với các dòng "|" của
  sources/googol/{104,103,123,119}.md: GIỐNG HỆT cả 4 trang (diff rỗng, 5 / 6 / 18 / 21 dòng).
- HTML không có gì thêm: 107 / 108 mỗi trang 1 bảng; 116 / 118 có thêm bảng mô tả nhãn | giá trị (Bore × Stroke, Displacement,
  Compression ratio…), bảng này cũng đã có nguyên văn trong 123.md / 119.md.
- Đã chạy thử (worktree wt-googol-1612 từ origin/main da8dbcce95143a07f5dc369cae9f611f31cea9be, nhánh agy-nap/googol, không push):
  `maker-datasheets.mjs googol --html` → 1001 (107), 1002 (108), 1003 (118); 116 bị bỏ ("chỉ 2 dòng bảng": bảng 2 model).
  Chèn 3 bảng vào cn/googol.json theo dạng merge-specs rồi đo:
  - spec-diff git:origin/main ↔ nhánh: 87.996 → 87.996 bản ghi, 0 khác / 0 chỉ cũ / 0 chỉ mới; đảo vai 0 → 0; tổ máy 1.993 = 1.993.
  - modelFacts (stdKeys, mọi NCC): 233.520 → 233.520, diff toàn tệp 0 dòng (không thêm, không mất, kể cả cột n).
  - Vì không đổi gì nên không chạy verify / quality / bản chuẩn / test mới; đã hoàn tác, xoá worktree và nhánh cục bộ.
- Theo model: GPDG2500E / 2750E / 3000E (n104), GPDG3300E / 3438E / 3575E / 3750E (n103 bản động cơ "…D", n119 bản "…C"),
  GPDG2063E / 2250E (n123), GPDG4125E (n119, động cơ QTA20V-EG3600C): đều đã có trên main → nạp 0 / không nạp 10, lý do "đã có".
- Sửa ghi chú lô 5: dòng tsv agy-nap-lo5 "trang không ghi GPDG4125E" sai — bản markdown chỉ có tab Description; HTML (và n119 trên
  main) có tab Model List ghi GPDG4125E.
- Ghi nhận phụ (chưa soát, ngoài phạm vi): build riêng 4 bảng googol cho C.build ra GPDG2063E… GPDG4125E trong danh sách engines
  (bảng n119 / n123 đầu cột "Model | … | Engine (Output Power)"). GPDG là mã TỔ MÁY; xem câu C1.
- Không tải lại trang, không dùng Firecrawl / curl. Script tạm ở scratchpad phiên (dry.mjs, insert.mjs, mf.mjs, g1612/recs.mjs;
  đo bằng mf-dump.mjs của lô 5): g1612/mf-before.tsv, mf-after.tsv, spec-diff.md / .txt.

# Đối chiếu 528 model / 210 tài liệu agy tìm được (14/12/2026)

**Kết luận: thiếu thật 146 / 528 model, trong đó 128 làm được ngay, 18 chờ anh trả lời.** Thêm 94 model có trong brochure nhiều model, cần viết bộ đọc.
So với `main` 14/12 và PR #1665, #1666, #1667, #1680, #1686, #1688. Chưa nạp gì.

| Nhóm | Đầu phát | Động cơ | BĐK | Tổng |
|---|---:|---:|---:|---:|
| Bù được ô trống | 98 | 24 | 6 | 128 |
| Bù được, chờ anh trả lời | 13 | 5 | 0 | 18 |
| Cần bộ đọc mới | 7 | 87 | 0 | 94 |
| Mâu thuẫn số đang có | 5 | 8 | 0 | 13 |
| Đã có đủ | 11 | 54 | 2 | 67 |
| PR / phiên khác đang làm | 0 | 33 | 0 | 33 |
| Tờ không đạt | 71 | 96 | 8 | 175 |
| Tổng | 205 | 307 | 16 | 528 |

- 98 đầu phát bù được: đa số tờ ĐÃ có trên main, chỉ thiếu phép nối tên anh chốt 08/12 (`LSA47.2M7/400KW`, `DPC404F/TAL-A49-E`). Tờ mới thật chỉ vài tờ: S0L1-L1, Mecc Alte bản cũ.
- 24 động cơ bù được: phần lớn chỉ thiếu 1–3 trường (kiểu nạp khí, công suất).
- 175 tờ không đạt: nguồn không được dùng (weichai.com.vn, hnd-engine, sdec-engine, dbmoteurs, volspec, mtu-allison…), tên khác dạng, tờ tổ máy, tờ động cơ thuỷ, sổ tay.

**Câu chờ anh:** 7 câu C1–C7 ở `cau-hoi/agy-nap-con-lai.md`, mỗi câu có đề xuất.

## Cách làm và giới hạn
- Đọc chữ của cả 210 tài liệu. "Đã có nguyên tờ" = chữ tờ trùng từ 85 % với một nguồn trên main. Chi tiết từng model, nguyên văn, sha256, URL ở `agy-doi-chieu.tsv`.
- "Đã có đủ" của động cơ = 9 trường chính (dung tích, đường kính × hành trình, tỉ số nén, công suất, số xi lanh, nạp khí, dầu, nước, điều tốc) đã có từ nguồn khác, hoặc tờ cũng không ghi. Chưa so từng số phụ (khí xả, lưu lượng gió).
- "Cần bộ đọc mới": cột ô trống lấy từ dữ liệu đang có; CHƯA chắc tờ có đủ các ô đó, biết chắc khi viết bộ đọc.
- 5 model Perkins (1103D-33G2, 4008TAG1 / 2, 5016A-E61TRG2 / 3) không thấy trong chỉ mục của phiên Perkins; xếp "phiên khác" theo lệnh, cần ai đó tìm tiếp.

## Tờ phải viết bộ đọc (phần C)
FPT 28, Cummins 15, MTU 13, HD Hyundai 12, Baudouin 9, Volvo Penta 9 (số nằm trong mã trang), Deutz 1; đầu phát: WT 4, Stamford 3.

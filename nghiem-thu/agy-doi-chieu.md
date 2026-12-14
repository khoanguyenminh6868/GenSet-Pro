# Đối chiếu 528 model / 210 tài liệu agy tìm được (14/12/2026)

**Kết luận: thiếu thật 144 / 528 model, trong đó 125 làm được ngay, 19 chờ anh trả lời.** Thêm 94 model có trong brochure nhiều model, cần viết bộ đọc.
So với `main` 14/12 và PR #1665, #1666, #1667, #1680, #1686, #1688. Đã nạp: PR nháp #1723 (đầu phát), #1727 (Deutz, MTU). Xem "Sửa báo cáo" ở cuối.

| Nhóm | Đầu phát | Động cơ | BĐK | Tổng |
|---|---:|---:|---:|---:|
| Bù được ô trống | 97 | 22 | 6 | 125 |
| Bù được, chờ anh trả lời | 14 | 5 | 0 | 19 |
| Cần bộ đọc mới | 7 | 87 | 0 | 94 |
| Mâu thuẫn số đang có | 5 | 8 | 0 | 13 |
| Đã có đủ | 11 | 54 | 2 | 67 |
| PR / phiên khác đang làm | 0 | 33 | 0 | 33 |
| Tờ không đạt | 71 | 98 | 8 | 177 |
| Tổng | 205 | 307 | 16 | 528 |

- 97 đầu phát bù được: đa số tờ ĐÃ có trên main, chỉ thiếu phép nối tên anh chốt 08/12 (`LSA47.2M7/400KW`, `DPC404F/TAL-A49-E`). Tờ mới thật chỉ vài tờ: S0L1-L1, Mecc Alte bản cũ.
- 22 động cơ bù được: phần lớn chỉ thiếu 1–3 trường (kiểu nạp khí, công suất).
- 177 tờ không đạt: nguồn không được dùng (weichai.com.vn, hnd-engine, sdec-engine, dbmoteurs, volspec, mtu-allison…), tên khác dạng, tờ tổ máy, tờ động cơ thuỷ, sổ tay.

**Câu chờ anh:** 7 câu C1–C7 ở `cau-hoi/agy-nap-con-lai.md`, mỗi câu có đề xuất.

## Cách làm và giới hạn
- Đọc chữ của cả 210 tài liệu. "Đã có nguyên tờ" = chữ tờ trùng từ 85 % với một nguồn trên main. Chi tiết từng model, nguyên văn, sha256, URL ở `agy-doi-chieu.tsv`.
- "Đã có đủ" của động cơ = 9 trường chính (dung tích, đường kính × hành trình, tỉ số nén, công suất, số xi lanh, nạp khí, dầu, nước, điều tốc) đã có từ nguồn khác, hoặc tờ cũng không ghi. Chưa so từng số phụ (khí xả, lưu lượng gió).
- "Cần bộ đọc mới": cột ô trống lấy từ dữ liệu đang có; CHƯA chắc tờ có đủ các ô đó, biết chắc khi viết bộ đọc.
- 5 model Perkins (1103D-33G2, 4008TAG1 / 2, 5016A-E61TRG2 / 3) không thấy trong chỉ mục của phiên Perkins; xếp "phiên khác" theo lệnh, cần ai đó tìm tiếp.

## Tờ phải viết bộ đọc (phần C)
FPT 28, Cummins 15, MTU 13, HD Hyundai 12, Baudouin 9, Volvo Penta 9 (số nằm trong mã trang), Deutz 1; đầu phát: WT 4, Stamford 3.

## Thử nạp phần B (14/12, chưa commit, đã bỏ bản thử)
`maker-datasheets.mjs` trên `origin/main` 6c82e8487:
- Đọc được ngay: MTU 12V1600 DS825 (22 dòng) và 12V2000 DS1000 (18 dòng) vào `mtu-rolls-royce`; DM03 (18 dòng) vào `hd-hyundai-infracore`; trang yuchaiglobal YCV2.5 (7 dòng) vào `yuchai`. Chưa kiểm bảng đọc ra có gắn đúng model.
- Ra 0 dòng, cần sửa bộ đọc HTML: 4 trang HD Hyundai (DP054CB, SP344CA, DP086CCV, DP054CCV), 3 trang Mitsubishi (S6B3-PTA, S6A3-PTAA, S12R-F1PTAW2), yuchaiglobal YCA08.
- Brochure Baudouin 6M33 (2020): 0 / 8 hàng đọc được, cần sửa `brochureRatings`.
- yanmar.com (4TNV88-BGGE) trả 403: không truy cập lại. Hai tờ yanmarengines.com chỉ ra 2 dòng thông số, dưới ngưỡng 3.
- `mtu-rolls-royce`, `kubota-japan`, `yanmar`, `honda-power`, `caterpillar` có vai trò `genset_oem`, không phải hãng động cơ / BĐK: nạp vào có được tính là tờ hãng hay không phải kiểm trước.

## Sửa báo cáo (15/12/2026)
- **TAL 047 không phải tờ lấy từ hãng.** Trước đó báo "tờ hãng 5676a"; kiểm lại thì tệp trùng sha256 với bản ghaddar.com, leroy-somer.com trả "could not find". URL hãng trong bảng agy không chứng minh tệp tải từ hãng: phải tải lại từ URL đó trước khi nạp.
- **MTU 20V4000 G44S / G14S / G24S không mâu thuẫn:** ba tờ ở mức "Data Center Continuous Power", không phải standby.
- **12V1600G11F 673 kWm cũng là mức data center continuous**, 12V2000G26F 709 kWm là "prime power for stationary emergency": không nạp công suất.

# web-dot-5-tiep (phiên con, đợt 5 web tiếp theo bàn giao) — 13/12/2026 UTC

**Kết luận.** 2 PR nháp, không merge: #1613 comappower (việc 1) và #1617 jet-power (việc 2). Việc 3 victory và việc 4 camda /
shunfeng: không nạp gì (lý do dưới). Không gặp 401 / 403 / 429 / CAPTCHA (không cào mới; dùng bản cào sẵn của nhánh thu-cao).

| PR | NCC | SHA cuối | Số chính | Trạng thái |
|---|---|---|---|---|
| #1613 | comappower | 802f6d98 | +78 bản ghi (78 tờ dọc), 0 đổi / 0 mất; top 30: 60 lượt đổi tập, 175 dòng vào / ra có lý do | XONG, chờ soát |
| #1617 | jet-power | 02c7851d | +voltage cho 930 bản ghi / 24 bảng (400 / 440 / 480 V), 0 mất / 0 thêm; top 30: 0 lượt đổi | XONG, chờ soát |

- Việc 3 victory-generator: ghép bản cào (giữ n theo URL) → 0 bản ghi cũ đổi / mất; chỉ thêm 21 bản ghi ở 3 trang mới: tháp đèn
  (light tower, 14 động cơ, 13 không tên tổ máy, không công suất, chỉ "Speed 1500") và 2 trang máy xăng mini 0,65–1,2 kVA (7 bản
  ghi). Không có ô mới cho tổ máy diesel → **không nạp, không PR** (danh sách ở `.tsv`, pr = victory-khong-nap).
- Việc 4 camda: không còn bảng trống tần số ngoài n160 (khí Yuchai, trang ghi "| Frequency | 50Hz / 60Hz", đã có test "không đoán")
  → không có gì thêm. shunfeng n103: chú thích "| 顺风发电道依茨机组技术参数(50HZ)" đứng ngay trên bảng (9 bản ghi trống tần số) nhưng
  11 dòng dưới bảng có "电压:380-415V.50Hz380-480V.60Hz" → bị chặn theo luật của đợt trước ("câu ≤ 12 dòng dưới bảng ghi tần số khác")
  → **không thêm** (câu 3).
- agestar (việc 2): không đổi. Tần số đã có từ tiêu đề; n111 / n120 ("5 0Hz") để trống là đúng vì bảng 50 HZ và 60 HZ ghi y nguyên
  văn nhau (merge-specs giữ một bảng). Điện áp "400-230V" CHƯA đọc: spec-norm đọc là dải 230–400 V (câu 2).

**Câu cần Khoa quyết (kèm đề xuất):**
1. comappower: tờ dọc có "Open / Silent Type Dimensions" trong `sources/` nhưng bộ cào làm rơi khỏi bảng lưu (`crawl-specs` `sheet`,
   `LABEL` neo đầu dòng). Đề xuất: PR riêng sửa `LABEL` thêm "(open|silent) type dimensions" + `rebuild-specs comappower`, đo spec-diff.
2. agestar "Specification 50HZ 400-230V": đọc thành điện áp "400/230 V" (một hệ dây / pha) hay để trống? spec-norm hiện coi "a-bV"
   là dải. Đề xuất: để trống tới khi có luật "a-bV với a/b ≈ √3 là một hệ" do Khoa duyệt.
3. shunfeng n103: nhận chú thích "(50HZ)" của bảng dù đoạn "机组电气性能" dưới ghi cả 50Hz / 60Hz? Đề xuất: không nhận (giữ luật chặn).
4. jet-power 416 V (n112 / n115 / n123, 90 bản ghi): thêm 416 vào `STD_VOLT` của row-flags (mức điện áp 60 Hz có thật) rồi gán?
   Đề xuất: có, PR riêng đo top 30 (thêm STD_VOLT đổi cờ mọi NCC).
5. comappower là nguồn dung tích DUY NHẤT của 4BD1-Z / 6D10D235A / CA6DF2-17D-YFD10W / D2765A1-1 / WP4.1D100E210: luật dung tích
   HSMT nay loại 12 dòng NCC khác ở 9 lượt (đúng luật, số nguyên văn). Chỉ để Khoa biết khi soát #1613; đề xuất giữ.

Bộ nhớ phiên: dưới ngưỡng 45 % khi viết; không cần phiên mới cho các việc giao.

## Chi tiết
### #1613 comappower
- Ghép: 13 / 13 URL cũ giữ n101–n113; 79 trang mới n114–n192. 78 tờ đọc qua `V_LISTED_SHEETS`; n139 (blog) không ra bản ghi.
- spec-diff ↔ main: 75.078 → 75.156; 0 đổi, 0 mất, 78 thêm; đảo vai 0; chuẩn hoá 0 đổi. verify 0 lỗi, quality --check đạt,
  tab-to-may-so 0 lệch, test suppliers 3.012 / 0 lỗi, spec-norm 251 / 0, web tĩnh 62 / 0. Kiểm chữ 725 giá trị / 0 lỗi.
- Top 30 (1.129 lượt, chung bidhist 06:03Z): 58 dòng comappower mới vào; 73 bị đẩy ra + 22 lấp chỗ (điểm không đổi); 4 dòng +8
  (thêm loại thông số cho khoá động cơ); 12 dòng rời vì luật dung tích (câu 5); 2 dòng sr-genset 6DTAA8.9-G23 vào (số đông dung
  tích thành 8.9). Đo thử bỏ tiêu hao / độ ồn / dung tích từng loại: chỉ dung tích gây 12 dòng rời.

### #1617 jet-power
- `HEADER_VOLTS`: 22 mục / 24 bảng; nhãn = phần "400V" của ô (nhãn có "Hz" làm spec-norm `missing: kind`, quality đỏ ở bản đầu).
- Bỏ 416 V (n112 / n115 / n123): ngoài `STD_VOLT` → row-flags `absurd`, đo thử 45 dòng rời Gợi ý (câu 4).
- spec-diff: 930 đổi (chỉ thêm voltage), 0 mất / 0 thêm, tự kiểm 0, chuẩn hoá 930; verify 0 lỗi, quality --check đạt, tab-to-may-so
  0 lệch, test suppliers 3.010 / 0, spec-norm 251 / 0, web tĩnh 61 / 0; top 30: 0 lượt đổi.

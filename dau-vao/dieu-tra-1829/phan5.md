
## 5. Làm theo quyết định Khoa 07/12/2026 ("làm 2, 3, 4"; giải thích (e); giao Codex + Gemini cào datasheet)

### Mục 2 — chấm BĐK của bản sao (việc C)
Câu 9 của `ctl-hsmt-de-xuat.md` = CÓ. Đã gửi quyết định + ca cụ thể (21 check của #2 / #4 / #6, DSE7320 trơn ↔ doc DSE7320 MKII, kết quả
chỉ "cần xác nhận đời") cho phiên việc C `session_011tAj4RV2P3Gjg37EYhSqFK`; không viết mã trùng. Bộ nhớ: PR nháp #1337.

### Mục 3 — bước chấm ghi số của NCC khác (nhánh `cham-so-ncc-khac`, PR __PR3__)
- Prep (khi lượt dùng bản chuẩn: cờ BẬT, cổng thông) ghi `std-other.json` (số của 14 trường động cơ có mã yêu cầu, mọi NCC, bỏ giá trị
  một nguồn); checkDir chép phần của các cấu hình vào `result.stdOther` để mọi lần check sau chấm lại y vậy (lũy đẳng).
- Check động cơ "chưa rõ", không câu trích nguồn: ghi "bản chuẩn có số của NCC khác cùng model …: <số> (<NCC>)". Mọi số khớp yêu cầu
  (yêu cầu là một số trơn, mục có số đúng đơn vị) → "cần xác nhận" (NCC của cấu hình gửi datasheet); khác / không so được → giữ "chưa rõ"
  kèm số. Không bao giờ "đạt" / "không đạt". Không đổi `candidates`.
- Áp lên configmatch IB2600601829 đã lưu (bản chuẩn dựng tại chỗ): **134 → 128 chưa rõ**; 6 mục tốc độ 1500 v/p → cần xác nhận
  (ade-power / comler-power ghi); 2 mục dầu 1104D-E44TAG1 giữ chưa rõ kèm "8 / 8,4 (nguồn không ghi đơn vị)".
- Remote: truy vấn bản chuẩn của bot thêm 11 trường (egress Supabase tăng, chỉ khi dấu đổi; bộ đệm theo dấu).

### Mục 4 — đọc cột "CIL." của green-power (nhánh `cil-green-power`, PR __PR4__)
__KQ4__

### (e) Vì sao 31 mục này không được chấm lại
- **21 mục tổ máy của bản sao "BĐK NCC chào" (#2 / #4 / #6).** Bản sao do CODE sinh sau khi agent đã chấm xong. Nó đổi sang dòng tổ máy
  của chính NCC chào bộ điều khiển (AC 110 của aksa-power, BETA G80PO-E3 / EDIT G61BO của genmac), trong khi agent đã đọc và chấm trên
  dòng của NCC khác (GP88 A/C của green-power, PK91TSX, 80B). Luật 21/11 (`twinCopy`): kết quả đọc trên dòng này không được chép sang
  dòng kia, nên mọi check tổ máy của bản sao về "chưa rõ" chờ code chấm lại. Nhưng code KHÔNG có luật tự chấm công suất liên tục / dự
  phòng, hệ số công suất, nhiên liệu, tiêu hao theo mức tải từ một dòng bảng (các mục này luôn do agent chấm), và agent không chạy lại
  cho bản sao. Kết quả: chúng nằm "chưa rõ" mãi. Muốn hết thì phải chọn một trong ba: (1) code tự chấm các số tổ máy có trong dòng
  (công suất, tiêu hao cùng mức tải) — luật mới, cần Khoa duyệt; (2) gửi bản sao cho agent chấm (tốn một lượt agent); (3) khi dòng của
  NCC chào cùng model tổ máy với dòng agent đã chấm thì chép (ca này không áp được: khác model).
- **10 mục "khác HSMT" mà để chưa rõ.** Đường kính × hành trình (4 mục: 105 × 127 / 105 × 118 ↔ 104 × 132): đúng luật Khoa đã chốt
  ("đường kính / hành trình / kích thước khác số → chưa rõ", bộ nhớ config-suggest), vì HSMT ghi hằng số thiết kế của MỘT động cơ;
  không phải lỗi. Bộ điều tốc (6 mục: điện tử ↔ HSMT "cơ khí"): agent để chưa rõ và đưa vào câu cần làm rõ "điện tử có được coi là tương
  đương / vượt trội không" — chờ bên mời thầu, đúng cách.

### Datasheet động cơ còn thiếu (giao Codex + Gemini)
`dau-vao/datasheet-dong-co/GIAO-VIEC.md` (phân vai, luật) + `danh-sach.tsv`. __DS__ Phiên cloud không chạy được Codex / Gemini (chỉ có
trên KhoaMiniPC, máy không mở cho phiên cloud): **phiên điều phối trên máy Khoa cần khởi động** theo tệp giao việc.

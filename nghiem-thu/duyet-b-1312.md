# duyet-b-1312 — việc dữ liệu NCC Khoa duyệt 13/12/2026 (PR 1 nhiên liệu, PR 2 hai tờ một bản, #1628 sửa + T / L / Z)
Danh sách đủ ở `duyet-b-1312.tsv`. Không merge gì. Top 30 = `do-gop` tuần tự, cùng bidhist tải 13/12 11:37Z (1.630 doc, 990 gói, 1.129 lượt).
KẾT LUẬN PR 1 (#1641, nhánh `data/nhien-lieu-khi-xang`, đầu `a52b2903` = phần PR `471a0e87` + gộp main `e091b79f`; CI xanh):
  - Winco: 15 tờ Honda GX / iGX / Vanguard → xăng mức K (`WINCO_GASOLINE`: số tờ + dòng ENGINE BRAND / MODEL nguyên văn; căn cứ
    winco.md câu 6, soat-1609-lan-2.md câu (b)). Giữ: tờ khí Vanguard n1035 / n1036 (LP | NG, `gas`), Kohler KD440 (biểu ngữ diesel).
    Để trống + liệt kê (tờ không ghi nhiên liệu): CRX1000 n1080, Baudouin 6M33G8D2/6 DR600B4 n1030, máy PTO n1045–1053 (không động cơ).
  - Tổ máy `gensetsOf` (ncc-0-model-tiep Q1, `FUEL_PAGES` part genset, nay `gensetSheets` cũng gọi `fuelPage`; mục có `title` thì tên
    trang phải y nguyên văn): liyu n101–104 khí (B, tiêu đề cột "天然气应用 / 沼气应用…"), stemac n101 khí (trang GruposGeradoresGas.aspx,
    "Geradores à Gás", "Cons Nm3/h"), sevenpower n106 khí (B, "Natural Gas Generator", "| fuel | — | NG"), haut n102 khí (tên trang
    "natural gas generators"), grupel GR6500 n103 / GR12000 n107 xăng (tên trang "Portable Gasoline Generator"). GR3000 / GR2500 không ghi.
  - spec-diff `9a3b3fed` ↔ `471a0e87`: 77.449 bản ghi 0 đổi / 0 mất / 0 thêm; CHỈ `fuel` đổi 91 bản ghi (∅→gasoline/K 42 Winco,
    ∅→gas/B 39 = liyu 38 + sevenpower 1, ∅→gas/T 8 = stemac 7 + haut 1, ∅→gasoline/T 2 grupel). Đảo vai 0 → 0. CI spec-diff trên cây gộp: y số.
  - Top 30 `9a3b3fed` ↔ `471a0e87`: **1.128 / 1.129 lượt y hệt (top 30 lẫn `all`)**. Đổi đúng 1 lượt: IB2300027073#1 — dòng
    `winco|GX160` (DP3000HR, 2,5 kW, hạng 1, điểm 167) bị loại vì nhiên liệu; lượt đó chỉ có dòng này nên nay 0 ứng viên. Dòng đích
    (mọi dòng Winco của 15 tờ xăng) là ứng viên ở gốc: 1 (lượt × dòng); ở nhánh: 0. Tổ máy (b) không vào ứng viên (config-bot không
    đọc `gensets`) nên 0 dòng đổi là đúng.
  - Kiểm: verify 438 bản ghi 0 lỗi; `quality --check` đạt; `tab-to-may-so` 0 lệch cả 10 mục; test suppliers 3.133: 3.131 đạt, 0 hỏng,
    2 bỏ qua; web node 313 / 313; Playwright 394 đạt + 5 hỏng (tải tệp / pdf.js) — gốc `9a3b3fed` hỏng ĐÚNG 5 ca đó trong container.
PR 2 (#1645) và #1628: xem mục dưới (cập nhật khi đo xong).
CÂU CẦN KHOA QUYẾT (đề xuất):
  Q1. powerzoo P1250P5: hai tờ chỉ khác 2 dòng chân trang liên hệ ("www.powerzoos.com | E-mail…"), số y nhau — luật "chữ giống hệt"
      không nhận. Đề xuất: nạp một (bản không chân trang) bằng ngoại lệ tường minh, PR nhỏ riêng.
  Q2. westinpower T → L → Z ở 4 nhóm mà bản T chỉ còn là BẢNG TỜ CŨ (không đọc đầu phát): TP550, TP1100S, TP385S, TX1500S — luật bỏ tờ
      MỚI của L / Z (có đầu phát). Đề xuất: giữ đúng luật đã duyệt (đã làm); nếu muốn ưu tiên tờ mới thì đổi thành "T → L → Z trong số
      tờ mới, bảng cũ chỉ khi không có tờ mới".

## PR 1 — chi tiết
- Mã: `web/catalog.js` (`WINCO_GASOLINE`, `wincoGasoline`; `FUEL_PAGES` 8 mục mới part genset; `fuelPage` nhận `title`; `gensetSheets.rec`
  gọi `fuelPage`). Test: `winco-sheets.test.mjs` (ca nhiên liệu viết lại theo danh sách: 15 tờ xăng, tờ khí / Kohler giữ, CRX / Baudouin /
  PTO trống), `ncc-0-model-tiep.test.mjs` (ca mới: số bản ghi từng NCC, căn cứ đọc lại từ tệp nguồn, đổi tên trang thì hết hiệu lực).
- 15 tờ Winco xăng: n1063 DP3000HR GX160; 1064 DP7500HE GX390RT2X VCT2; 1067 / 1068 / 1069 WL12000HE GX630; 1070 WL16000HE iGX800;
  1065 DP14000VE Vanguard 3864; 1071 WL19000VE Vanguard 61G2; 1072 / 1073 WL22000VE Vanguard 6134; 1074 / 1075 WL25000VE (hãng
  VANGUARD, ô "61"); 1077 EC19000VE Vanguard 61; 1078 EC22000VE Vanguard 6134; 1079 EC25000VE Vanguard 61G2. 42 bản ghi (động cơ +
  đầu phát + tổ máy không động cơ).
- Bẫy: (1) đã lỡ dùng heredoc một lần để nối test (nội dung đúng, đã chạy test); (2) gộp main lần đầu xung đột `suppliers/CLAUDE.md`
  (dòng Winco sửa ở cả hai bên): lấy bản main rồi áp lại câu nhiên liệu.

# gio-scfm-teksan — nghiệm thu PR 2 (Khoa duyệt 12/12/2026; khảo sát nghiem-thu/kachai-gio-ket.md)

**Kết luận:** PR NHÁP **#1523** (nhánh `claude/gio-scfm-teksan`, đầu nhánh `fd4db6775c3f5916d4b433111671fbf58d78f401`, đã gộp main fae41787). Không merge.
(a) hipower 19 bảng: "Cooling Air Flow" scfm = `coolAir` (12 bảng, luật đã có: cùng bảng có "Alternator fan air flow"), "Alternator fan air flow" scfm = `airflow`
(19 bảng). Số + đơn vị giữ như nguồn: "28,393 scfm" → 28393 scfm, KHÔNG coi là cfm, không quy đổi (`FLOW_U` `s?cfm`, `SCFM_FIG`, spec-norm `scfm` trước `cfm`).
(b) teksan 11 bảng dọc (n115, 122, 123, 131, 132, 137, 142, 146, 160, 168, 172): tổ máy = tiêu đề trang, dòng "Model" = động cơ (tệp nguồn ghi "| Engine" /
"| Manufacturer" ngay trên; crawl bỏ hai dòng đó), "Cooling Air Flow 60 Hz" ở khối động cơ = `coolAir` m³/min. Mục tường minh `V_SECOND_ENGINE` `titleGenset`;
cả 10 mã (403D-11G, 403D-15G, 404D-22G, 1103A-33G, 1103A-33TG1, 4M06G2D0/S, 4M06G4D0/S, 4M06G6D0/S, 4M06G8D0/S, 4M06G10D0/S) đã là khoá động cơ của NCC khác.
Không đọc (thà trống): n151–154 (máy khí, ô "x m3/min" / "TBA kg/h" / "- kg/h"), 58 bảng không có dòng Model; dòng kW, khí xả / khí nạp không có trong `specTables`.

**Số đo** (gốc main fae41787 ↔ nhánh, cùng `cn`):
- spec-diff: 66.128 → 66.139; 38 bản ghi đổi (hipower: airflow +38, coolAir +24), 11 thêm (teksan động cơ), 0 mất, 0 đảo vai; spec-norm 62 thông số đổi.
- Tab Tổ máy 33.651 (không model mới; 11 tổ máy teksan thêm dòng có động cơ); `tab-to-may-so` lệch 0.
- **Top 30 do-gop** 1.039 lượt (cùng bidhist 908 gói): 859 giống, **180 đổi** (148 chỉ điểm / thứ tự, 32 có vào / ra). Soát MỌI dòng đổi điểm: 2.361 dòng +3 điểm,
  TẤT CẢ có đầu phát S0L2-P1 (1.431), S5L1D-E4 (539), S5L1D-F4 (390), S4L1S-D (1): các đầu phát này lần đầu có fact `airflow` (hipower) → `3 × số khoá fact`.
  6 dòng teksan mới vào danh sách ứng viên; 2 vào top 30 (IB2500280002 #0 403D-11G, #1 403D-15G; ra green-power KSD1403TC). IB2500573995 #0: thêm dòng teksan
  1103A-33TG1, số dòng bị loại 22 → 23. Không dòng đổi điểm nào khác. Từng lượt: `gio-scfm-teksan-top30.tsv` (vào / ra / đổi chỗ).
- `verify` 0 lỗi; `quality --check` đạt; `node --test suppliers/*.test.mjs` 2.791 đạt (2 ca cũ chụp "khảo sát chưa sửa" cập nhật); test mới `gio-scfm-teksan.test.mjs`.
- `spec-value-check`: `alternator.air_flow` nay 11 giá trị scfm bị báo "sai" hai lần (đơn vị không trong m3/s, m3/min; ngoài dải 0,01–100). Chỉ báo cáo.
- CI #1523 (fd4db677): web, server, suppliers, spec-diff xanh. Sau gộp main 47d770ff (có #1521): đầu 526747c9, test liên quan 295 đạt, tab-to-may-so 33.712 lệch 0.

**Câu cần Khoa quyết (kèm đề xuất)**
1. Top 30 đổi 180 / 1.039 lượt chỉ do đầu phát có thêm số gió scfm (đúng nguồn). Đề xuất: chấp nhận.
2. Luật `spec-value-rules.json` `alternator.air_flow` chưa có scfm. Đề xuất: việc riêng thêm `scfm` với dải theo đơn vị (không quy đổi).
3. `airflow` các đơn vị khác m3/s ("cfm", "m3/h") vẫn bị `isCode` bỏ ở NCC khác (PR này chỉ mở scfm). Đề xuất: khảo sát riêng nếu cần.

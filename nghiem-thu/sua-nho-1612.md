# sua-nho-1612 — báo cáo (15/12/2026, phiên con cloud)
- Kết luận: 2 PR nháp (việc 1, 2), việc 3 không PR (kết luận được lees, xingguang chưa có tờ), việc 4 BỊ CHẶN (PDF FPT chỉ ở máy Windows, host bị proxy cloud chặn).
- Gốc so: main 3ef7c636. Bidhist tải 15/12/2026 17:09:11 UTC (1.630 doc, 990 gói, 1.129 lượt), dùng chung cho mọi lượt đo top 30.
- **Việc 1 — #1784** (`claude/easygen-to-chung` @ 7ce36c512): tờ Woodward n1004 là MỘT tờ chung easYgen-600 / 800 (174 dòng chung,
  6 dòng riêng mỗi model). Dòng "| X | 166 | x 45 | mm3" (của 600: 209 × 166 × 45) rơi về cả hai vì chữ "X" hoa → ngoại lệ tường
  minh `CTL_LINE_MODELS` (NCC + n + dòng nguyên văn → EASYGEN600). Bẫy ghi ở suppliers/CLAUDE.md.
  - Fact BĐK (mọi bảng `controller_maker`): 105.893 → 105.892, mất đúng 1 (EASYGEN800 dòng 68). modelFacts mọi khoá: 231.788 → 231.787.
  - controllers-features 9.145 = 9.145 giống hệt; bản chuẩn 11.521 doc, 0 đổi; spec-diff khác 0; verify 0 lỗi; quality không xấu đi;
    test suppliers 3.708 đạt 0 lỗi; CI trên 7ce36c51: suppliers, server xanh.
  - Top 30: 1.129 / 1.129 lượt giống hệt main (top, điểm, `all`, `dropped`); 0 vào / 0 ra.
- **Việc 2 — #1786** (`claude/valves-per-cylinder` @ 55c857959): "Valves per Cylinder | 4" (số xu páp mỗi xi lanh) thành `cyl` 4.
  Sửa: mục `cyl` của `SPECS` (web/catalog.js) loại nhãn xu páp mỗi xi lanh. Brief ghi "9 ô": quét mọi bản ghi có nhãn chứa "valve"
  thấy 9, trong đó 8 sai (weichai-power n111 / n129 + bản chép weichai-heavy-machinery n102 / n103) và 1 đúng (Baudouin 1021
  "N° of Cylinders / Valves | 6 / 24", giữ).
  - spec-diff: khác 8, đều "cyl 4 → ∅", đảo vai 0 → 0. modelFacts: mất đúng 8 fact cyl. Bản chuẩn: 4 doc (6WH32D3000-7.2 / -7.5,
    8WH32D4000-7.2 / -7.5) bỏ `cylinders` = 4, không doc nào khác. quality không xấu đi. verify 0 lỗi. Test 3.707 + 293 đạt 0 lỗi.
    CI trên 55c85795: suppliers, web, server, spec-diff, khong-cat-chu xanh.
  - Top 30: 1.129 / 1.129 lượt giống hệt (top, điểm, `all`, `dropped`); không lượt nào có động cơ WH32D trong danh sách.
- **Việc 3 — không PR.** lees-power n113 (LSC66S3 "4BTA3.9-G2(M)", LSC140S3-6 "6BT5.9-G2(M)"): tờ của chính hai tổ máy n1015 /
  n1032 ghi "| Model………4BTA3.9-G2(M) |" / "6BT5.9-G2(M)" và "| Engine governor………Electronic |", "Governor - electronic isochronous"
  ⇒ "(M)" KHÔNG là điều tốc (Mechanical) theo chính tờ → theo luật điều phối (ngoại lệ chỉ khi "(M)" = điều tốc) giữ nguyên.
  Tờ không ghi nghĩa "(M)": không suy. xingguang-jiangsu n101 (XG66S3 "4BTA3.9-G2(M)"), n102 (XG138S3-6 "6BT5.9-G2 (M)"), n130
  (XG140S3-6 "6BT5.9-G2 (M)"): repo không có tờ PDF (bảng chỉ ghi "PDF"), cloud không tải được starlightgenset.com (proxy 403) → giữ.
- **Việc 4 — BỊ CHẶN.** FPT R24 datasheet (e0d9bdc9) + tờ unregulated mới (af5fa2e3): `www.fptindustrial.com` bị proxy cloud chặn
  (connect_rejected 403); PDF chỉ ở `genbid-work\datasheet-hang\dong-co\R24…` máy Windows; repo không có chữ / ảnh. Không lách.
- Không nhắn được phiên điều phối (send_message: elevated_session_untrusted_device); mọi thứ ghi ở đây + trang-thai + cau-hoi.
- Câu cho Khoa (`cau-hoi/sua-nho-1612.md`): C1 chốt ngoại lệ easYgen (đề xuất chốt); C2 hai dòng ghép cột n1004 còn lại (đề xuất để
  nguyên tới khi đọc số nguồn / kích thước BĐK); C3 tải tờ xingguang trên máy Windows (đề xuất có); C4 đường làm FPT R24 (đề xuất
  máy Windows đẩy chữ -bbox + ảnh lên nhánh tạm).
- Phép kiểm: TỰ CHẠY mọi phép (script riêng ở thư mục tạm, không commit): controllerSheetFacts / modelFacts / bản chuẩn / features /
  nhãn "valve" trước ↔ sau, spec-diff, verify, quality --check, node --test, do-gop ×3. CI: chỉ dùng để xác nhận xanh (link ở PR).
-
-
-
-
-
-

## Chi tiết
### Việc 1 — dòng tờ n1004 (sources/woodward/1004.md dòng 73–81)
```
| Case Dimension | easYgen-600: | 209                       → 600
| X | 166 | x 45 | mm3                                      → trước: 600 + 800; sau: 600
| (Reverse polarity protected) | Supply. | easYgen-800: | 237 → 800 (chưa sửa: "Supply." là của cả hai, C2)
| x | 172 | x 45 | mm3                                      → 800
| Maximum supply voltage | Short Time 80 V (5-10 s); Long T. 50 V → cả hai
| Panel Cutout | easYgen-600: | 186                          → 600
| x | 141 | mm2                                             → 600
| Minimum supply voltage | 6.5 V | easYgen-800: | 214        → 800 (chưa sửa: 6,5 V là của cả hai, C2)
| x | 160 | mm2                                             → 800
```
### Việc 2 — 8 ô đổi (spec-diff, `cyl` 4 → ∅)
| NCC | n | động cơ | dòng nguồn |
|---|--:|---|---|
| weichai-power | 111 | 6WH32D3000-7.5 | `| WPGC3600B4 | 6WH32D3000-7.5 | 193 | 4 | 3000/750 | 3600/2880 | Mechanical unit pump` |
| weichai-power | 111 | 6WH32D3000-7.2 | `| WPGC2880B46 | 6WH32D3000-7.2 | 193 | 4 | 3000/720 | 3600/2880 | Mechanical unit pump` |
| weichai-power | 129 | 8WH32D4000-7.5 | `| WPGC4800B4 | 8WH32D4000-7.5 | 257 | 4 | 4000/750 | 4800/3840 | Mechanical unit pump` |
| weichai-power | 129 | 8WH32D4000-7.2 | `| WPGC3840B46 | 8WH32D4000-7.2 | 257 | 4 | 4000/720 | 4800/3840 | Mechanical unit pump` |
| weichai-heavy-machinery | 102 | 8WH32D4000-7.5 | như weichai-power n129 dòng 1 |
| weichai-heavy-machinery | 102 | 8WH32D4000-7.2 | như weichai-power n129 dòng 2 |
| weichai-heavy-machinery | 103 | 6WH32D3000-7.5 | như weichai-power n111 dòng 1 |
| weichai-heavy-machinery | 103 | 6WH32D3000-7.2 | như weichai-power n111 dòng 2 |
Tiêu đề cột (cả 4 bảng): `| Genset Model | Engine Model | Displacement (L) | Valves per Cylinder | Continuous Power/Speed (kWm/rpm) | Continuous Power (kVA/kW) | Technical route`.
Nhãn Hán 单缸气门数 / 气门数 (chenxing-weifang, weichai-heavy-machinery) chưa bao giờ có khoá (specKey null), không đổi.
### Bẫy mới
- Nền cloud: lệnh nền mặc định dừng sau 30 phút (do-gop ~50 phút → đặt timeout 2 giờ); hai do-gop + hai spec-standard + test cùng lúc
  hết RAM 15 GB (do-gop đỉnh ~5,6 GB). Tệp phần của do-gop bỏ khi commit / bidhist khác (--save-bidhist ↔ --bidhist tính khác).

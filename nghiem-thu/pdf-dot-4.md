# PDF đợt 4 — 30 NCC nhỏ, tờ PDF có lớp chữ (13/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Bước 1 XONG: tải + tách chữ trên Actions, nhánh `pdf-dot-4/tai` (run 49106844362, 4 máy, 2 s / tệp, robots.txt, chỉ chữ, không PDF). 2.927 link (mục `pdf` của `khao-sat/ket-qua/<id>.json`), 2.739 tờ tách chữ, 30 / 30 job xanh.
  Từ chối: **shanhua dừng ở HTTP 429** (link ecommons.cornell.edu trong danh sách của shanhua; 26 / 97 tờ đã tách, KHÔNG lách, KHÔNG chạy lại). 0 lần 401 / 403 / CAPTCHA. 404: genesal 30, gfe 27, rehlko 3, genlitec 2, mpmc / powerco 1.
- rehlko-controls: 0 model, cùng site rehlko → chỉ tải rehlko (một lần).
- Bước 2 XONG: bảng xếp loại ở mục 1 (dưới). Tóm lại: 11 NCC có tờ MỘT tổ máy đọc được (genlitec, mpmc-powertech, gfe-power, biao-xiamen, shanhua, younes-bros, maverick, powerco, genesal, plus-power, repower-gas / jichai: máy khí); 4 NCC chỉ có bảng nhiều model (deman, aj, kingway, rehlko: cần bộ đọc catalog từ chữ của #1626, chưa vào main); 13 NCC chỉ tài liệu chung / sản phẩm khác; ảnh để đợt 3: gfe 77, denyo 16, biao 8, caterpillar 2.
- fengmao-weifang (NCC ô ước nhiều nhất, 864): KHÔNG nạp — 117 tờ là trang bán hàng in ra PDF, "Model Number" ghi dải công suất ("100KW", "30-1000KW"), tiêu đề và số không khớp nhau.
- Bước 3: PR 1 XONG — **PR nháp #1646** `pdf-dot-4/pr1`, SHA **61fe113d** (base main 0d72ecc5): mpmc-powertech 373 tờ (546 bản ghi, toàn model mới) + gfe-power 32 tờ (30 mới, 2 bảng cũ cùng URL đọc lại). Bộ đọc `mpmcM` (2 mẫu) + `gfeG`.
- Kiểm PR 1: mã riêng 12.904 giá trị có nguyên văn trong chữ đúng tờ → 0 thiếu; nhãn / ô / công suất / tần số / mã 10.780 mục → 0 sai thật. spec-diff 0 đổi, 630 thêm; theo nội dung 0 mất (26 "mất" là ghép theo vị trí bảng), đảo vai 0, chuẩn hoá 0. verify 0 lỗi · quality qua · tab-to-may-so 0 lệch · test 3.151 đạt / 0 lỗi / 2 bỏ qua. Top 30: đang đo.
- Ô mâu thuẫn nguồn bỏ bằng `drop` tường minh: mpmc 11 (nén D1146T, 12V4000 G23, QSK38-G1 / G8, QSNT-G6 / G4X, QSK19-G12, 2206D-E13TAG3; nòng 404J-22G; YC6K600-D30 dung tích + nòng), gfe 3 ô (2206A-E13TAG2 dung tích; 1106A70TAG2 dung tích + nòng; 2 ô nòng 8M33G… còn lại thuộc bảng tờ CŨ, không đổi). Số một nguồn: mpmc 213, gfe 7 (`.tsv`, loại `mot-nguon`).
- Còn lại (bàn giao nếu hết bộ nhớ): biao-xiamen, genlitec, shanhua, younes-bros, maverick, powerco, genesal, plus-power, repower / jichai (khí).

**Câu cần Khoa quyết (kèm đề xuất)**
1. shanhua 429: chạy lại phần còn lại (71 tờ) sau vài giờ, bỏ link ngoài site (cornell.edu)? Đề xuất: có, lượt sau chỉ link host shanhuachina.cn.
2. gfe-power 67 model có 2–3 bản tờ khác chữ ("_new", "_unbranded_datasheet", "Updated_Fuel_Lines"): đang không nạp (luật "đúng một tờ"). Đề xuất: nạp MỘT bản khi mọi số đọc ra (công suất, động cơ, đầu phát, thông số) giống hệt nhau; khác số thì không.
3. 4 NCC chỉ có bảng nhiều model (deman 11 tờ, aj 1, kingway 1, rehlko 2): đọc bằng `catalog-text.mjs` sau khi #1626 vào main? Đề xuất: có, PR riêng sau.

## 1. Xếp loại 30 NCC (bước 2, trước khi viết bộ đọc)
| NCC | tờ chữ / link | loại | ghi chú |
|---|---|---|---|
| genlitec | 422 / 424 | **tờ tổ máy đọc được** | "\| Model \| GPC100S6 \| GPC100D6" (bản cách âm / trần) + trang động cơ "MODEL: CUMMINS 6BT5.9-G2"; 306 tờ có tên model web. 95 bảng tờ cũ "Datasheet: Download as PDF" (bẫy keepOld) |
| mpmc-powertech | 457 / 459 | **tờ tổ máy đọc được** | "Model: MCL1000(S)-1" / "Powered by Cummins", bảng điện áp × kVA / kW, "Engine Specifications"; tên MCL / MPL / MYC / MDS / MK / MU / MMH chưa có trên web (web: MS… / MP…) → model mới |
| gfe-power | 642 / 669 | **tờ tổ máy đọc được** + ảnh + hãng khác | "GFE550CSC (Canopied)" + hãng / model động cơ, đầu phát; 77 ảnh (đợt 3); tờ "\| Model : \| 6M33G…" là tờ động cơ hãng (không nạp); 55 bảng tờ cũ |
| biao-xiamen | 85 / 93 | **tờ tổ máy đọc được** | "Fujian Biao Group \| UKKMS®", "\| Genset Model \| UW80", động cơ UK737-G9A (họ UK của biao); tên UW… chưa có trên web; 8 ảnh |
| shanhua | 26 / 97 (429) | **tờ tổ máy đọc được** | "机组型号 \| HL100GF" (Shandong Huali = tên pháp nhân của shanhua); 2 tờ Perkins ElectropaK (hãng khác) |
| younes-bros | 111 / 112 | **tờ tổ máy đọc được** | "YBC 320 – 6LTAA9.5G1"; web chỉ 1 model → model mới |
| maverick-generators | 8 / 8 | **tờ tổ máy đọc được** | AGF-…S, 7 tờ khớp 7 model web |
| powerco-systems | 104 / 109 | tờ hai model + **hãng khác** | "PCS1250P - PCS1700P" (một tờ hai model); tờ đầu phát TAL / ECP / S…L…D là tờ hãng Leroy-Somer / Mecc Alte / Stamford (không nạp) |
| genesal-energy | 19 / 49 | tờ tổ máy đọc được | "GEN14,5K" + "GEN14,5KC" (hai tên một tờ), ba thứ tiếng, dấu phẩy thập phân; 30 × 404 |
| plus-power | 202 / 202 | tờ tổ máy + bảng nhiều model | 86 tờ "Features … \| Model: \| IU22" (hai cột đan dòng, "Model:" thứ hai là động cơ); 116 tờ bảng series (catalog) |
| repower-gas / jichai-huanneng | 10 / 5 | tờ tổ máy KHÍ | "Model of genset \| 300GF-T", "1000GF9-Z" 6300 V; nhiên liệu khí |
| caterpillar | 142 / 144 | tờ hãng của chính NCC + sản phẩm khác | ~10 tờ "Cat® 3512B Diesel Generator Sets" (tên theo động cơ), còn lại xe mỏ / máy thuỷ |
| denyo | 97 / 114 | chủ yếu tài liệu chung | hướng dẫn sử dụng tiếng Nhật; 16 ảnh |
| deman-power, aj-power, kingway-power, rehlko | 11 / 2 / 1 / 14 | bảng nhiều model (catalog) | chờ bộ đọc catalog từ chữ (#1626) |
| fengmao-weifang | 117 / 117 | tài liệu chung | trang bán hàng in PDF, "Model Number" = dải công suất |
| cat-tianjin, endress, lance, pramac, yongcai, sanyu, innio, shengfeng, huachai, nanni, hyundai | 7 / 20 / 2 / 51 / 6 / 3 / 10 / 1 / 4 / 132 / 45 | tài liệu chung / sản phẩm khác | sổ tay chọn máy, case study, hướng dẫn BĐK SmartGen, catalogue, máy thuỷ (nanni), máy xăng / dụng cụ (hyundai), tờ "Makawa Power" (shengfeng) |

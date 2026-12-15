# comap-khe-cam — khe cắm mô-đun ComAp theo manual (15/12/2026)

TÓM TẮT (30 dòng cố định)
1. PR nháp: xem trang-thai/comap-khe-cam.md (số PR + SHA chốt). Nhánh feat/comap-khe-cam, KHÔNG merge.
2. Nạp `khe` vào `manualFindings` của suppliers/cn/comap.json cho 12 model có manual ghi số khe:
   AMF25 / AMF20 / MRS16 / IG200 / IG4 200 / IG500 / IG500 G2 / IG1000 / IL AMF25 SW1.9 = 2 khe;
   AMF8 / AMF9 / IL AMF20 SW1.9 = 1 khe. Mỗi khe ghi trang manual + cặp cắm cùng lúc (bảng tổ hợp là HÌNH, đọc ảnh trang).
3. Không có `khe` (manual không ghi số khe → vẫn "cần xác nhận"): IL-NT AMF20 / AMF25, IG-NTC GC / BaseBox (không mô-đun cắm khe).
4. InteliNano AMF5 / InteliSys Gas: KHÔNG có manual trên máy (đã tìm genbid-work, Downloads, Documents, Desktop). Không tải comap-control.com.
   Datasheet n1021 (đã có trong repo) ghi InteliNano AMF5 MỘT khe; InteliSys Gas datasheet không ghi khe. Chưa nối → câu C2.
5. Repo chỉ có lời kết luận + tên manual + trang; câu nguyên văn ở máy: genbid-work\bdk-datasheets\comap\trich-manual\khe-cam.md.
6. Luật (`slotFit`): ok (đủ khe + mọi cặp manual ✓) / no (quá số khe hoặc cặp ✗) / unknown (không số khe, cặp manual không nêu, mô-đun ngoài).
   pairScore: cặp ≥ 2 mô-đun chỉ đạt khi ok; bestPair + commModules bỏ cặp "no"; moduleChecks khi quá khe giữ mô-đun đã có,
   thêm mô-đun mới theo số phần phục vụ, phần còn lại "cần xác nhận" ghi rõ số khe + trang. Mô-đun chưa có tờ (EM-BIO8-EFCP) giữ cần xác nhận.
7. Test: comap-khe-cam.test.mjs (9 test mới), comap-mo-dun.test.mjs sửa 2 test dùng doc bỏ `khe`; nhóm comap/ctl/bdk/schema/readers 164 pass;
   verify 438 bản ghi 0 lỗi.
8. Đo bộ thấp nhất đủ (lowestCtlRows) trên 228 model BĐK × 828 chữ HSMT/lô có tên truyền thông, main 1915424c7 ↔ nhánh:
   bộ chọn đổi 38 gói, TẤT CẢ hãng ComAp, hãng khác 0 đổi. Dòng: 404 tăng số đạt, 40 giảm, 54.316 giữ.
9. 36 / 38 gói đổi nằm trong 31 (HSMT) + 10 (lô) gói từng đổi ở #1695. Lý do chung: ở main cặp 2 mô-đun trên AMF25 / IG500 G2
   là "chưa rõ khe" nên bộ không manual (InteliSys Gas, InteliNano AMF5, InteliSys NTC + InternetBridge-NT, IG NTC BaseBox) hoặc
   IG500 G2 một mô-đun thắng; nay AMF25 / IG500 G2 có 2 khe + cặp ✓ ở manual nên đạt đủ và là bộ thấp nhất đủ.
   38 = 29 HSMT + 9 lô; 36 thuộc 41 gói của #1695 (27 HSMT + 9 lô), 5 gói còn lại của #1695 giữ bộ.
   - InteliSys Gas → AMF25 (+2 mô-đun): 12 HSMT + 4 lô; InteliNano AMF5 → AMF25: 4 HSMT + 4 lô, → IG500 G2: 1 HSMT (IB2300027083_0);
   - InteliSys NTC + IB-NT → IG500 G2: 3 HSMT, → AMF25: 1 HSMT; IG NTC BaseBox → AMF25: 1 HSMT;
   - IG500 G2 + RS232-485 → AMF25 (bậc thấp hơn, nay đủ với 2 mô-đun): 4 HSMT;
   - IB2300296794 (HSMT + lô): vẫn IG500 G2, 9/10 → 10/10 nhờ cặp 4G + RS232-485 nay đạt.
   - 2 gói ngoài 31 + 10: IB2300319233_0 (IG500 G2 5/6 → 6/6), IB2500571943_0 (AMF25 8/9 → 9/9): cùng bộ, chỉ tăng số đạt.
10. Dòng giảm (40): AMF8 / AMF9 (1 khe) — main tính đạt cả 4G + Ethernet (2 mô-đun), nay chỉ giữ 4G, Ethernet "cần xác nhận".
11. IG500: bảng tổ hợp KHÔNG có CM-Ethernet (danh sách mô-đun có nêu) → cặp có CM-Ethernet "unknown"; 14 dòng tăng đều là 4G + RS232-485.
12. IG1000: bảng ghi CM-4G-GPS, danh sách ghi CM2-4G-GPS → không gộp tên, cặp có CM2-4G-GPS "unknown" (câu C3).
13. Bẫy ghi ở suppliers/CLAUDE.md: commModules chạy TRƯỚC moduleChecks → bộ một khe giữ mô-đun 4G / Ethernet đã chọn
    dù CM-RS232-485 phục vụ nhiều phần hơn.
14. Bảng đầy đủ: nghiem-thu/comap-khe-cam-bo-chon.tsv (38 gói, cột đánh dấu 1695), comap-khe-cam-dong.tsv (444 dòng đổi).
15. Câu hỏi: cau-hoi/comap-khe-cam.md (C1 quá khe nên "không đạt"?, C2 InteliNano / InteliSys theo datasheet?, C3 tên IG1000).
16. Dữ liệu đo (chữ HSMT, không commit): scratchpad phiên, low-main.json / low-sau.json.
17. Worktree tạm wt-comap-khe-main đã xoá sau đo.
18.
19.
20.
21.
22.
23.
24.
25.
26.
27.
28.

## Bảng số khe theo manual (kết luận, tên manual + trang)

| Bộ | Số khe | Trang số khe | Trang bảng cặp | Ghi chú |
|---|---|---|---|---|
| InteliLite 4 AMF25 | 2 | 882 (setpoint Slot A/B 528) | 882–883 | CM3-Ethernet, CM2-4G-GPS, CM-RS232-485, EM-BIO8-EFCP; mọi cặp khác loại ✓; EM-BIO8-EFCP đo chạm đất chỉ khe A (891) |
| InteliLite 4 AMF20 | 2 | 626 (342) | 627 | như AMF25 |
| InteliLite 4 AMF8 | 1 | 563 (303) | — | |
| InteliLite 4 AMF9 | 1 | 653 (365) | — | khe A 662 |
| InteliLite 4 MRS16 | 2 | 803 (476) | 803 | khe A 812 |
| InteliLite AMF25 SW1.9 | 2 | 731 (350–351) | 731 | đời cũ: CM-Ethernet, CM-4G-GPS, CM-GPRS, CM-RS232-485, EM-BIO8-EFCP; ✗ CM-4G-GPS ↔ CM-GPRS |
| InteliLite AMF20 SW1.9 | 1 | 557 (268) | — | |
| InteliGen 200 | 2 | 862 (452–453) | 863 | như AMF25 SW1.9 |
| InteliGen4 200 | 2 | 830 (493) | 830 | khe A 840 |
| InteliGen 500 | 2 | 944 (500–501) | 944 | bảng không có CM-Ethernet |
| InteliGen 500 G2 | 2 | 1276 (637) | 1276 | khe A 1285 |
| InteliGen 1000 | 2 | 1327 (831–832) | 1327 | mô-đun cắm từ phần cứng 01.01 (35, 1327); chỉ RS485 |
| IL-NT AMF20 / AMF25 | không đếm được | Reference Guide 2.2: 7, 11–13, 15, 17 | — | không `khe` |
| IG-NTC GC / BaseBox | không mô-đun cắm khe | 88–89, 190 | — | IB-NT / I-LB+ là thiết bị ngoài |

Mọi manual 2 khe có cảnh báo hai mô-đun cùng loại thì một bị bỏ (khớp ✗ đường chéo của bảng).

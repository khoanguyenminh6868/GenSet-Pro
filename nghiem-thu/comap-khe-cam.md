# comap-khe-cam — khe cắm mô-đun ComAp theo manual (15/12/2026)

TÓM TẮT (30 dòng cố định)
1. PR nháp #1760, nhánh feat/comap-khe-cam, SHA chốt d54af8d4d72f719ddafbbaa33efec74e2412890c (CI xanh). KHÔNG merge.
2. `khe` trong manualFindings cho 12 model manual ghi số khe: 2 khe AMF25 / AMF20 / MRS16 / IL AMF25 SW1.9 / IG200 / IG4 200 /
   IG500 / IG500 G2 / IG1000; 1 khe AMF8 / AMF9 / IL AMF20 SW1.9. Cặp cắm cùng lúc theo bảng tổ hợp (hình, đọc ảnh trang).
3. Không `khe`: IL-NT AMF20 / AMF25 (không đếm được), IG-NTC GC / BaseBox (không mô-đun cắm khe) → vẫn "cần xác nhận".
4. Khoa 15/12 đáp: C1 hết khe → KHÔNG ĐẠT (ghi số khe + trang); chỉ chưa rõ cặp → cần xác nhận. C2 InteliNano AMF5 một khe theo
   datasheet [comap 1021] (`SHEET_SLOTS`, ba mô-đun của bảng mô-đun cắm; không kết luận chức năng). InteliSys Gas giữ. C3 IG1000 giữ.
5. Repo chỉ lời kết luận + tên manual + trang; câu nguyên văn ở genbid-work\bdk-datasheets\comap\trich-manual\khe-cam.md.
6. Test: comap-khe-cam (mới), comap-mo-dun, comap-manual: 31 pass; nhóm comap / ctl / bdk / schema / readers 142 + 24 pass; verify 0 lỗi.
7. Đo lowestCtlRows main 920f39a49 ↔ nhánh fea9e9d1e (code = d54af8d4d) trên 828 chữ HSMT / lô có tên truyền thông, 228 model:
   bộ chọn đổi 54 gói (40 HSMT, 14 lô), TẤT CẢ ComAp, hãng khác 0. Dòng: 404 tăng số đạt, 71 giảm, 54.285 giữ; 992 dòng đổi
   (gồm 517 dòng chỉ đổi "chưa rõ" → "không đạt (hết khe)", cùng số đạt).
8. 41 gói của #1695: 38 đổi bộ (28 HSMT + 10 lô), 3 giữ (IB2500143055_0, IB2500240658_1, IB2600603983_0).
9. Gói đổi theo loại (HSMT / lô):
   - InteliSys Gas → AMF25 (+2 mô-đun nay đạt): 12 / 4 (đều thuộc #1695);
   - InteliNano AMF5 → AMF25: 11 / 8 (5 + 5 thuộc #1695); → IG500 G2: 1 / 0; → InteliSys Gas: 2 / 0; → IG NTC BaseBox: 1 / 0;
     → InteliDrive: 1 / 1 (IB2400503492, xem mục 11);
   - InteliSys NTC + IB-NT → IG500 G2 3, → AMF25 1; IG NTC BaseBox → AMF25 1; IG500 G2 + RS232-485 → AMF25 4 (đều #1695);
   - cùng bộ, chỉ tăng số đạt: IG500 G2 2 HSMT + 1 lô (IB2300296794, IB2300319233), AMF25 1 (IB2500571943).
   Lý do: main tính cặp 2 mô-đun trên AMF25 / IG500 G2 là "chưa rõ khe" và cho AMF5 hai mô-đun; nay AMF25 / IG500 G2 đạt
   với cặp manual ✓, AMF5 chỉ một mô-đun (C2) nên mất một phần → bộ khác thắng.
10. Dòng giảm 71: AMF8 20, AMF9 20 (1 khe, mất mô-đun thứ hai), AMF5 31 (C2: mất CM3-Ethernet, Ethernet / RS485 thành chưa rõ).
11. CẦN BÁO (lỗi có sẵn, lộ ra): InteliDrive (bộ điều khiển ĐỘNG CƠ, CLAUDE.md: không tính là BĐK tổ máy) có dòng trong
    lowestCtlRows ở cả main (IB2400503492: 5/5, bậc null). Main chọn AMF5 vì bậc 1 < null; nay AMF5 4/5 nên InteliDrive thắng.
    Chưa sửa trong PR (đổi ứng viên của lowestCtlRows là việc khác) → câu C4.
12. IG500: bảng tổ hợp không có CM-Ethernet → cặp có CM-Ethernet "unknown"; IG1000 CM-4G-GPS ≠ CM2-4G-GPS (C3).
13. Bẫy ghi ở suppliers/CLAUDE.md: commModules chạy trước moduleChecks (bộ một khe giữ mô-đun đã chọn); idx.size = 16 + SHEET_SLOTS;
    bestPair tham lam: AMF25 cặp 4G + Ethernet thì RS232 "không đạt (hết khe)" dù cặp 4G + RS232-485 cũng 4/5.
14. Bảng đầy đủ: nghiem-thu/comap-khe-cam-bo-chon.tsv (54 gói, cột 1695, chưa rõ, không đạt hết khe), comap-khe-cam-dong.tsv (992 dòng).
15. Câu hỏi: cau-hoi/comap-khe-cam.md (C1–C3 Khoa đã đáp; C4 InteliDrive mới).
16. Dữ liệu đo (chữ HSMT, không commit): scratchpad phiên (low-main2.json / low-sau2.json). Worktree tạm wt-comap-khe-main đã xoá.
17.
18.
19.
20.
21.
22.
23.
24.
25.
26.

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
| InteliNano AMF5 (datasheet) | 1 | tờ [comap 1021] | — | C2; CM-RS232-485, CM2-4G-GPS, CM3-Ethernet |
| IL-NT AMF20 / AMF25 | không đếm được | Reference Guide 2.2: 7, 11–13, 15, 17 | — | không `khe` |
| IG-NTC GC / BaseBox | không mô-đun cắm khe | 88–89, 190 | — | IB-NT / I-LB+ là thiết bị ngoài |

Mọi manual 2 khe có cảnh báo hai mô-đun cùng loại thì một bị bỏ (khớp ✗ đường chéo của bảng).

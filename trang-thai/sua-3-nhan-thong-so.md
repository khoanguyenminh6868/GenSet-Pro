# sua-3-nhan-thong-so (phiên con cloud: 3 nhãn Khoa duyệt 12/12/2026)
- 2026-12-12 ~10:05Z: XONG. PR NHÁP #1491 (nhánh `claude/sua-3-nhan-thong-so`, đầu nhánh c9674d0f), CHỒNG trên #1484 (gốc 09e6c781). CI xanh. Không merge.
- Mục 1: 124 thông số airflow → coolAir (himoinsa 68, himoinsa-china 56). Mục 2: westinpower +141 intakeAir. Mục 3: longhong 15 ô → vAdjust (chỉ đổi sheetFacts, bản ghi không đổi).
- spec-diff: 265 đổi đúng 3 nhóm, mất 0, đảo vai 0; bản chuẩn 71 / 9.870 doc, chỉ 3 trường; verify 0 lỗi; quality --check đạt; test suppliers 2.699 / 0.
- do-gop top 30: 152 / 995 lượt đổi (79 đổi tập, 23 đổi hạng 1), MỌI lượt do −3 điểm ở cấu hình dùng 5 đầu phát mất fact airflow (S0L1L1, S0L1P1, PI044H, S0L2F1, S1L2J1).
- Báo cáo: nghiem-thu/sua-3-nhan-thong-so.md + .tsv (265 ô đổi, 52 ô giữ + lý do, 71 doc bản chuẩn, 152 lượt do-gop).
- Chờ Khoa: (1) đọc "Alternator fan air flow" vào alternator.air_flow (đề xuất có, đo lại); (2) westinpower "L/min" nghi sai đơn vị (đề xuất để "chưa đọc được"); (3) soát 23 lượt đổi hạng 1.
- Khi #1484 merge: gộp origin/main vào nhánh #1491. Không việc bị chặn.

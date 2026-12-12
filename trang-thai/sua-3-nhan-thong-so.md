# sua-3-nhan-thong-so (phiên con cloud: 3 nhãn + lượt 2, Khoa duyệt 12/12/2026)
- 2026-12-12 ~11:00Z: XONG lượt 2. PR NHÁP #1491, đầu nhánh b8f1069d (từ 6b49a74a; #1484 đã merge, đã gộp main). CI XANH (suppliers, spec-diff, web, server). Không merge, chờ phiên soát độc lập.
- Lượt 2: "Alternator fan air flow" → airflow đầu phát (124 thông số; 5 đầu phát có lại số gió của chính mình); westinpower 79 ô "L/min" → chưa đọc được (unitDoubt), 62 ô m³ giữ; shanhua 87 dòng "(电压整定范围)" → vAdjust (91 thông số + sheetFacts).
- hipower 31 ô "scfm": luật hiện có coi là mã → giữ chưa đọc được (trước / sau như nhau).
- do-gop top 30 main ↔ nhánh: 995 / 995 lượt GIỐNG TỪNG BYTE (152 lượt đổi của lượt 1 về hết, 0 đổi hạng 1).
- spec-diff main ↔ nhánh: 356 bản ghi / 480 thông số, đúng các nhóm, mất 0, đảo vai 0; bản chuẩn 87 doc, 4 trường; verify 0 lỗi; quality đạt; test suppliers 2.700 / 0.
- Báo cáo: nghiem-thu/sua-3-nhan-thong-so.md + .tsv (480 ô đổi, 111 ô giữ + lý do, 87 doc bản chuẩn, do-gop 0 lượt).
- Không câu chờ Khoa, không việc bị chặn.

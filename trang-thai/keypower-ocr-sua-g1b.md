# keypower-ocr-sua-g1b
- 12/12/2026 ~13:25 UTC. XONG sửa PR #1494 theo soát lần 2 (G1b lỗi chặn + N1, N2, N3). DỪNG. Chưa chạy giai đoạn 2, không đọc tờ mới.
- PR nháp #1494, nhánh `ocr/keypower-c1-c2`, đầu nhánh 40c62fb6 (đẩy thẳng, không PR mới, KHÔNG merge). CI xanh (CI, test-suppliers); push không kích hoạt "Sheets PDF OCR".
- G1b: runner thoát 3 khi còn tờ chưa chốt / `_gate-*.json` hỏng; gate ghi `_dung.json` nêu tệp hỏng; JSON ghi `.part` rồi đổi tên. Ca C / D / E / K của người soát đều chặn; test đỏ khi bỏ từng phần sửa.
- N1: ngưỡng max(min(25 %, 50 % kỳ vọng), 3σ); max(25 %, 50 %, 3σ) bị bác vì kém nhạy hơn. Mất nhãn tính khi trường in trên ≥ 80 % tờ cùng nhóm. N2: kéo đầu nhánh trước khi đọc. N3: ô định danh tờ C1 vào soát (p249, p268, p310).
- `--rejudge` 48 tờ (493f66ac): 0 / 1.907 trường keep đổi, 0 tờ đổi nhận / loại. Test 2.743 (0 lỗi, 2 bỏ qua), verify 0 lỗi.
- Báo cáo `nghiem-thu/keypower-ocr-sua-g1b.md` + `.tsv`.
- Chờ Khoa: (A) ngưỡng theo nhóm + N1 (đề xuất nhận); (B) loại tờ khi mã động cơ khác trang (đề xuất nhận); N3 soát ô định danh tờ C1 (đề xuất có). Sau merge thì `--rejudge` `ocr/keypower-run` trước lượt đầu giai đoạn 2.
- Bị chặn: không.

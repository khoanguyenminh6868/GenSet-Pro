# dse-hai-cot (phiên con) — cập nhật 2026-12-07 20:35Z
- Xong: PR NHÁP #1345, nhánh `claude/dse-hai-cot`, đầu 9f6b4995 (gốc origin/main dde43bb9). Không merge.
- Lỗi: tờ DSE 1007 / 1009 / 1011 (DSE6010/20 MKII, DSE4610/20, DSE7210/20): chú thích ảnh "| DSE6010 MKII | 40 mA …" mở mục tới hết tờ → bản AMF mất chức năng chung. Sửa bằng luật ô nhãn model (chỉ tờ tiêu đề một mã hai model) + khối "<model> ONLY".
- Cặp controllerSheetFacts +239 / −7 chỉ ba tờ đó; features +23 / −0; bản chuẩn 3 doc, +13 giá trị, 0 đổi / mất; top 30 995 lượt 0 đổi (giống từng byte).
- Test mới dse-hai-cot.test.mjs; suppliers 2.391 đạt / 0 lỗi; verify 0 lỗi.
- Báo cáo: `nghiem-thu/dse-hai-cot.md` (+ `.tsv`).
- Chờ Khoa: không. Bị chặn: không. CI PR #1345 XANH (suppliers, server: success).

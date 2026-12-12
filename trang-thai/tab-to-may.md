# tab-to-may (phiên con cloud: tab Tổ máy của Danh mục, mục Tổ máy hồ sơ NCC, genset.voltage_adjust_range)
- 2026-12-12 ~12:30Z: XONG A, B, C. PR NHÁP #1490 (nhánh `claude/tab-to-may`, từ `claude/them-truong-chuan` #1484, đã gộp 09e6c781), đầu nhánh ea74f59c. Không merge.
- CI trên ea74f59c xanh: CI, spec-diff, test-api, test-web, test-suppliers. Xem trước Vercel: không có (Canceled by Ignored Build Step, chỉ main deploy).
- So toàn bộ: danh sách tab = bản chuẩn 32.937 / 32.937 model, 0 lệch; chi tiết vẽ 281.857 / 281.857 giá trị (`node suppliers/tab-to-may-so.mjs`).
- Byte: danh sách 0; chi tiết một model ~0,8 KB tới trình duyệt / ~1 KB Supabase (dự phòng cả doc NCC tới 1,18 MB nếu PostgREST không nhận khoá trong ngoặc kép: kiểm `via` sau deploy).
- C: bản chuẩn 9.870 doc y gốc ngoài trường mới; genset.voltage_adjust_range 0 → 2 model. Gợi ý cấu hình không đổi (catalog.js không đụng).
- Báo cáo: nghiem-thu/tab-to-may.md (+ .tsv, ảnh nghiem-thu/tab-to-may/*.png).
- Chờ Khoa: 5 câu đầu báo cáo (vị trí tab, shanhua 电压整定范围, bảng dải chỉnh không đọc, kiểm `via` sau deploy, luật spec-value cho trường mới).
- 2026-12-12 10:10Z: #1484 đã merge (5b6b4578); đã gộp main vào nhánh (gỡ xung đột spec-fields.json / suppliers/CLAUDE.md, giữ cả hai phần), đầu nhánh mới 9267997b, diff chỉ còn phần tab-to-may. CI trên 9267997b xanh (CI, test-api, test-web, test-suppliers; spec-diff không chạy vì catalog.js không đổi so main), PR gộp được.
- 10:30Z: trần / vỏ thiếu một bản (AWT-P379 4.600 kg bản vỏ): lỗi BỘ ĐỌC catalog.js từ trước (khoá weight thứ hai cùng dòng bị bỏ), màn vẽ đủ bản chuẩn. Nghi 1.011 model / 6 NCC (nghiem-thu/tab-to-may-tran-vo.tsv). Không sửa ở PR này (câu 6 báo cáo). Không việc bị chặn.

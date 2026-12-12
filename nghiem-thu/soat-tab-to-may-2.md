# Soát độc lập ba PR tab Tổ máy (12/12/2026): #1531 → #1528 → #1530

KẾT LUẬN SƠ BỘ (ghi sau khi soát xong #1531; phần #1528 / #1530 và bản gộp ghi tiếp bên dưới khi xong):

## #1531 (SHA 6609c97a07d698452b8780272ad0afb976495775): ĐẠT, merge trước được
- (1) Tờ riêng: dựng lại độc lập trên bản gộp (main 2ab39785 + ba PR): mọi dòng nguồn không có `line` của mọi dòng tổ máy
  (3.041 tờ khác nhau, 80.098 dòng) so với `specTables` của NCC: 0 tờ không tìm thấy, 0 sai số nguồn `n`, 0 ô thiếu chữ theo đúng thứ tự,
  mọi ô có trong tệp nguồn `sources/<NCC>/<n>.md`, 0 thẻ HTML lạ. Thử dữ liệu độc: `<script>`, `"><svg onload>`, `<img onerror>`, `&amp;`,
  `javascript:` trong ô và tiêu đề đều bị escape (chữ hiện nguyên văn). Link nguồn đi qua `safeUrl` như cũ (chỉ http / https hoặc "#").
  Tải thêm khi mở: 0 KB (test bắt yêu cầu mạng: không có).
- (2) Gợi ý → chi tiết Tổ máy: mô phỏng độc lập trên MỌI dòng động cơ có tên tổ máy (47.031 lượt, main hôm nay): 47.031 / 47.031 `findRow` ra đúng
  dòng (cấu hình) chứa dòng nguồn đó, 0 rơi về khoá model, 0 không tìm thấy, 0 sai cấu hình (trên bản gộp với #1528). Back / Escape về Gợi ý:
  test của PR (máy tính + điện thoại 390) qua; không tìm thấy → đường cũ (hồ sơ NCC), qua với vai superadmin và member.
- (3) "Bảng gốc từ website": chỉ `isSuperadmin()` (so chữ "superadmin"). Thử cả bốn vai trò: superadmin thấy, member / owner / admin KHÔNG có `#supRawTables`,
  `data-spect`, `data-supline` (test của PR chỉ chạy superadmin + member; tôi chạy thêm owner + admin: 8 / 8 qua). Không link chết cho người thường.
  PR ghi đúng: "ẩn trên màn, không phải chặn quyền; specTables vẫn tải về máy".
- Test: Playwright riêng của PR + sup-spec-table + tab-to-may + sup-gensets + spec-std: 84 / 84 qua trên nhánh #1531.
- Lưu ý nhỏ (không chặn): thành viên thường vẫn thấy chữ nguyên văn của tờ riêng ở chi tiết Tổ máy (đúng ý duyệt (1)) và "Các dòng bảng ghi tổ máy này"; chỉ MỤC "Bảng gốc"
  của hồ sơ NCC bị ẩn. owner / admin cũng không thấy mục (đúng luật "chỉ superadmin").

# Ba việc màn hình (Khoa duyệt 12/12/2026) — PR #1531 (nháp), nhánh claude/ba-viec-man-hinh
SHA đầu nhánh (sẵn sàng soát): 6609c97a07d698452b8780272ad0afb976495775 · gốc origin/main 3bcb7a25 · chỉ sửa web/ (index.html, to-may.js, test, CLAUDE.md)

KẾT LUẬN: cả ba việc xong, test Playwright riêng 14/14 qua; gộp thử với #1528 KHÔNG xung đột, 34/34 test liên quan qua trên bản gộp.
(1) Chi tiết Tổ máy: dòng nguồn là tờ riêng nay hiện MỌI dòng của tờ (nhãn | giá trị nguyên văn từ specTables) + link nguồn ở cột Nguồn;
    12 dòng đầu hiện sẵn, phần sau gập trong "Mở hết N dòng" (tờ ≤ 14 dòng không gập).
    Đo mọi model: 2.486 model toàn tờ (brief ghi 2.485) + 280 một phần; 3.242 tờ, 84.803 dòng; 0 tờ không tìm thấy, 0 dòng thiếu chữ; 1.854 tờ gập.
    Tải thêm khi mở chi tiết: 0 KB (specTables đã có trên máy; test bắt mọi yêu cầu mạng lúc mở: 0). HTML một tờ trung bình 1,6 KB, lớn nhất 4,5 KB.
(2) Gợi ý cấu hình: bấm tổ máy tham chiếu → chi tiết Tổ máy đúng NCC + model (+ động cơ của cấu hình qua data-gseng, findRow).
    Back / Escape → về đúng Gợi ý (giữ chỗ cuộn), máy tính + điện thoại. Không tìm được → cách cũ (hồ sơ NCC; superadmin thấy dòng gốc tô sáng).
    Mô phỏng trên MỌI dòng động cơ có tên tổ máy: 47.020 / 47.020 tìm đúng dòng (cả trên bản gộp với #1528, chọn đúng dòng theo động cơ).
    Bẫy đã sửa: danh mục chưa dựng lúc bấm → mở sau await, phải navSync(), không thì Back đóng luôn gói.
(3) Hồ sơ NCC: "Cấu hình các model" → "Bảng gốc từ website", cuối trang (sau Nguồn), chỉ isSuperadmin(). CHỈ ẨN TRÊN MÀN: dữ liệu vẫn tải như cũ (đã ghi trong PR).
    Rà link / cuộn: chỉ supFocusRow (nay chỉ là đường dự phòng của (2)); người không phải superadmin chỉ mở hồ sơ, không link chết (test kiểm).
    NCC có bảng gốc mà 0 tổ máy: 104 / 333 (440 NCC). Vai trò: 45 genset_oem, 29 engine_maker, 18 alternator_maker, 9 controller_maker, 3 distributor;
    57 / 104 có bản ghi động cơ / đầu phát / BĐK. Danh sách: nghiem-thu/ba-viec-man-hinh.tsv. Không tự đổi quyết định.
Top 30 Gợi ý: không đổi — PR không đụng config-bot, catalog.js, spec-norm.js, candidates / modelFacts (chỉ giao diện web). Không đo lại bằng do-gop (không có doc-cache trên cloud).
Gộp #1528: không xung đột (hàm mới đặt riêng, Object.assign(api, extra) cuối to-may.js; index.html không đụng gsDetailHtml / gsMemo / renderGensets).
    #1528 merge trước → gộp main vào #1531, không cần sửa thêm (động cơ đã truyền sẵn).
Test toàn bộ web: 315 qua, 7 hỏng — 5 hỏng y hệt trên origin/main ở máy cloud (tải tệp / PDF), 2 qua khi chạy lại. Test node của test-web.yml qua.

CÂU CẦN KHOA QUYẾT:
Q1. 45 NCC genset_oem có bảng gốc mà 0 tổ máy: thành viên thường nay không thấy gì của các bảng đó (abz-power, meikangsi-sichuan, mhi-china…).
    Đề xuất: giữ ẩn như duyệt; nếu cần, việc sau là rà 45 NCC này xem bảng có tổ máy mà bộ đọc chưa ra (không làm trong PR này).
Q2. Đường dự phòng của (2) với thành viên thường chỉ mở hồ sơ NCC (không có dòng gốc để tô). Đề xuất: giữ (47.020 / 47.020 dòng đã tìm được, dự phòng hiếm).

## Chi tiết
- Hàm mới (web/to-may.js): sheetOf(s, u), sheetLines(t, cells), sheetHtml(t, {cells, limit}), findRow(rows, {sid, model, engine, line}, gensetKeyOf, keyOf), SHEET_LIMIT = 12.
- index.html: gsSheetCell (ô tờ riêng), cfgGensetLink nhận động cơ, gsFindId + cfgGensetOpen, handler data-gsfind trước data-supopen, supSpecHtml (#supRawTables) chỉ superadmin, chuyển xuống cuối supDetailHtml, CSS .tmsheetkv / .tmsheetmore.
- Ảnh (chụp bằng BVMH_SHOT, không commit): tờ dài gập / mở hết (máy tính, điện thoại 390), Gợi ý → chi tiết (máy tính, điện thoại), sau Back, bảng gốc superadmin, cuối hồ sơ thành viên (máy tính, điện thoại).
- Ca thử: repower-gas 500GF-T7 (tờ 35 dòng), kaichen-jiangsu (một phần), tecgen-fujian TG220P (gói mẫu IB2600586587 #1), abz-power (0 tổ máy).

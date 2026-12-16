# easygen-1600: BĐK Woodward n1001, tách dòng ghép hai cột, dc_supply đủ câu (16/12/2026)

**Kết luận:** xong. PR nháp #1813 (nhánh `easygen-1600-dc`, worktree `C:\Projects\GenSet Pro\wt-easygen-1600`). SHA đầu nhánh 923d4f051c7bbc8423e642f3f1a2d11453e0fa1c (commit sửa 7770cbdc7 + commit sửa test).
- Việc 1: đã tải PDF gốc n1001 (B37686A_H.pdf, curl trả 200, không cần Firecrawl) và xem ẢNH trang 2 (pdftoppm 150 dpi).
  - Cột trái "Power Supply" không ghi model nào, nên là của cả tờ (easYgen-1400 / 1600 / 1700 / 1800). Ô "Operating Voltage (Reverse polarity protected)" in "8.0 VDC to 35.0 VDC, Continuous Power Supply."
  - Cột phải là ô "Excitation current D+ (easYgen-1600, -1700 and -1800) | 110 mA (12 V); 230 mA (24 V)". Nhãn ô vỡ qua 4 dòng chữ: "Excitation current D+" ở dòng 67, rồi "(easYgen-1600, -1700", "and -", "1800)". Ô này không phải của 1400.
- Việc 2: ảnh trang 2 n1004 (B37679A_B.pdf) xác nhận: cột trái Power Supply (Operating Voltage, Reverse polarity, Minimum supply voltage 6.5 V) không ghi model, là của CẢ easYgen-600 và 800. "Supply." là đuôi ô Operating Voltage. Cách #1797 đọc là ĐÚNG, không sửa.
- Đã sửa theo cách #1797:
  - Thêm 3 mục `CTL_LINE_PARTS` cho n1001: dòng 67 "| Power Supply | Excitation current D+ | …", dòng 68 "| Operating Voltage | … Continuous Power | (easYgen-1600, -1700", dòng 70 "| (Reverse polarity protected) | Supply. | 1800)". Phần trái gắn cho 4 model, phần phải gắn cho 1600 / 1700 / 1800.
  - Thêm 1 mục `CTL_VALUE_JOIN`. `joinOf` nay nhận `line` là một PHẦN của dòng đã tách.
  - `controllerFeatures` chỉ đọc mỗi (model, dòng tách) một lần.
- So trước ↔ sau (mã gốc d922e55a5):
  - Mọi fact `controllerSheetFacts` và mọi giá trị `controllerFeatures` của 10 hãng BĐK: 115.041 → 115.059 dòng. Chỉ đổi fact dòng 67–70 của n1001, và thêm 4 giá trị `dc_supply` "8.0 VDC to 35.0 VDC, Continuous Power Supply" (EASYGEN1400 / 1600 / 1700 / 1800). Mất 0 giá trị, n1004 và mọi tờ khác không đổi.
  - Bản chuẩn `spec-standard --out` (11.764 doc cả hai bên): chỉ 4 doc đổi (controller EASYGEN1400 / 1600 / 1700 / 1800, mỗi doc +1 mục `dc_supply`, kéo theo đổi `hash`). Mất 0, các doc khác giống từng byte.
- Fact BĐK đổi theo đúng chữ in: dòng D+ không còn gắn cho EASYGEN1400. Dòng "Operating Voltage" và "and -" nay gắn đúng model (trước đây "Operating Voltage" chỉ gắn cho 1600). Đây là đường `modelFacts` của Gợi ý cấu hình, nên PR để nháp chờ điều phối đo top 30. Không đo trên máy, theo brief.
- Test: `easygen-1600-dc.test.mjs` (mới, 4 ca) + 5 tệp liên quan chạy trên máy: 55 / 55 qua.
  - CI lượt 1 đỏ 1 ca: `spec-standard.test.mjs` "mọi raw … chứa nguyên văn". `raw` của mục ghép (CTL_VALUE_JOIN) gồm hai phần ở hai dòng không liền nhau, nên không là chuỗi liền trong bảng. Ca này có từ #1797 nhưng chưa lộ vì easYgen-600 / 800 không có doc bản chuẩn (không NCC nào chào).
  - Sửa: ca test nhận mục có `src.joinRow` khi phần đầu nằm nguyên văn trong dòng `src.row` và phần sau nằm nguyên văn trong dòng `src.joinRow`. `checkCtlFeatureValues` vẫn kiểm `raw` = `joinRaw` đúng từng ký tự.
  - CI lượt 2 trên 923d4f051 XANH: suppliers pass (https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49739461640), server pass.
- Câu hỏi: không có.

## Chi tiết
- Tệp PDF + ảnh (không commit, repo public): `C:\Projects\GenSet Pro\genbid-work\woodward-anh-1612\` (n1001.pdf, n1004.pdf, n1001-p-2.png, n1004-p-2.png).
- `raw` mới: 1400 "| Operating Voltage | 8.0 VDC to 35.0 VDC, Continuous Power | (Reverse polarity protected) | Supply."; 1600 / 1700 / 1800 "| Operating Voltage | … Continuous Power | (easYgen-1600, -1700 | (Reverse polarity protected) | Supply. | 1800)". Cùng quy ước #1797: phần của model ở dòng đầu + phần của model ở dòng đuôi. Riêng dòng "| and | -" ở giữa không vào raw.
- src: `{supplierId: woodward, n: 1001, table: 0, row: 68, joinRow: 70}`.
- Bẫy ghi vào `suppliers/CLAUDE.md`: tệp chữ không cho biết ô thuộc cột nào, nên ca mới phải xem ảnh trang trước. Dòng tách cho model nhiều fact, phải đọc một lần.

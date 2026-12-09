# Soát lại độc lập PR #1456 (catalog.js: R300 R301 R302 R304), lần 2 — đầu 182e5d19, gốc main 4738b088 (đã có #1445)

**KẾT LUẬN: KHÔNG ĐẠT (chưa merge)** vì đúng MỘT lỗi chặn: **CI check `suppliers` ĐỎ** ở đầu 182e5d19. Dữ liệu và mã đã đạt; sửa test là xong.
- **Phải sửa**: `suppliers/lech-cot-11.test.mjs:93` ("mwm n1028: '3,333' kW is 3333 …") kỳ vọng `eng(out,"TCG 2032").power = {rated:{kW:3333}}`, nay là `null` vì ngoại lệ `nopower` mới. Chạy lại local trên nhánh: `node --test suppliers/lech-cot-11.test.mjs` → 28 pass / 1 fail (đúng test này); CI log cùng lỗi (`# fail 1`). Test này cũng không ở main-đỏ: nó xanh trên main. Đề xuất: sửa test cho kỳ vọng `null` cho TCG 2032 (ghi lý do ngoại lệ) và kiểm phần "dấu phẩy thập phân" của test bằng một dòng thật khác, hoặc chuyển phép thử "3,333 = 3333" sang bản ghi nguồn khác không bị ngoại lệ. Tác giả báo "CI xanh" là sai ở đầu này (5/6 check xanh; `suppliers` đỏ).
- Nhánh: gộp main sạch (`merge-tree` không xung đột; main nằm trong nhánh).
- Đã kiểm ĐẠT:
  1. **sanq n116 dòng tần số**: `| Rated Frequency Hz | 60` chèn vào `suppliers/cn/sanq-power.json` và `suppliers/specs/sanq-power.json` đúng NGUYÊN VĂN `suppliers/sources/sanq-power/116.md:35`, đúng vị trí (sau "Rated output,kVa", trước "Receptacle quantity"); không thêm dòng nào khác. spec-diff: `freq null → 60` đúng 10 bản ghi (5 động cơ + 5 đầu phát), khớp dòng nguồn.
  2. **mwm n1028 TCG 2032**: `nopower` tường minh; dòng trích `| Electrical power3) | kW | 3,333 | 4,300 | 4,500 | Electrical power3)` = nguyên văn nguồn dòng 107. spec-diff: 2 bản ghi `R ·/3333 → ∅` (bảng 71) và `R ·/3770 → ∅` (bảng 72); không bản ghi mwm nào khác đổi. Ghi chú: ngoại lệ khớp theo model + dòng nằm trong ngữ cảnh bản ghi nên cũng xoá 3770 (V16 biogas, dòng 134) — hợp lý (cùng tên "TCG 2032" không phân biệt V12/V16), chỉ là dòng trích chỉ nêu 3,333.
  3. **R302 lookbehind**: `(?<![\d.])` (không còn chặn dấu phẩy); test mới "400V,50Hz" xanh. `catalog-r300.test.mjs`: nhánh 6/6 xanh; trên main chạy bản sao test: 1 pass / 5 fail (đỏ ở main, đúng).
  4. **longkai 825 / 664, sanq 463 / 533**: xác nhận là hành vi/lỗi CÓ SẴN trên main: 664 = "Rated net power(with fan) | Kw" của động cơ (nguồn dòng 62) đã ở main; luật chéo kW ↔ 0,8×kVA ở `catalog.js:975` giống từng ký tự trên main (khối 960–990 diff 0). Cái mới do R301 chỉ là kVA (825; 500…750) được đọc, nên 825 đứng cạnh 664 và 463 / 533 bị luật chéo bỏ. Đồng ý giữ, không chặn.
- spec-diff main ↔ nhánh: 65.334 bản ghi, **48 đổi**, 0 mất, 0 thêm, đảo vai 0, chuẩn hoá 0. Trường: power 24, freq 10, excit 24 (excit 24/24 như lần 1). So lần 1 (47): thêm mwm (1, nay 2 bản ghi mwm) và sanq có thêm `freq`; còn lại giữ nguyên.

## Top 30 (do-gop, bidhist 1.623 doc tải 16:20Z, mỗi bên dùng `cn` của chính cây mình; 875 gói, 995 lượt, 697 s, 0 lỗi)
- **966 lượt giống từng byte; 20 lượt top 30 giống, chỉ `all` đổi; 9 lượt top 30 đổi tập (0 chỉ đổi thứ tự); hạng 1 đổi 1 lượt.** Lần 1: 34 / 5. Kỳ vọng "34 lượt hết" đạt một phần: còn 9, giải thích đủ dưới đây (danh sách: `soat-1456-lan2.tsv`).
- `topScore` chỉ đổi ở 4 lượt, đều nằm trong 9 lượt dưới (IB2200094981, IB2300067107, IB2300371415, IB2400116021); các lượt còn lại điểm giống.
- `all`: thêm 53 dòng (sanq 29, cameo 17, wudong 7), mất 13 (đều sanq). Lần 1 thêm 120 (sanq 96): sanq nay chỉ vào `all` của gói không phải 50 Hz → luật tần số đã loại. 13 dòng "mất" là cùng máy sanq (KTA19G4/G5/G6A/G3) nhưng KHOÁ đổi vì chữ bảng nay có dòng tần số ("RATEDFREQUENCYHZ|60") → vừa mất vừa thêm lại dưới khoá mới, không mất máy.
- Giải thích 9 lượt:
  | Lượt | Nguyên nhân | Đánh giá |
  |---|---|---|
  | IB2300015591, IB2300198163, IB2300302196, IB2400104884, IB2400352866 (5) | cùng máy sanq (KTA19G4/HCI544C, KTAA19G5/HCI544D, KTA19G3/HCI544C) mất / thêm chỉ vì KHOÁ đổi (chữ bảng có dòng tần số) | không đổi nội dung, chỉ đổi khoá |
  | IB2300371415 | cameo CP192FE (máy 6 kW, R301) thay bison BS198F; gói 1 pha 230 V 50 Hz 5 kW | đúng cỡ, như lần 1 |
  | IB2200094981 (hạng 1 đổi: stone KTA19G3A 285 → **sanq KTA19G3 287**; dingbo vào hạng 30) | sanq KTA19G3 550 kVA (60 Hz) vào top | gói "TAD1641GE 550kVA" **không nêu tần số** → luật tần số không loại được |
  | IB2300067107 (sanq KTAA19G5 688 kVA hạng 7 thay stone S6R2PTA) | gói "máy phát dự phòng 650 kVA", không nêu tần số | như trên |
  | IB2400116021 (sanq KTA19G3 hạng 16, KTA19G2 hạng 18 thay elitech ×2) | gói "3P4W-670kVA" / 500 kVA, không nêu tần số | như trên |
  - Ba lượt cuối: gói không ghi tần số nên máy 60 Hz không bị loại theo luật hiện hành; đó là hành vi có sẵn của bộ xếp hạng (không phạt máy 60 Hz khi gói im lặng), R301 chỉ làm sanq có kVA nên đủ điểm vào. Không còn dương tính giả "máy 60 Hz vào gói nói 50 Hz" (lần 1: 28 gói). **Câu cho Khoa (không chặn PR)**: có muốn xếp thấp máy 60 Hz khi gói không nêu tần số (mặc định VN 50 Hz)? Đề xuất: để việc riêng, không làm trong #1456.

## Số liệu khác
- Test: R300 nhánh 6/6; verify.mjs chạy được (chỉ lưu ý `khoá LSA512VL95 không có trong danh mục`, có sẵn). CI #1456 ở 182e5d19: server, web, spec-diff, Vercel xanh; **suppliers ĐỎ** (xem trên).
- Cách đo: `node suppliers/spec-diff.mjs <cây main> <cây nhánh>`; `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out.json> --save-bidhist|--bidhist <tệp>` (main trước, lưu bidhist, nhánh dùng chung); so bằng script riêng (khoá `top` / `all`).

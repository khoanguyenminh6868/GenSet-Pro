# Gợi ý 8 cấu hình — PR 4 (web + S6 + R2/R3), 08/12/2026, phiên con cloud

## Tóm tắt (30 dòng đầu)
- **PR nháp #1391**, nhánh `claude/goi-y-8-cau-hinh-pr4`, đầu 7493d99c, từ main 86aae704. Chưa merge. Mọi thay đổi chỉ có tác dụng khi cờ `GENBID_COMPOSED` bật.
- **Web:**
  - Lượt cờ bật nhận qua ghi chú "Danh sách N cấu hình: …". Có ghi chú đó mới có: chip loại (NCC chào trọn bộ / Cấu hình ghép / Tìm trên internet / Thiếu …),
    dòng "Lệch HSMT", và hai ghi chú danh sách đưa lên đầu.
  - Nhãn `lowCtl` "BĐK thấp hơn đủ", `askBy` "NCC X chào, cần hỏi", `sheetBelow` "Không đạt theo tờ hãng", check `altSheet` "theo tờ hãng".
- **Bot (sau cờ):**
  - S6: `wholeSupplier` bỏ cấu hình internet; ghi chú đếm riêng.
  - R2: `fixNoAlt` bỏ động cơ đã có dòng ghi đầu phát.
  - R3: `composedWhy` ghi bộ tờ hãng cùng hãng khi so bậc.
  - R1 không làm (chỉ là mô tả PR cũ).
- **Cờ tắt = main:**
  - check + rankConfigs 24 / 24 lượt giống từng byte.
  - HTML tab Gợi ý cấu hình 24 / 24 lượt (94 cấu hình thật) giống. Đối chứng cờ bật: 3 / 3 khác, nên phép so bắt được khác biệt.
  - prep: kiểm tĩnh (sửa chỉ nằm trong `composeConfigs`, hàm chỉ chạy khi cờ bật). `off-cmp` không chạy.
- **Cờ bật, main ↔ nhánh:**
  - check + rankConfigs 21 / 24 giống. 3 lượt chỉ đổi ghi chú (S6); thứ tự không đổi.
  - 594596 #1: 2 NCC trọn bộ → 0 (cả 2 là cấu hình internet), thêm câu "Không có model NCC nào đạt".
  - prep 25 lượt: ghép 77 → 77, giống 20; 5 lượt đổi động cơ ghép do R2 (bảng mục 2).
- **Ảnh** (601829, 626251, 603983, cờ bật): `goi-y-cau-hinh-ghep-pr4-anh/`, đính trong mô tả PR.
  - Cấu hình ghép trong ảnh do prep dựng, gắn sau kết quả lưu, chưa qua agent.
  - Ba gói không có `lowCtl` thật; nhãn này chỉ có test.
- **Test:**
  - suppliers 2.508: 2.506 qua, 0 lỗi, 2 bỏ qua. Test mới: S6, R3, `cfg-kind-web.test.mjs` (web ↔ `wholeSupplier`), `web/test/cfg-composed.spec.mjs`.
  - Playwright 236 qua; 3 đỏ `file-transfer.spec.mjs`, main cũng đỏ y vậy trên cloud.
- **Câu cho điều phối:**
  - (1) R2 đổi tập ghép 5 / 25 lượt. Đề xuất giữ (đúng lý do soát #1382); không muốn thì bỏ 2 dòng `altRow`.
  - (2) "N mục chưa chấm" (3(e)) chưa làm: chưa có trường đánh dấu mục chưa chấm.
  - (3) Câu "xem cấu hình ghép" hiện cả khi 0 ghép. Câu có từ trước PR; sửa thì là việc nhỏ riêng.
- Script đo: `goi-y-cau-hinh-ghep/` (`gen-on.mjs`, `ghep-full.mjs`, `mk-shot.mjs`, `shot.mjs`, `render-cmp.mjs`, `cmp-ghep.mjs`).

---

## 1. Cách đo
- configmatch 21 gói / 24 lượt + stamps qua proxy 08/12 ~22:39Z. Môi trường: `GENBID_STD_ENGINE=0 GENBID_STD_CTL=0`; prep thêm `NODE_USE_ENV_PROXY=1 GENBID_LOCAL_SUPPLIERS=1`.
- `chk-off.mjs` và `chk-on2.mjs` so main (worktree origin/main) ↔ nhánh. `do-ghep.mjs` chạy 2 lần. Lần 1 bị dừng ở 30 phút sau 20 lượt; 5 gói còn lại chạy lại riêng. Không có lượt lỗi.
- `render-cmp.mjs`:
  - Hai server thử (`web/test/serve.mjs` của main và của nhánh). Kết quả đặt vào gói mẫu IB2600586587 bằng `__gbPatch`.
  - So `innerHTML` của `#dbody` sau khi mở tab.

## 2. R2: lượt prep đổi (cờ bật)
| Lượt | Mất (main) | Thêm (nhánh) |
|---|---|---|
| 581977 | P126TI + WT-274K [keliang-fuan] | SAA6D125E-2-B + UCDI274K [camda-generator] |
| 594596-300 | WP10D320E200 + S4L1S-D4; P126TI-II + WT444D | 6M16G350/5 + HCI444D; NTA855-G1A + TAL-A46-F |
| 594596-400 | P158LE + HCI444F | BF8M1015C-LA G1A + HCI444F |
| 603983 | 2806A-E18TTAG5 + TAL-A49-B + DSE7320 [kaihua-genset] | 6M31G825/5 + TAL-A49-B + DSE7420 [voltgent] |
| 617747 | 20V4000G63F + DSE8610 [uleengen]; 16M55G3000/5 + DSE7510 [tờ hãng] | 20V4000G24F + DSE8610 [westinpower]; 20V4000G34F + LSA52.3 UL16 + DSE8610 [westinpower] |
- Động cơ bị bỏ khỏi nhóm "không đầu phát" là động cơ có dòng khác trong 30 dòng ghi đầu phát (đã có cấu hình NCC). Chỗ ghép trả cho động cơ kế tiếp theo thứ tự dòng.
- 617747 mất bản ghép 16M55G3000/5 + DSE7510 tờ hãng mà PR 3b nêu.
- 601829 (cả 15 và 80 kVA) không đổi; `askBy` vẫn 2 lần (601829-15 G6, G7).

## 3. S6: lượt check cờ bật đổi
- 592658, 595853: "1 cấu hình thiếu đầu phát / bộ điều khiển" → "1 cấu hình tìm trên internet" (QSZ13-G3 + TAL-A473-C).
- 594596 #1:
  - "2 NCC chào trọn bộ" → "0 NCC chào trọn bộ, …, 2 cấu hình tìm trên internet".
  - Thêm câu "Không có model NCC nào đạt…".
  - Thứ tự không đổi.

## 4. Lũy đẳng
- `chk-on2` chạy lại `check` trong CÙNG tiến trình: 9 lượt khác nhau. Đây là bẫy đã biết: ở main cũng vậy (bàn giao PR 4, soát #1381).
- PR không đụng đường chấm của `check`, nên không đo lại theo từng tiến trình.

# Soát lần 2 PR #1362 (phần sửa sau soat-1362.md) — 08/12/2026

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN: KHÔNG ĐẠT — còn 1 lỗi (L2b, sửa nhỏ).** Nhánh `claude/goi-y-cau-hinh-ghep` đầu 29067a80. L1, L3, L4, L6 ĐẠT. L2 ĐẠT ở mức
  dòng bảng, nhưng sót bảng một model.
- **L2b: 6 / 49 cấu hình ghép có cặp động cơ + đầu phát mà một NCC chào trên trang một tổ máy (bảng một model).**
  - Ví dụ depco-power [2001] / [2002] "GenSet Model DPK-DC-550": động cơ QSZ13-G3; đầu phát "DPC354D/ S5L1D-D4/ HCI544D/ LSA 47.2 M7/
    TAL-A473-C/ ECO40 3S4B".
  - `composeConfigs` chỉ xét `u.line` + `u.other` của `engineUses`, không xét `u.lines` (các dòng của bảng một model). Vì vậy prep
    không thấy cặp này.
  - 6 ca:
    - IB2600592658 G1 QSZ13-G3 + S5L1D-D4 [2001, 2002];
    - IB2600595853 G1 QSZ13-G3 + S5L1D-D4 [2001, 2002];
    - IB2600592684 500 kVA G1 QSZ13-G3 + LSA 47.2 m7 [2001, 2002];
    - IB2600581294 G1 KTA19-G3A + LSA 47.2 m7 [2460, 2496];
    - IB2600586587 G1 6BTAA5.9-G12 + LSA 44.3 L12 [2534];
    - IB2600601829 15 kVA G7 S4L2 + ECP28 2S4 C [2261].
  - Theo luật Q1(a) của chính PR ("mọi dòng của động cơ trong cả danh mục"), 6 cấu hình này không được thành ghép. Nhãn "chưa NCC nào
    chào trọn bộ" đang sai.
  - Sửa: `allRows` gồm cả chữ của `u.lines` (dòng bảng một model). Thêm test kiểu depco.
- **L1 ĐẠT:**
  - IB2600592684 30 kVA: mức ≥ 30 kVA. Ghép KAL184E3 (31 kVA @400 V) / TAL-A42-C (30), ước 7 → 2. Trước đó: LSA 47.2 M7 500 kVA.
  - IB2600594596 300 kVA: HCI444D / TAL-A46-F, 300 kVA @400 V.
  - Các lượt nhiều cỡ khác (592684-500, 594596-400, 601829 ×2, 604739 ×2) giữ nguyên.
- **L3 ĐẠT:** cờ tắt thì prompt.md giống main từng byte (25 / 25). `config-prompt.md` y main.
- **L4 ĐẠT:** 49 / 49 đầu phát có kVA ở điện áp HSMT nêu, đúng tần số (tự đọc bảng định mức). Ca HCI634G không còn.
- **L6 ĐẠT:** agent bỏ sót → problem "Gx … code dựng, agent không đưa vào kết quả nên chưa chấm" (có test).
- **Cờ tắt:**
  - check + rankConfigs 24 / 24 lượt giống từng byte;
  - prep 25 / 25 lượt: chỉ khác input*.md (đường dẫn repo) và catalog.md / catalog-1.md ở ĐÚNG 2 lượt tác giả nêu;
  - phần khác nằm gọn trong mục "Đầu phát theo datasheet hãng", với mức kVA = cỡ (500 → 30, 400 → 300) và danh sách tờ hãng theo
    mức đó. Đây là thay đổi duy nhất.
- **Cờ bật (soát TỪNG cấu hình, 49 cấu hình / 25 lượt, prep thật):**
  - 0 / 49 đầu phát trên cùng MỘT dòng bảng với động cơ: phiên soát dò mọi dòng `specTables` của 436 NCC, độc lập với mã PR;
  - 0 nguồn sai; số ghép đúng luật động;
  - danh sách cấu hình giống bảng tác giả.
- **4 đề xuất điều phối đã duyệt:**
  - NCC của cấu hình chỉ gồm NCC có dòng động cơ: không thấy ca sai; đầu phát vẫn có nguồn `src` của NCC chào.
  - So chữ dồn: chỉ loại thừa, không làm sai kết quả. Nhưng nên dùng cách so này cho cả `u.lines` (L2b).
  - N1 / N2 để PR 2: hiện còn 7 cấu hình IB2600601829 dùng InteliLite 4 AMF20 theo bậc khác hãng; không sai nguồn.
- **Test và CI:** test 2.445 / 2.445, verify 0 lỗi, CI xanh. Gộp thử main a2d26988 sạch, test liên quan 40 / 40.
- Danh sách: `soat-1362-lan2.tsv`.

---

## 1. Cách soát
- Diff 22671cb1 → 29067a80:
  - `altReqsOf` (L1);
  - `altFit` thêm điều kiện điện áp HSMT (L4);
  - `altPool` / `onAnyRow` / `engineUses` (L2);
  - `COMPOSED_PROMPT` nối có điều kiện (L3);
  - problem khi thiếu `composedId` (L6);
  - `suppliers` chỉ NCC có dòng động cơ.
- Chạy lại:
  - prep thật cờ BẬT, 25 lượt (`audit.mjs`);
  - prep cờ TẮT gốc 5c1d9f12 ↔ nhánh, so mọi tệp (`off.mjs`);
  - check cờ tắt 24 lượt (`chk-off.mjs`);
  - `l2.mjs`: đầu phát ↔ động cơ trên mọi dòng bảng của mọi NCC; kVA ở Hz + điện áp HSMT; nguồn;
  - `uses.mjs`: `CAT.build`, mọi `use` của động cơ; tìm đầu phát trong `line` / `other` và trong `lines`.
- Script ở scratchpad phiên soát, không commit.

## 2. L2b chi tiết
- `allRows = engineUses.get(key).map(u => squashAlt([u.line, u.other].join(" ")))`. Bảng một model của CAT (`u.lines`, như trang
  depco-power "Details Generator Set | GenSet Model | DPK-DC-550 …", dòng động cơ "| Model | QSZ13-G3 |", dòng đầu phát "| Model |
  DPC354D/ S5L1D-D4/ …") không có `line` chứa đầu phát.
- `uses.mjs` (CAT.build trên 436 NCC):
  - 0 cấu hình có đầu phát ở `line` / `other` của động cơ, nên phần prep đã sửa là đúng;
  - 6 cấu hình có đầu phát CHỈ ở `lines` của một `use` của chính động cơ (danh sách ở tóm tắt).
- depco-power (CN, genset_oem) ghi đầu phát dạng "chọn một trong" (Depco, Stamford, Leroy Somer, Mecc Alte). Đó vẫn là NCC chào tổ máy
  động cơ đó với đầu phát đó, nên "chưa NCC nào chào trọn bộ" sai.
- [2460] là trang 60 Hz 630 kVA; luật của PR tính cả dòng bị loại, nên vẫn tính.

## 3. Cờ bật — số liệu
- 49 cấu hình ghép ở 19 lượt; 6 lượt 0 ghép như trước.
- Đầu phát: 34 NCC khác chào (`altFit` ok ở điện áp HSMT), 15 theo tờ hãng.
- BĐK: 15 NCC chào, 8 tờ hãng, 26 để agent chọn.
- Số ghép: 2 ở mọi lượt có ước ≥ 8; IB2600601829 15 kVA ước 1 → 7, 80 kVA ước 0 → 8; IB2600592684 30 kVA ước 7 → 2.

## 4. Còn để PR 2 / việc riêng (không chặn PR 1, cờ tắt)
- L5: số cực / tốc độ đầu phát, việc riêng. Cờ không bật trước khi có.
- N1: ước NCC trọn bộ chưa áp trần hãng.
- N2: so bậc BĐK giữa các hãng.
- Thông số đầu phát khác theo cỡ (kích từ, model HSMT nêu) vẫn gộp mọi cỡ trong `altNeedOf`. Chỉ kVA được tách theo cỡ. Chưa thấy ca sai
  trên 21 gói; ghi để biết.
- Chạy thử agent trên máy Khoa: lệnh ở `soat-1362.md` mục 6. Gói nhiều cỡ nay chạy được.

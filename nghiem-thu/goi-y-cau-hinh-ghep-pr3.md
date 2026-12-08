# Gợi ý 8 cấu hình, PR 3 (08/12/2026, phiên con cloud): bỏ bản sao BĐK, BĐK thấp nhất thành ghi chú, đầu phát tờ hãng lên prep, sửa S1 / S2

**Tóm tắt**
- PR nháp **#1381**, nhánh `claude/goi-y-8-cau-hinh-pr3`, đầu 0bed4b97, từ main 8f1652dd (PR 2). Không merge. Mọi thay đổi sau cờ `GENBID_COMPOSED` (mặc định tắt).
- Đã làm (brief 1–4):
  - (1) `check` cờ bật không sinh bản sao BĐK. BĐK ghép theo thứ tự: NCC có dòng của động cơ → NCC khác của lượt (mới) → tờ hãng.
  - (2) `ctlLowTwinOf` thành ghi chú: `controller.offerNote` + `lowCtl`, không chiếm suất. Giá gợi ý không dùng (`grep` web / server / bot).
  - (3) `makerAltFix` cờ bật giữ đầu phát NCC chào. Tờ hãng chứng minh dưới mức → check công suất `not_met` "không đạt theo tờ hãng" (`altSheetChecks`, lũy đẳng qua `altSheetWas`). Không còn tự thêm / thay đầu phát. `composeConfigs` dựng trước động cơ có đầu phát dưới mức (`fixFirst`), nên bản sửa là cấu hình ghép.
  - (4) S1: cùng hãng, cùng bậc thì AMF > hòa đồng bộ > chưa rõ loại > chỉ tự khởi động, rồi `pick`, rồi tên. S2: `wholeSupplier` đòi đủ 3 model. Cả hai có test.
- Cờ tắt = main từng byte:
  - check + rankConfigs 24/24 lượt;
  - prep 25/25 lượt, 540/540 tệp;
  - top 30: 995 lượt / 875 gói giống từng byte.
- Cờ bật, so với PR 2 (24 lượt): 9 giống, 15 đổi; cấu hình 96 → 89; bản sao 8 → 0; ghi chú BĐK thấp 4 (601812, 613475).
  - 7 lượt mất đầu phát tờ hãng code từng tự thêm.
  - 626251: 2 check "không đạt theo tờ hãng" (PI144H 35 < 40 kVA, TAL-A42-E 38 < 40).
  - "NCC trọn bộ" 68 → 49 (đúng 19 ca S2). "Không có model NCC nào đạt" 10 → 14 lượt.
  - Bảng từng lượt ở mục 2.
- Prep cờ bật (25 lượt): ghép 77 → 77. BĐK ghép: NCC chào 15 → 23, tờ hãng 8 → 0. `fixFirst` đổi động cơ ở 6 lượt; 626251 dựng đúng bản sửa của 2 cấu hình không đạt tờ hãng.
- Lũy đẳng (mỗi lượt một tiến trình, 21 gói): nhánh 0 khác ở 19 gói. 601812: main 107 → 0. 603983 / 612866: lỗi có sẵn của main.
- Test: 2.485, 2.483 qua, 0 lỗi, 2 bỏ qua.
- Câu cho điều phối:
  - (1) 601829-80: BĐK NCC chào (DSE7320 genmac, bậc 73) đứng trước bộ tờ hãng bậc thấp hơn (DSE4520 MKII). **Đề xuất giữ** (brief: ưu tiên NCC chào).
  - (2) Dòng không ghi đầu phát: cấu hình NCC để trống đầu phát, bản có đầu phát là cấu hình ghép. **Đề xuất giữ.**
- Chưa làm: S3, S4 (hiếm / chưa gặp); S6 để PR 4. Thẻ web chưa có nhãn riêng cho `lowCtl` / check tờ hãng (PR 4).
- Script: `nghiem-thu/goi-y-cau-hinh-ghep/chk-on2.mjs` (mới) + các script của PR 2.

---

## 1. Cách đo
- configmatch 21 gói / 24 lượt tải qua proxy 08/12 16:01Z. `GENBID_STD_ENGINE=0 GENBID_STD_CTL=0`, `hsmtText` = câu trích, `readWeb` null.
- Cờ tắt: `chk-off.mjs` (main ↔ nhánh) và `off-cmp.mjs` (prep thật, `GENBID_LOCAL_SUPPLIERS=1`).
- Cờ bật: `chk-on2.mjs` (cả hai phía cờ bật, `composed: null`) và `do-ghep.mjs` (prep thật).
- Lũy đẳng: `idem.mjs` mỗi gói một tiến trình. Trong cùng một tiến trình, kết quả chạy lại khác cả ở main (trạng thái dùng chung giữa các lượt), nên không dùng cách đó.
- Top 30: `do-gop.mjs`, bidhist tải 08/12 (875 gói), cùng một tệp cho hai phía (lưu ngoài repo).

## 2. Cờ bật, từng lượt đổi (nhánh so với PR 2)
| Lượt | Cấu hình | Lý do |
|---|---|---|
| 601812 | 8 → 6 | Bỏ 2 bản sao DSE4520 MKII. Ghi chú BĐK thấp ở #5, #6. |
| 613475 | 7 → 5 | Bỏ 2 bản sao HGM4020T. Ghi chú ở #4, #5. |
| 601829 | 6 → 3 | Bỏ 3 bản sao DSE7320. Ba cấu hình còn lại không còn LSA 44.3 S3 code từng thêm. |
| 592684-30 | 6 | Ba cấu hình mất TAL-A42-E code từng thêm. |
| 602880, 609805 | 1, 3 | Mất TAL-A44-J code từng thêm. |
| 603983 | 7 | Bốn cấu hình mất LSA 49.3 M8 (agent chọn từ tờ hãng → problem "chỉ ở cấu hình ghép"). |
| 617747 | 6 | #4 mất LSA 52.3 UL16 (như trên). |
| 626251 | 8 | Bỏ bản sao DSE7410, nên YC4D60-D21 + TAL-A42-E trở lại. #1 4BT3.9-G2 giữ PI144H (main thay bằng TAL 042 E). Hai check tờ hãng không đạt. |
| 574589, 581294, 592658, 595853, 604739 ×2 | không đổi | Chỉ đổi ghi chú (S2: thiếu BĐK / đầu phát). |
| 9 lượt còn lại | | Giống hệt. |

## 3. Prep cờ bật, cấu hình ghép đổi (main ↔ nhánh)
- 574589, 586587, 592684-30, 594596-400, 601812, 626251: động cơ đổi do `fixFirst`. Ví dụ 626251: 4BT3.9-G2 + LSA42.3 M8 và YC4D60-D21 + LSA 42.3 S5 thay RDC4-N1 và 4M06G44/5.
- 601829-80 ×5 (InteliLite 4 AMF20 ×2, DSE4520 MKII ×3, tờ hãng) → DSE7320 của genmac (NCC khác của lượt).
- 601829-15 ×2 → DSE4520 của interpower-international.
- S1 ở 626251: RDC4-N1 không còn được dựng (đã bị `fixFirst` đẩy ra), nên kiểm S1 bằng test với dữ liệu kiểu 626251.

## 4. Bẫy
- Lũy đẳng phải đo mỗi lượt một tiến trình (xem mục 1).
- `offerNote` dùng chung cho ghi chú BĐK thấp (cờ bật) và bản sao bị cắt (cờ tắt).

# Sửa xếp bậc BĐK theo số model + nạp lại 4 tờ DSE đời cũ (việc 2, 11/12/2026) — ĐỀ XUẤT chờ Khoa

Kết luận: đã sửa cả ba lỗi ghi ở `bdk-bac-theo-so-model.md` và nạp lại tờ DSE5510, DSE4310/20, DSE4410/20, DSE4510/20 đời cũ.
PR NHÁP #1466, nhánh `bdk-bac-theo-so-model`, đầu `30640f9dcf56bb45161329ec57befafe1185a2fc` (gốc main ab1b667). Chưa mở cho duyệt.

Ba luật xếp "bộ thấp nhất đủ" (hàm mới `CM.ctlRank`, thay `ctlStep` trong lowestCtlRows, ctlCands, ctlAlternatives, ctlLowTwinOf):
1. Bộ loại "sync" (hoà đồng bộ) đứng sau mọi bộ không hoà của hãng, trừ khi HSMT đòi hoà (DSE5510 không còn là bản "rẻ hơn" DSE7320).
2. `ctlLowTwinOf` bỏ qua bộ chưa đọc được loại (DSE4320 / 4420, tờ chung xx10/20) và thử bộ kế, thay vì bỏ cuộc.
3. Cùng bậc thì đời MK mới trước (DSE4520 MKII trước DSE4520 đời cũ).

Số đo:
- Test mới `suppliers/ctl-bac-so-model.test.mjs` (5 test) tái hiện cả ba lỗi. Code cũ trên dữ liệu mới: HSMT không đòi hoà → bản thấp DSE5510;
  HSMT đòi AMF + USB → không có bản thấp. Code mới: DSE7310 MKII và DSE4520 MKII. HSMT đòi hoà: vẫn DSE5510 (trước là DSE7510).
- Toàn bộ `node --test suppliers/*.test.mjs`: 2.621 pass / 0 fail / 2 skip. `verify.mjs`: 0 lỗi.
- So trước ↔ sau MỌI bản ghi BĐK (loại, chức năng, bản chuẩn, modelFacts controller): 0 giá trị mất, chỉ thêm cho 7 model nạp lại.
  Loại: +DSE4310 / 4410 / 4510 "start". Chức năng: DSE4310 +15, 4320 +17, 4410 +9, 4420 +10, 4510 +17, 4520 +22, 5510 +44.
  Bản chuẩn: 4310 +6, 4320 +7, 4410 +5, 4420 +6, 4510 +6, 4520 +7, 5510 +17 (hoà đồng bộ, chia tải…); `mains_failure` chỉ bản xx20.
- Dữ liệu khôi phục nguyên như trước #1356 (n 1043, 1050, 1052, 1054; `cn` dựng lại bằng merge-specs; SHEET_MODEL_DROP + 4 dòng loại SMS).

CHƯA đo (phiên cloud không vào được web app, proxy chặn): top 30 (`do-gop.mjs`) và chạy lại `check` trên Gợi ý đã lưu
(IB2600601812, IB2600612866, IB2600613475). Điều phối đo trước khi gộp.

Còn lệch (để nguyên, chờ Khoa): `lowestCtlRows` khi cần AMF vẫn giữ dòng chưa rõ loại, nên bảng "thấp nhất đủ" có thể ghi DSE4320
trong khi bản sao đã bỏ qua nó. DSE7310/20 đời cũ vẫn để ngoài. Bẫy đã ghi ở suppliers/CLAUDE.md mục "Nạp tờ hãng hàng loạt" (5).

Câu hỏi cho Khoa: đồng ý ba luật trên không?
- (a) Giữ cả ba (đề xuất).
- (b) Luật 2 khác: không bỏ qua bộ chưa rõ loại mà vẫn sinh bản sao, ghi "chưa rõ loại BĐK, cần hỏi NCC".
- (c) Không dùng bậc theo số model nữa; chỉ sinh bản sao khi tài liệu hãng nêu bậc (chưa có tờ hãng nào nêu bậc, nên gần như không còn bản sao "thấp nhất đủ").

## Chi tiết

- `suppliers/ctl-module.mjs`: `SYNC_UP = 100`; `ctlRank(model, kind, need) = (kind sync và need khác sync ? 100 : 0) + ctlStep − đời/100`.
- `suppliers/config-bot.mjs`: `ctlNeed` và `ctlRankOf` đặt cạnh `ctlKinds`; `ctlLowTwinOf` lọc `kind === ctlNeed` trước khi chọn.
- Thử nghiệm (main-wt = mã cũ + dữ liệu cũ; oldcode = mã cũ + dữ liệu mới; nhánh = mã mới + dữ liệu mới), BĐK chính DSE7420 voltgent:
  | HSMT | mã cũ + dữ liệu mới | nhánh |
  | AMF + RS485 | DSE7320 MKII | DSE7320 MKII |
  | không loại + RS485 | DSE5510 (sai) | DSE7310 MKII |
  | hoà + RS485 | DSE5510 | DSE5510 |
  | AMF + USB | không có (sai) | DSE4520 MKII |
  | không loại + USB | DSE3110 | DSE3110 |

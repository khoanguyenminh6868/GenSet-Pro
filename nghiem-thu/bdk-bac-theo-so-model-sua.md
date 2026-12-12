# Sửa xếp bậc BĐK theo số model + nạp lại 4 tờ DSE đời cũ (việc 2, 11/12/2026) — Khoa chốt GIỮ CẢ BA LUẬT (05:17Z)

Kết luận: đã sửa cả ba lỗi ghi ở `bdk-bac-theo-so-model.md` và nạp lại tờ DSE5510, DSE4310/20, DSE4410/20, DSE4510/20 đời cũ.
#1466 MERGED 12/12 ~04:00Z (squash, main 1c9fa1fd; đầu nhánh 6127b3b3, gốc main ab1b667), Khoa "đủ để merge, em merge luôn đi". #1467 MERGED (294795a6); #1468 MERGED (a547f280) sau khi giữ cả hai đoạn xung đột ở suppliers/CLAUDE.md (Khoa "Được, sửa rồi merge").
Đo gộp 12/12 03:50Z (Khoa "đo gộp 1 lần"): bản gộp chỉ để đo #1466 + #1467 (5ff251b1) + #1468 (e435cd6a), không đẩy, test 2.641 / 0.
Top 30 đủ so main ab1b667 trên bản chụp bidhist 1.556 hồ sơ (dau-vao/cyl-ky/bidhist-snap.json, 926 gói, 1.056 lượt): kết quả giống từng byte.
63 gói thu nhỏ (có IB2600612866 / 613475): 0 đổi. 6 Gợi ý fixtures: BĐK chọn không đổi, chỉ thêm ghi chú "thấp hơn" (HGM9420N, DSE4520 MKII).
Bản chụp không có IB2600603983 / 612866 / 613475 bản trên web: phần đó vẫn cần phiên GenSet-Cloud.
Thêm 07:35Z (Khoa chốt "3 kiểu, DSE7220 ghi tay"): `CM.ctlKinds` đọc thêm ba kiểu dàn chữ tờ hãng (dòng có model tham chiếu bị cắt câu,
"HGMxxxx/xxxx_HGMxxxx:" và ký tự đại diện "HGM7X" chỉ lấy model có ở tên bảng), kindOf cho đuôi MPU / CAN theo model gốc, DSE7220 ghi tay
(`CTL_KIND_BY_HAND`, dẫn câu tờ DSE #1011). 15 model chào thêm có loại, không loại cũ nào đổi. Test 2.627 / 0 lỗi, verify 0,
top 30 thu nhỏ + 6 Gợi ý 0 đổi. Rà đầu phát: không có lỗi tách cột.
Thêm 06:45Z (Khoa hỏi tờ chung DSE4310/4320 tách cột): `CM.ctlKinds` luật (d) ghép ô đầu mọi dòng "| a | b" thành câu cột trái, chỉ cho
model bảng đó chưa đọc được, chỉ lấy cụm ngay sau model kết bằng "(Control) Module". DSE4320 / 4420 / 6020 ra AMF, DSE8810 / 8910 ra hoà;
73 model đã đọc không đổi loại. HSMT đòi AMF + USB: bản thấp thành DSE4320. Test 2.623 / 0 lỗi, verify 0, top 30 thu nhỏ + 6 Gợi ý 0 đổi.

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

- Top 30 THU NHỎ (`do-gop.mjs --bidhist` với bidhist tự dựng ngoài repo: 3 HSMT thật IB2600601812 / 612866 / 613475 + 60 gói giả
  20 cỡ 10–2.500 kVA × AMF / hoà / thường), main ↔ nhánh, cùng 440 NCC: 63 / 63 lượt, top 0 đổi, cả danh sách `all` 0 đổi.
- Chạy lại `check` trên 6 Gợi ý đã lưu trong `suppliers/fixtures/runs` với `cn` đầy đủ của từng cây (main / mã cũ + dữ liệu mới / nhánh):
  BĐK chính, bản sao và ghi chú "BĐK thấp hơn" 0 đổi.
CHƯA đo: top 30 đủ ~990 gói và Gợi ý đã lưu IB2600612866 / 613475 trên web. Phiên luồng này chạy ngoài môi trường GenSet-Cloud
(proxy chặn genset-pro-web.vercel.app, không chuyển môi trường được) → cần phiên cloud môi trường GenSet-Cloud chạy:
`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây main> <cây main>/suppliers/cn goc.json --save-bidhist /tmp/bh.json`, rồi
`node suppliers/do-gop.mjs <cây nhánh> <cây nhánh>/suppliers/cn nhanh.json --bidhist /tmp/bh.json` (PR đổi cả `cn` nên mỗi cây dùng `cn` của nó).

Còn lệch (để nguyên, chờ Khoa): `lowestCtlRows` khi cần AMF vẫn giữ dòng chưa rõ loại, nên bảng "thấp nhất đủ" có thể ghi DSE4320
trong khi bản sao đã bỏ qua nó. DSE7310/20 đời cũ vẫn để ngoài. Bẫy đã ghi ở suppliers/CLAUDE.md mục "Nạp tờ hãng hàng loạt" (5).

Quyết định Khoa 11/12/2026 05:17Z: "Giữ cả ba" (không chọn: (b) vẫn sinh bản sao cho bộ chưa rõ loại kèm "cần hỏi NCC";
(c) bỏ bậc theo số model). Đã ghi vào mô tả PR, chú thích code và suppliers/CLAUDE.md.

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

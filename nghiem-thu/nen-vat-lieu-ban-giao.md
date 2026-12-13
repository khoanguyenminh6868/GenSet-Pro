# Bàn giao PR C (nen-vat-lieu, 13/12/2026) — cần phiên mới

Việc: tin điều phối 08:07Z (Khoa 13/12/2026 nguyên văn: "có, và từ này cấu hình nào không đạt thì không được đưa vào danh sách
gợi ý nữa"). PR C riêng, chồng trên PR A #1627 (nhánh `claude/ti-so-nen-goi-y`; nên tách nhánh từ commit 1 `1d5bad6a` để không
mang phương án ứng viên chưa quyết, hoặc từ đầu nhánh `0a980e32` nếu điều phối giữ phương án). Chưa có dòng mã nào của PR C.

Năm mục của tin (giữ nguyên): (1) bỏ cấu hình có BẤT KỲ check not_met ở yêu cầu bắt buộc (level ≠ option) sau mọi luật chấm,
trước cắt 8 / xếp hạng; giữ unclear / confirm / not_met chỉ ở option; áp cho NCC, ghép, internet, từng cỡ, Tìm NCC / merge
configmatch. (2) ghi "Đã bỏ N cấu hình không đạt" (động cơ + yêu cầu trượt + chào ↔ HSMT) qua notes; còn 0 thì message nêu
yêu cầu làm trượt. (3) lệnh check báo hết cấu hình đạt → agent thử ứng viên khác của catalog.md, rồi WebSearch MỘT cấu hình
theo bước 4 config-prompt.md (phải thoả tỉ số nén + mọi yêu cầu bắt buộc tờ nguồn ghi); sửa "truly fits". (4) rà mọi luật
"không đạt vẫn hiện, xếp sau" (BĐK HSMT nêu đích danh, đồng bộ thương hiệu, clarify, noController…): quyết định mới thắng; not_met
còn nghi (nguồn mâu thuẫn, một nguồn) phải về unclear. (5) web Gợi ý khi còn 0–2 cấu hình + dòng "đã bỏ". Ca kiểm: 22 lượt
configmatch (điều phối đếm 41 cấu hình bị bỏ, 3 lượt về 0: IB2600581977, IB2600595853, IB2600613475), soát tay từng not_met.

Đã tìm hiểu (chỗ đặt lọc):
- `composedOn()` mặc định BẬT (`GENBID_COMPOSED` ≠ "0") → `check` KHÔNG cắt 8 trước khi chấm (dòng ~4978 `config-bot.mjs`
  chỉ cắt khi cờ tắt); cắt 8 ở `rankConfigs` → `keepEight`. Mọi luật chấm của code chạy trong vòng `for (const c of result.configs)`
  ngay trước `clarifyOf` (sau `oneSourceChecks`, `stdOtherChecks`). `rankConfigs` được gọi ở `checkDir` (~5396), đường won
  (~8935), Tìm NCC (~9249, ~9449) → đặt lọc ở ĐẦU `rankConfigsOf` (sau `noController`, vì nó thêm check NO_CONTROLLER) phủ mọi
  đường. Cờ tắt thì check cắt 8 trước chấm: cấu hình thay chỗ không có (nêu ra nếu giữ đường cờ tắt).
- "not_met core": dùng như `scoreOf` (`x.parts` của nhóm BĐK đếm từng phần; `level` chép từ yêu cầu). `groupOf` coi option = 2.
- Luật "xếp sau" phải rà: `rankConfigs` (trait BĐK `TRAIT_CTL_ITEM`, `syncRowVerdict` / đồng bộ, NO_CONTROLLER), `keepEight` (trần
  mềm theo not_met), `wholeNotes` (NO_WHOLE_NOTE "Không có model NCC nào đạt…"), fuelRule (nhiên liệu "xếp sau"), `variantRule`,
  `config-prompt.md` (bước 4 internet, "truly fits"), `suppliers/CLAUDE.md` mục đặc thù hãng (5) "KHÔNG ĐẠT, xếp sau, vẫn hiện".
- Web: `cfgComposedRun`, ghi chú "Danh sách N cấu hình" KHÔNG in ra màn (web/CLAUDE.md); dòng "đã bỏ" mới phải là ghi chú được
  phép in (hỏi điều phối) hoặc trường riêng; test `web/test/cfg-composed.spec.mjs`.
- Dữ liệu đo ở phiên cũ (không còn sau khi container đóng): configmatch tải qua `/api/requests?kind=docs&coll=configmatch`,
  chữ HSMT của 22 gói ở `hsmttext/<K>_<i>` (bidhist không có `config.text` cho các gói này). Script mẫu chấm lại không gọi AI:
  nạp `config-bot.mjs`, `modelFacts(CAT.build(sups), sups)`, chạy các hàm `*Checks` / `rankConfigs` trên bản sao kết quả.

Bẫy mới: (1) phiên cloud KHÔNG nhắn được về phiên điều phối (send_message: `elevated_session_untrusted_device`) → báo qua tệp;
(2) `comprChecks` cũ nằm ở `comprChecksExact`, đường mới chỉ khi truyền `comprReq`.

# co-may-bot: cỡ máy bot đọc theo chữ HSMT (Khoa duyệt 17/12/2026, cau-hoi/do-gop-co-may.md C2)

**Kết luận**: sửa đủ 4 ca của C2 và 4 ca cùng nguyên nhân tìm thêm. Mọi gói đổi cỡ sau sửa đều ĐÚNG hơn theo chữ HSMT (10 gói, bảng dưới);
gói khác y gốc. PR #1840 (nháp, dựng trên #1836): https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1840 — đầu nhánh e94ceece.
CI trên e94ceece: suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49949717208 xanh, server xanh.

- **Nguyên nhân** (`suppliers/config-bot.mjs`):
  1. IB2400121273 "8,5 + 0,5KVA": `noTolerance` chỉ bỏ "±", nên `capacity` lấy 0,5 kVA (số đầu không đơn vị) → `plusTol`: số trơ + số < 1/5 có đơn vị = số đầu.
     Thêm: vế Phân tích trích chữ chỗ khác (`hàng 1.2 ghi "85KVA…"`) từng thành cỡ 85 kVA → `SIZE_ELSEWHERE` nhận `ghi "`.
  2. IB2300232318 động cơ 15,2 kW: `sizesOf` xét chữ động cơ chỉ trong vế, mà vế tách ở dấu phẩy ("động cơ diesel 24hp, công suất >=15.2kw")
     → xét chữ gần nhất trước số trong cả đoạn (tới ";", "(", xuống dòng), như `figureContext`.
  3. IB2300248981 "≥ 1200/1500 (kW/kVA)": đơn vị trong ngoặc không ghép với số → `unitPairs` (ở `noTolerance`, nên cả `capacity`).
     Cùng nguyên nhân: IB2300324220 cap 116 kVA dự phòng (số kW), IB2500445635 cap 414 kW (công suất động cơ), IB2400219443 không có lượt.
  4. IB2400215103 cap theo tên gói: `prepCapOf` đọc tên trước Phân tích → `nameCapOff`: Phân tích ra đúng một cỡ và số tên gói lệch > 12 %
     (ngưỡng "một cỡ" của `sizesOf`) thì bỏ tên. Thêm 2 gói: IB2400191798 (tên 350 ↔ Chương V điều chỉnh 250), IB2300111838 (150 ↔ 200).
     Trong 12 % (liên tục ↔ dự phòng của cùng máy: 21 trong 25 gói Phân tích một cỡ mà số tên lệch > 5 %; IB2200052716 tên 10 kW ↔ 10 kVA lệch 25 % nhưng cap vẫn 10 kW; vd. tên 750 dự phòng ↔ 680 liên tục) tên vẫn thắng như cũ.
- **Đo top 30** — #1836 CHƯA merge nên đo bằng do-gop của nhánh `do-gop-co-may` (#1836): gốc = 59f82ebf (#1836 = main 8a2db8e3 + do-gop
  kiểu cỡ bot), nhánh = 8e92f05d (mã; e94ceece chỉ thêm CLAUDE.md). Chung bidhist (tải 2026-12-17T01:04Z, 990 gói) + kho (01:05Z).
  - Kiểu bot (`--size bot`, mặc định của #1836): 1.005 ↔ 1.005 lượt, 0 lỗi; **997 lượt y hệt**; 8 lượt đổi = đúng 8 gói đổi lượt:
    **154 dòng ra, 184 vào**, 26 dòng giữ đổi điểm / thứ tự (IB2300324220). Lượt mất 1 (IB2300232318#1 15,2 kW), lượt mới 1 (IB2400219443).
  - Kiểu cũ (`--size bidhist`, = cách đo của main, **1.129 lượt**): 1.129 → 1.128 lượt, 0 lỗi; **1.127 lượt y hệt**; chỉ IB2300153051:
    #1 (145 kVA) mất 30 dòng, #0 17 ra / 17 vào / 9 đổi thứ tự (một cỡ nên `hintsOf` đọc cả chữ: phase null → 3, bỏ multiSize).
  - Mọi dòng vào / ra kèm giải thích của lượt: `co-may-bot.tsv` (437 dòng). Không dòng nào ngoài các lượt nêu.
- Test mới `suppliers/co-may-bot.test.mjs` (6 test); 29 tệp test cỡ máy / cap 498 / 498 (tự chạy); CI suppliers xanh.
- Luật + bẫy ghi ở `suppliers/CLAUDE.md` (mục "Cỡ máy bot đọc từ Phân tích").
- **Câu cho Khoa** (`cau-hoi/co-may-bot.md`): C1 thứ tự merge (#1836 trước #1840); C2 IB2300111838 cap mang mức dự phòng do câu Phân tích
  ("200 kVA dự phòng" từ "máy phát điện dự phòng 200kVA" = công dụng); C3 "19 bộ x 8,5KVA" chưa đọc số lượng. Không câu nào chặn.

## Mọi gói đổi cỡ / lượt sau sửa (xét theo chữ HSMT: chữ bot `hsmtTextOf`, Phân tích `generatorCapacity` / `technicalSpecs`)

| Gói | Cỡ gốc → nhánh | Lượt (cap) gốc → nhánh | Chữ HSMT | Đánh giá |
|---|---|---|---|---|
| IB2400121273 | 85 kVA → 8,5 kVA | 0,5 kVA → 8,5 kVA | "Máy phát điện Diesel 8,5 ± 0,5 kVA 1 pha" (19 bộ) | đúng (gốc sai: 0,5 kVA, top rỗng) |
| IB2300232318 | 12 kW, 15,2 kW → 12 kW | 12 kW; 15,2 kW → 12 kW (một cỡ) | "Động cơ dầu Diesel 24hp; công suất >=15.2kw" / "Đinamo … 12KW 220V" | đúng (15,2 là động cơ) |
| IB2300248981 | ∅ → 1.200 kW | 1.200 kW → 1.200 kW | "Prime Power: ≥ 1200/1500 (kW/kVA)" | đúng; lượt không đổi |
| IB2300324220 | 145 kVA dự phòng → 1 x 125 kVA | 116 kVA dự phòng → 125 kVA | "Công suất liên tục: 125/100 (KVA/KW) - Công suất dự phòng: 145/116 KVA" | đúng (116 là kW) |
| IB2400219443 | ∅ → 100 kW | ∅ (không lượt) → 100 kW | "Công suất liên tục > 100/125 (Kw/Kva)" | đúng |
| IB2500445635 | ∅ → 400 kVA | 414 kW → 400 kVA | "đầu phát công suất liên tục ≤ 400/320 (kVA/kW)"; 414 KW là động cơ | đúng (gốc lấy công suất động cơ) |
| IB2400215103 | 5 kVA → 5 kVA | 15 kVA → 5 kVA | Chương V "Máy phát điện 5KVA"; tên gói 15kVA | đúng |
| IB2400191798 | 250 kVA → 250 kVA | 350 kVA → 250 kVA | "Công suất máy phát điện ~350KVA → 250KVA" (điều chỉnh), "Prime ≥ 250 KVA" | đúng |
| IB2300111838 | 200 kVA dự phòng (giữ) | 150 kVA → 200 kVA dự phòng | "Máy phát điện 200kVA"; tên gói 150kVA | số đúng; mức "dự phòng" do câu Phân tích (C2) |
| IB2300153051 (chỉ kiểu cũ) | 125; 145 kVA → 125 kVA | hai lượt → một lượt 125 kVA | "Công suất liên tục: 125/100 (kVA/kW)", "Công suất dự phòng: 145/116 (kVA/kW)" | đúng (một máy) |

Gói kiểu bot chỉ đổi tập cỡ mà lượt giữ (một cỡ, cap như cũ): IB2300248981 (trên). Kiểu bot `found` / lượt đổi ở 9 gói, kiểu cũ 1 gói (khác nhau); 980 / 990 gói y gốc ở cả hai kiểu.

## Giải thích dòng vào / ra (chi tiết từng dòng ở `co-may-bot.tsv`)
- Lượt đổi cap sang cỡ khác hẳn (IB2300111838 150 → 200, IB2400191798 350 → 250, IB2400215103 15 → 5, IB2500445635 414 kW (= 517 kVA) → 400 kVA):
  30 ra / 30 vào mỗi lượt — dải công suất của ứng viên theo cap, nên cả top thay.
- IB2300324220 116 kVA dự phòng → 125 kVA liên tục: 4 dòng ~110 kVA ra (stone-power SC125E5, acepow HPDD90 / APYT88 / LR4N5LPD), 4 dòng
  140–165 kVA vào (uleengen UC140GF, kaihua HC165GF, acepow APYT120, wintpower WTC165), 26 dòng giữ đổi điểm (mức khác).
- IB2400121273: gốc cap 0,5 kVA không ứng viên (top rỗng) → 30 dòng vào ở 8,5 kVA. IB2400219443: lượt mới 30 dòng. IB2300232318#1: lượt 15,2 kW
  mất 30 dòng; lượt 12 kW (#0) top y hệt (chỉ `all` đổi do bỏ `sizing` hai cỡ).
- Kiểu cũ IB2300153051: lượt 145 kVA mất (30 dòng); lượt 125 kVA thành gói một cỡ → `hintsOf` khác ở `phase` (null → 3) và `multiSize`
  (true → không) → 17 ra / 17 vào, 9 đổi thứ tự.

## Cách đo
- `node wt/suppliers/do-gop.mjs <wt> <wt-gốc>/suppliers/cn <out>.json --bidhist bidhist.json --hsmt hsmt.json [--size bidhist]` cho gốc (59f82ebf)
  và nhánh (8e92f05d), cùng thư mục cn; tải kho một lần ở lượt gốc (`--save-bidhist` / `--save-hsmt`). 4 lượt, 2 chạy song song, ~45 phút / lượt,
  RAM đỉnh 4,6–5,3 GB.
- So (script phiên, không commit): khoá lượt `<TBMT>#<i>`, so `top` + `topScore`; dòng vào / ra / đổi thứ tự–điểm ghi vào TSV. Cỡ của từng gói
  dựng lại bằng chính hàm của từng cây (`HT.botSizesOf`; kiểu cũ `sizesOf` + `runsOf`), so trên mọi 990 gói: lượt đổi = đúng các gói đổi cỡ.
- `capacity` / `sizesOf` / `prepCapOf` chỉ dựng cỡ và cap của lượt (và cỡ Gợi ý giá đấu qua `sizesFor`), không vào `hintsOf` / `candidates`;
  vì vậy lượt cùng cỡ ra top y hệt (997 / 997 kiểu bot, 1.127 / 1.127 kiểu cũ).

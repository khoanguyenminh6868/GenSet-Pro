# Đồng bộ thương hiệu: câu không nêu hãng tổ máy — Khoa quyết 13/12/2026 ~06:05

**Kết luận.** PR NHÁP #1591 (nhánh `claude/dong-bo-khong-to-may`, đầu `35765854ace682f3f937a8b309545586d216202b`), đặt trên #1569 (cùng vùng `syncCheck`; base của PR là nhánh #1569). Không merge.
- Khoa: "Không yêu cầu về hãng tổ máy thì xưởng TQ vẫn ok". `brandSyncOf` nay ghi `of`:
  - `parts` (câu chỉ đòi các bộ phận cùng hãng với nhau): `syncCheck` chỉ so họ hãng các bộ phận — cùng hãng → đạt (kể cả xưởng TQ), đã rõ khác hãng → trái, chưa rõ → "cần xác nhận". Lý do trên màn và chữ yêu cầu nói đúng ("cùng một hãng (HSMT không đòi hãng tổ máy)"); agent được dặn.
  - `genset` (nêu hãng / tổ máy: "cùng hãng … với tổ máy", "hãng / nhà sản xuất tổ máy", "chính hãng", "Toàn bộ máy phát điện / tổ máy …", tổ máy là một mục của danh sách bộ phận, "đồng bộ 2/3"): như cũ.
  - `unclear` (mơ hồ: "máy phát điện" có thể là tổ máy hoặc đầu phát, "thiết kế, sản xuất, lắp ráp bởi một nhà sản xuất", "website nhà sản xuất tổ máy", "cùng nhãn hiệu với nhà sản xuất"): như cũ, liệt kê kèm câu nguyên văn (`.tsv` P2).
- **Phân loại mọi câu** (1.552 HSMT + 1.417 lô, chữ tải 12/12 22:46Z): 264 câu đồng bộ — 120 parts, 80 genset, 64 unclear (28 "website nhà sản xuất…", 27 "lắp ráp bởi một nhà sản xuất", 13 khác: "thiết bị máy phát", "của / với nhà sản xuất", "hãng sản xuất máy phát điện"; 2 câu trong 13 có lẽ là parts mà luật để mơ hồ: IB2400484488 lô, IB2400475109 HSMT — giữ như cũ). Đọc tay: gói mẫu Khoa / điều phối nêu đều đúng (bên dưới).
- **Top 30** (do-gop, cùng bidhist / `cn` main 3d78af17; gốc = main + #1569 kể cả L1–L4 `9a4c94cc`; 988 gói / 1.127 lượt, 0 lỗi mỗi bên): 1.044 y hệt, **83 lượt đổi, cả 83 ở gói có câu `parts`**, hạng 1 đổi 77, điểm dòng chung 0 khác.
  - Hạng 1 mới của 83 lượt (chạy lại `candidates`, khớp do-gop 83/83): 0 trái câu; 11 "đạt" (2/2 hoặc 2/3 bộ phận cùng hãng Cummins: động cơ Cummins + đầu phát Stamford); 72 "cần xác nhận" (41 chưa rõ hãng bộ điều khiển, 15 chưa rõ đầu phát + BĐK, 14 chưa rõ đầu phát, 1 chưa rõ cả ba, 1 Denyo chính hãng).
  - Hạng 1 cũ phần lớn là yongcai-elecmama (NCC phân phối, động cơ Yuchai + đầu phát Elecmama) / ade-power / comappower / lister-petter — các dòng trước đây "cần xác nhận" vì mọi xưởng lắp ráp bị coi trái câu nên xếp trên; nay xưởng lắp ráp có bộ phận cùng hãng (stone-power, fdk-energy, koten-power, acepow-fuan… với Cummins + Stamford / HC / UCI) không còn trái câu và đứng trên theo điểm.
- **Test:** `node --test suppliers/*.test.mjs` 2.956 test, 2.954 qua, 2 bỏ qua, 0 lỗi; `dong-bo-khong-to-may.test.mjs` 2 test đỏ trên #1569. `oem-dong-bo.test.mjs` (IB2400229394 "Toàn bộ máy phát điện gồm…") giữ như cũ.

**Câu cần Khoa quyết**
1. **Câu "lắp ráp bởi một nhà sản xuất"** (vd "Động cơ, đầu phát, bảng điều khiển được thiết kế, sản xuất, lắp ráp bởi cùng một nhà sản xuất", IB2300005377; "… bộ lọc gió … phải được thiết kế, sản xuất và lắp ráp đồng bộ từ một nhà sản xuất", IB2400100405): có phải là đòi hãng tổ máy không? Đề xuất: CÓ (lắp ráp cả bộ = hãng làm tổ máy); hiện giữ như cũ (= đòi hãng tổ máy) và liệt kê ở `unclear`.
2. **"thông tin có trên website nhà sản xuất tổ máy"** (28 câu kiểu "Máy phát điện chạy dầu diesel bao gồm đồng bộ động cơ, đầu phát và vỏ chống ồn cùng một nhãn hiệu, thông tin này có trên website nhà sản xuất…"): đề xuất coi là `parts` (website chỉ là nơi tra), hiện giữ như cũ.
3. **"Thiết bị máy phát được đồng bộ từ một nhà sản xuất (bao gồm: Động cơ, đầu phát …)"** (IB2300146335, IB2400122312): đề xuất `parts`; hiện giữ như cũ.

## 1. Gói mẫu
- `parts` (đổi): IB2300135189 "Động cơ và đầu phát đồng bộ cùng một thương hiệu sản xuất"; IB2300277166 "Động cơ và đầu phát cùng một hãng sản xuất; tổ máy có vỏ cách âm"; IB2400299108 ×3 "… gồm động cơ và đầu phát cùng một hãng sản xuất, lắp ráp tổng thành và test trước khi xuất xưởng"; IB2400606080 "Các thành phần chính là động cơ và đầu phát được sản xuất đồng bộ bởi 01 nhà sản xuất"; IB2400120387 "Máy phát điện và động cơ được sản xuất đồng bộ cùng một hãng" (Khoa 13/12: máy phát điện = đầu phát).
- `genset` (giữ): IB2300307974 "… động cơ, đầu phát cùng một hãng sản xuất với tổ máy"; IB2300139360, IB2300165519 "cùng hãng sản xuất với tổ máy phát điện"; IB2300319854 "Tổ máy, động cơ, đầu phát đồng bộ thương hiệu"; IB2400229394 "Toàn bộ máy phát điện gồm động cơ, đầu phát, bảng điều khiển phải cùng 01 thương hiệu" (ca welland Khoa đã chốt); IB2600448676 "2 trong 3 bộ phận chính … phải cùng thương hiệu của tổ máy phát điện".
- `unclear` (giữ, câu hỏi 1–3): IB2400030643 "do hãng sản xuất máy phát điện thiết kế"; IB2300146335, IB2400122312 "Thiết bị máy phát được đồng bộ từ một nhà sản xuất".

## 2. Cách đo
- `of.mjs`: `brandSyncOf` của nhánh trên mọi chữ → P2. `do-gop.mjs` của từng cây (gốc 9a4c94cc, nhánh) cùng bidhist 12/12 22:46:54Z, cùng `cn` của main 3d78af17. `explain.mjs`: chạy lại `candidates` cho 83 lượt đổi, in lý do đồng bộ của hạng 1 mới (P1, cột cuối). Script ở scratchpad phiên, không commit.
- Bản thử bỏ (đo 13/12): luật "lắp ráp ở bất kỳ đâu trong câu = tổ máy" làm IB2400299108 thành `genset`; luật xét 60 ký tự sau chữ bắt bỏ sót câu có nhãn "Đồng bộ thương hiệu:" (chữ bắt là nhãn: IB2600448676 ra `parts`); luật "tổ máy là mục danh sách" khi không đòi đứng cạnh chữ bộ phận bắt nhầm "Cấu hình tổ máy, tiêu chuẩn".
- Ghi chú quy trình: thay thân `syncOfWhom` một lần bằng python thay khối (đã soát diff), và nối test L1/L2/L4 vào `hsmt-cau-4-9.test.mjs` bằng heredoc — trái dặn "chỉ Edit / Write"; mọi sửa khác bằng Edit.

## 3. Tệp
`dong-bo-khong-to-may.tsv`: P1 = 83 lượt đổi (câu trích, hạng 1 cũ / mới, vị trí bên kia, lý do đồng bộ của hạng 1 mới); P2 = phân loại 264 câu đồng bộ (câu trích ≤ 280 ký tự).

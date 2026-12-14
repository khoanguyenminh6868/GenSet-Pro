# Hãng G7 / nơi sản xuất + điện áp tổ máy (Khoa duyệt 15/12/2026) — báo cáo

**Kết luận.** Hai PR NHÁP, chưa merge, CI xanh, đã gộp main 88f5b2da: **#1716** (G7, nhánh `claude/g7-hang-lap-rap`, đầu `415405bb38c79edde3b4f4e6510b04ec4ade0652`), **#1717** (điện áp, nhánh `claude/dien-ap-hsmt`, đầu `b00085eabc02eb717b916c34c0d126522f0fa649`).
- **#1716 đọc cách mới trên MỌI chữ** (1.987 chữ HSMT thật `hsmttext` + 1.129 lượt lô bidhist, tải 14/12 17:32Z): **8 mục / 4 gói đổi**, không mục nào khác đổi (bảng A).
  - (a) IB2300249535 HSMT + lô: nền "nơi sản xuất" → **"thương hiệu"**. Nhưng **bobig D905 vẫn không vào**: bobig là xưởng Trung Quốc, thương hiệu tổ máy Bobig không phải hãng G7; luật sẵn có `brandMakers` chỉ thêm OEM thương hiệu G7 có liên kết nhà máy G7 (thêm cat-tianjin, mhi-china — không có máy 5 kVA). Top 30 lượt này y hệt (câu hỏi C1).
  - (a, đổi thêm cùng luật) IB2400473260 lô: nền → thương hiệu (dòng động cơ "Thương hiệu … EU hoặc G7 hoặc tương đương; xuất xứ do nhà thầu cung cấp thông tin" trước bị nhãn "Hãng, xuất xứ" kéo thành nơi SX). Top 30 y hệt.
  - (b) IB2500287209 HSMT + lô #0 #1: G7 động cơ → **không lọc** (HSMT "một trong bốn / hai yêu cầu sau:"; lô Phần 2 "cùng thương hiệu với tổ máy hoặc … G7").
  - (c) IB2300062472 HSMT: không lọc → **G7 động cơ** (nhãn "Hãng sản xuất:" ba dòng trên). Không kéo nhầm: chỉ đúng 1 chữ đổi vì luật này; dòng G7 của đầu phát (dưới "II Yêu cầu về đầu phát") vẫn không thành nhóm động cơ. Lô của gói vốn đã G7. "G7, OECD, NICs" đọc là G7 chặt (câu hỏi C2).
- **#1716 top 30** (do-gop, cùng bidhist, cùng `cn` của 9e28380b, 1.129 lượt mỗi bên, 0 lỗi): **1.127 y hệt, 2 đổi** (IB2500287209 #0 #1), hạng 1 đổi 1 (#1: gb-power Perkins 404D-22TG → wintpower FAW 4DW92-35D), **0 dòng đổi điểm**; 1.418 dòng vào `all` = dòng động cơ ngoài G7 nay được xét. Mọi dòng vào / ra / đổi hạng ở bảng B.
- **#1717 điện áp**: HSMT đọc được điện áp ở 719 / 1.129 lượt (380: 169, 400: 243, 380/400: 110, 380–415: 41, một pha 220–240: 145, 6,3–6,6 kV: 13…). Dòng NCC ghi điện áp so được: ~12.000 / 63.627 dòng động cơ (với HSMT 380 V ba pha: 10.107 khớp, 2.472 lệch).
- **Mức điểm** (khớp +P, lệch −P), top 30 gốc ↔ nhánh, MỌI dòng đổi điểm đúng ±P (0 dòng khác):

| P | lượt top đổi | hạng 1 đổi | cặp đổi thứ tự trong top 30 | cặp vượt có chênh gốc ≥ phần được hơn |
|---|---|---|---|---|
| 2 | 669 | 155 | 3.288 | 311 |
| **5 (chọn)** | 669 | 200 | 5.463 | 251 |
| 9 | 669 | 221 | 8.420 | 244 |

  Chọn **5**: chênh khớp ↔ lệch = 10 < 20 (điểm nhỏ nhất của một thông số đạt HSMT ở `spec-wants`: IP / nạp khí) nên máy khớp điện áp không bao giờ vượt máy đạt thêm một yêu cầu kỹ thuật chỉ nhờ điểm; mọi cặp vượt nhờ điện áp có chênh gốc ≤ 9 (P = 5: 0–9). Đồng thời 10 > 8 (điểm của một khoá thông số có số ở `candidates`): ở P = 2 (chênh 4) một dòng 127/220 V có thêm một khoá thông số vẫn đứng trên dòng 380/220 V. P = 9 đổi thứ tự gấp rưỡi P = 5 mà hạng 1 gần như cùng (221 ↔ 200); P = 2 chỉ phân hạng dòng gần bằng điểm (cặp vượt có chênh gốc 0–3). 669 lượt đổi ở cả ba mức vì mọi dòng khớp đều được cộng (dòng không ghi điện áp đứng sau dòng ghi khớp khi bằng điểm). Hạng 1 đổi ở P = 5: 197 lượt dòng mới khớp (+5) thay dòng không ghi điện áp, 2 lượt thay dòng lệch, 1 lượt do luật ghim 5 dòng đầu của luật B (cả hai +5).
- **Westinpower** (nơi lỗi lộ ra): TP1100TS hai tờ cùng khoá dòng (IB2300280537, IB2400393855): tờ 380/220 V 292 điểm, tờ 127/220 V 282 (trước cùng 287) → bản khớp đứng chỗ đó; tab Tổ máy không đổi (một mục).
- **Bước chấm** (`voltChecks`): lệch → "chưa rõ" (không loại, `scoreOf` xếp sau); cùng mức giữ như cũ: "đạt" chỉ khi dòng ghi đúng các số HSMT (`stdChecks`, test 2026-11-10 khoá 400/230 ↔ 380/220 là "xác nhận khi đặt hàng"). Bản đầu chấm "đạt" cho cùng mức đã làm đỏ 4 test (1 test đó + 3 hồi quy `regress-config`) → sửa theo cách sẵn có. Bước chấm KHÔNG đo trên kết quả thật (cần lượt agent), chỉ test.
- **Tương đương 380/400/415 V**: code có hai cách — `currentChecks` (Codex R261: điện áp dây lệch ≤ 10 % là cùng mức) và `stdChecks` (đúng số HSMT). Bước chọn dùng cách thứ nhất (không có cách nào khác cho "xếp hạng"), bước chấm giữ cách thứ hai. Không đặt luật mới (câu C3 chỉ để Khoa biết / chốt).
- **Câu hỏi**: `cau-hoi/g7-dien-ap.md` (C1–C4, không câu nào chặn PR).

Chi tiết dưới đây; danh sách dài ở `nghiem-thu/g7-dien-ap.tsv`.

## 1. Cách đo
- Chữ: `hsmttext` (1.987 tài liệu, tải 14/12/2026 17:35Z) + bidhist (1.630 doc, 990 gói máy phát, tải 14/12/2026 17:32:37Z). Không commit chữ HSMT / bidhist. Script ở scratchpad phiên (không commit): `corpus.mjs` (originOfHsmt / partOriginOfHsmt / partsOnlyOf / gensetOriginOf mọi chữ, lô theo từng lượt như do-gop), `cdiff.mjs` / `ctsv.mjs`, `cmp.mjs` (top 30 mọi lượt), `vexp.mjs` (hạng 1, cặp vượt), `one.mjs` (một gói), `bm.mjs`, `vfit.mjs` / `vodd.mjs` (điện áp HSMT + dòng NCC).
- Top 30: `suppliers/do-gop.mjs` của mỗi cây; gốc 9e28380b, PR 1 1717acb1, PR 2 6e873685 (`GENBID_VOLT_POINTS` = 2 / 5 / 9); cùng `cn` của 9e28380b, cùng bidhist. Lượt PR 1 và P = 9 bị hết RAM giữa chừng, chạy tiếp bằng tệp phần (cùng commit, cây tách tại đúng commit). Sau đo chỉ thêm `suppliers/CLAUDE.md`, sửa `voltChecks` (bước chấm, `candidates` không đổi) và gộp main 88f5b2da: số đo là của gốc 9e28380b.
- Test: #1716 `g7-hang-lap-rap.test.mjs` 4 test (đỏ cả 4 trên main); #1717 `dien-ap-hsmt.test.mjs` 5 test (đỏ trên main). CI `suppliers` xanh cả hai (verify + toàn bộ `suppliers/*.test.mjs`).

## 2. #1716 — bảng A: mục đổi cách đọc (đủ, không lấy mẫu)
| Mục | Nguồn | Trước | Sau | Vì sao |
|---|---|---|---|---|
| IB2300062472 | HSMT | không nhóm | g7, bộ phận (động cơ), nền origin | (c) nhãn "Hãng sản xuất:" dòng 178, G7 dòng 181 ("Thuộc các nước" / "1 bắt buộc đáp ứng" / "nhóm G7, OECD,") |
| IB2300249535 | HSMT | g7 tổ máy, origin | g7 tổ máy, **brand** | (a) câu dòng 30–31 "do các hãng của các nước thuộc khối G7 sản suất, lắp ráp tại các nước thuộc khối G7 hoặc tại các nước không thuộc khối G7" |
| IB2300249535#0 | lô | g7 tổ máy, origin | g7 tổ máy, **brand** | (a) vế 2 dòng 3; dòng 15 / 22 động cơ / đầu phát "Có thương hiệu … G7 hoặc tương đương, xuất xứ hàng chính hãng" phân nền theo giá trị |
| IB2400473260#0 | lô | g7eu tổ máy, origin | g7eu tổ máy, **brand** | (a) dòng 11 "Thương hiệu thuộc các hãng EU hoặc G7 hoặc tương đương; xuất xứ do nhà thầu cung cấp thông tin" |
| IB2500287209 | HSMT | g7 bộ phận; engine / alternator brand | không nhóm; bộ phận null | (b) dòng 21 "…đáp ứng một trong bốn yêu cầu sau:" + 4 dòng "+"; dòng 314 "…một trong hai yêu cầu sau:" |
| IB2500287209 | lô (bộ phận) | engine / alternator brand | null | (b) |
| IB2500287209#0, #1 | lô | g7 bộ phận | không nhóm | (b) dòng 2 "…một trong bốn tổ hợp: …"; dòng 24 Phần 2 "Động cơ cùng thương hiệu với tổ máy hoặc động cơ thương hiệu các nước G7" |

Không đổi (soát): IB2300223728 HSMT (cùng câu "lắp ráp … không thuộc khối G7", không có lượt lô): vẫn nền origin vì dòng động cơ / đầu phát "Có thương hiệu của các nước G7, xuất xứ" bị ngắt dòng trước "hàng chính hãng" (đọc theo nhãn có "xuất xứ"). Không sửa trong PR này (một gói, không lượt top 30; ghi ở `suppliers/CLAUDE.md`).

## 3. #1716 — top 30 (bảng B ở .tsv)
- IB2500287209#0: 17 vào / 17 ra / 8 đổi hạng; hạng 1 giữ. Vào: 9 dòng động cơ ngoài G7 + 8 dòng G7; ra: 17 dòng G7.
- IB2500287209#1: 23 vào / 23 ra / 7 đổi hạng; hạng 1 gb-power 404D-22TG (Perkins) → wintpower 4DW92-35D (FAW). Vào: 13 ngoài G7 (gồm dòng hạng 1 mới; Yangdong, SDEC, FAWDE, Weichai, Yuchai) + 10 G7; ra: 23 G7.
- Dòng G7 vào / ra cùng lượt: điểm không đổi (0 dòng đổi điểm); thứ tự do trần mỗi hãng (`MAKE_CAP`) và chia chỗ theo model của luật B khi có thêm hãng.
- IB2300249535#0, IB2400473260#0: nhóm NCC thêm cat-tianjin, mhi-china (`brandMakers`), không dòng nào của hai NCC hợp công suất 5 / 12 kVA → top 30 y hệt.

## 4. #1717 — điện áp
- Đọc HSMT (`voltNeedOf`): dòng "điện áp / voltage" + số V; bỏ ổn định / dao động / dải chỉnh, ắc quy / DC / sạc / khởi động, ATS, cáp, ổn áp, tủ, module, dải đo, biến áp; "400 & 440 VAC" là hai mức; "4000/230V" (gõ sai, IB2400029771 / IB2400064176) không chấm. Đã soát mọi mức lạ (720 V đầu máy D19E IB2200028736 / IB2600321165, 416 V IB2600457659, 6,3–6,6 kV 13 lượt, 400/440 IB2400073761): đều là chữ HSMT ghi.
- Dòng NCC (`rowVoltsOf`): spec `voltage` (9.324 dòng có), `setVolt` (62), ô tiêu đề bảng có "NNN/NNNV" (3.249 dòng so được). Không so: "230V" / "120/240" một mình ở gói ba pha (không biết hệ), ô dính số ("PF=0.8400/230V" wintpower).
- Tương đương: lệch ≤ 10 % điện áp dây (380 ↔ 400 ↔ 415; 440 / 480 / 127-220 khác).
- Lượt đổi: 669 / 1.129 top đổi, 7 chỉ `all` đổi, 453 y hệt (410 lượt HSMT không nêu điện áp + lượt mà mọi dòng cùng khớp / cùng không ghi). Mọi dòng `all` đổi điểm đúng ±P: P = 5 → +5 ở 98.307 dòng-lượt, −5 ở 2.636, khác 0.
- Cặp vượt "không chỉ nhờ điểm" (chênh gốc ≥ phần được hơn: 251 ở P = 5): do luật ghim 5 dòng đầu của luật B (`PIN_TOP`) và trần mỗi NCC / hãng xếp lại khi điểm các dòng khác đổi — vd. IB2600164177#0 yongcai 6BTAA5.9-G2 (337 → 342, cũng +5) từ hạng 1 xuống 6 vì không còn trong 5 dòng ghim; vẫn trong top 30.
- Danh sách mọi dòng vào / ra / đổi hạng / đổi điểm (P = 5) ở .tsv phần C.

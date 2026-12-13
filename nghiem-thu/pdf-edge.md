# pdf-edge: đọc 96 tờ PDF thông số (fg-wilson, elcos, aurora, marathon)

Khoa duyệt 13/12/2026. Hai PR **nháp**, chưa merge: #1604 (fg-wilson) và #1605 (elcos + aurora + marathon). Hai nhánh độc lập, gộp thử với nhau không xung đột (thử lại sau lần gộp main cuối).

## Tóm tắt

| NCC | Tờ | Tải được | Đã nạp | Kết quả |
|---|--:|--:|--:|---|
| fg-wilson | 82 | 82 | 78 | 170 bản ghi, 5.100 thông số; 68 tổ máy đã có trên web được thêm số, 10 khoá tổ máy mới |
| elcos | 10 | 8 | 4 | 389 bản ghi (50 và 60 Hz riêng), 232 tổ máy mới |
| aurora | 3 | 3 | 3 | 5 bản ghi, 3 tổ máy |
| marathon | 1 | 1 | 1 | 202 đầu phát 60 Hz (kW) |

- Tải bằng curl, cách nhau 6 giây. Không gặp 401, 403, 429 hay CAPTCHA, không cần mở Edge. Elcos PRO và ZIP trả 404.
- Không bản ghi cũ nào đổi (spec-diff của CI: 0 đổi ở cả hai PR; số "mất" là 8 và 14 bản ghi chỉ đổi số thứ tự bảng).
- PDF và ảnh render chỉ ở `genbid-work\pdf-edge\`, không vào git.
- **Top 30: mới đo MẪU**, 44 lượt của 992 gói (cứ 16 gói lấy 1, gộp cả hai PR, so với main trước lần gộp cuối). 32 / 44 lượt y hệt; 10 dòng vào, 10 dòng ra; mọi dòng đổi đã giải thích ở mục "Top 30". Phải đo đủ trên cloud trước khi merge.
- Phép so tab Tổ máy (`tab-to-may-so.mjs`): 48.225 dòng, lệch 0.
- Main đổi nhiều trong ngày nên mỗi nhánh đã gộp main nhiều lần. Aurora: #1586 đã đưa cùng ba tổ máy từ trang web, PDF nay chỉ thêm thông số.

## Câu cần Khoa

1. **P26-3S**: web không có bản ghi vì ô động cơ trên trang hãng sai; tờ ghi Perkins 1103A-33G1. Nạp theo tờ?
2. **P40-4S**: tờ ghi 1103C-33TG3, web ghi "1103C-33TG2/3". Coi là một?
3. **P500-3**: tờ in "P500-3_SA", 450 / 500 kVA, web 455 / 500. Có phải cùng máy?
4. **P400-3**: tờ tiếng Tây Ban Nha. Có làm bộ đọc riêng cho một tờ này?
5. **Tên đôi**: web ghi "P2000-3M / P2000-3", tờ in "P2000-3M" nên thành tổ máy riêng (10 model). Gộp?
6. **Tiêu hao 60 Hz**: 7 tờ có cả 50 và 60 Hz; trường tiêu hao của bản chuẩn không ghi tần số nên số 60 Hz chưa nạp. Thêm điều kiện Hz?
7. **Bộ điều khiển "FG100"** (54 tờ) và **DynaGen TG350** (aurora) chưa có trong danh mục bộ điều khiển. Thêm?
8. **Elcos BF** (nạp từ 13/11): 178 dòng cùng bố cục nhưng bộ đọc chung chỉ ra 1 bản ghi và ghi sai mức. Đọc lại bằng bộ đọc mới?

Câu 1–3: main vừa có #1565 (PDF câu 8: tờ khác động cơ với web thành cấu hình riêng). Nếu áp luật đó cho fg-wilson thì các tờ này có thể nạp luôn, chưa thử.

## Top 30 (mẫu 44 lượt)

Gốc = main sau #1579; mới = gốc + cả hai PR. Các lần gộp main sau đó (#1581, #1586, #1565…) chưa nằm trong phép đo.

- Điểm của dòng có sẵn chỉ tăng, không dòng nào giảm: 335 dòng trong danh sách ứng viên, 17 dòng thuộc top 30. Lý do: mỗi loại thông số của động cơ được 8 điểm (tối đa 8 loại), tờ mới bổ sung loại còn thiếu nên dòng của mọi NCC dùng động cơ đó cùng tăng. Ví dụ TAD1342GE 7 → 8 loại (+8, 113 dòng), 1506A-E88TAG4 5 → 8 (+24), 404D-22G1 1 → 8 (+56), 3TNM74F-NGGE 0 → 5 (+40), 2806A-E18TAG1 2 → 8 (+48).
- Phần +6 / +18 là của đầu phát (3 điểm mỗi loại thông số): LL5114H từ 4 lên 11 loại, LL7224L từ 0 lên 11, đều nhờ tờ FG Wilson. F4L2011 và BF4L2011 +68 = 8 + 60 vì nay có hãng Deutz (5 động cơ từ không hãng thành Deutz: BF4L2011, F2L2011, F3L2011, F4L2011, F4L914). Không động cơ nào đổi sang hãng khác.
- 9 dòng elcos mới vào danh sách ứng viên (IB2400164837: 4, IB2400236068: 5), chưa dòng nào vào top 30.
- 4 dòng động cơ 1103D-33G3 bị loại ở IB2400164837 (fg-wilson P26-6S, P33-6, tecnogen PK37TSX**, hgi HRD300T1): trước không nguồn nào ghi thông số động cơ này, nay tờ FG Wilson ghi 3 xi lanh, tỉ số nén 19,25:1, không đạt HSMT.

| Gói | Vào | Ra | Vì sao |
|---|---|---|---|
| IB2200084263 | voltgent 1506A-E88TAG3 (487) | longkai 6CTAA8.3-G9 (481) | thêm thông số đầu phát LL5114H |
| IB2300018261 | kaihua TAD1342GE (270) | rise-power P126TI (265) | động cơ +8 |
| IB2300083662 | voltgent 1506A-E88TAG2 (272) | bobig 6DTAA8.9-G21 (269) | thêm thông số đầu phát LL5114H |
| IB2300163844 | powerzoo, elitech 3TNM74F-NGGE (205) | elitech 3Z11G42 (196), rise-power 3N17D (180) | động cơ +40 |
| IB2300214975 | kaihua TAD1342GE (270) | uleengen CA6DM2J-39D (269) | động cơ +8 |
| IB2300245556 | comappower 3TNV76 (209) | kaihua 3Z11G42 (203) | động cơ +8 |
| IB2400027592 | voltgent QSK19-G21 (222) | jet-power 4006-23TAG3A / S6L1D-C4 (280, hạng 5) | voltgent 2806A-E18TTAG5 tăng 266 → 284, chiếm chỗ giữ của 5 dòng đầu; dòng jet-power thành dòng thứ hai của cùng động cơ, phải nhường model khác (luật B) |
| IB2400164837 | mahindra 3445TCI-GM-C2 (75) | fg-wilson 1103D-33G3 (71) | bị loại, xem trên |
| IB2400352866 | fg-wilson 2806A-E18TAG1 (129) | acepow D22B3 (127) | động cơ tăng điểm |

## Cách đọc và kiểm

- fg-wilson: so số với toạ độ chữ trong PDF bằng công cụ tách biệt với bộ đọc: 951 số khớp, 0 lệch, 7 thiếu có chủ ý (nước làm mát 60 Hz). Bốn tờ P26-3SU, PE2500-1, PE2500-2 và bản 10,5 kV không có trong phép so này.
- Soát mắt fg-wilson 17 tờ: P9.5-4, P14-6S, P26-3SU, P33-3, P55-3, P88-6, P110-3, P220-3, P249-5, P300-4, P450-3, P550-2, P813-1, P2500-1P, P1000-1M, PE2500-2 HV, P2250-3M. Các số nhìn thấy đều khớp; tám ảnh cắt mất chiều cao và khối lượng nên hai số đó chưa nhìn.
- Soát mắt elcos 5 trang (SS 10–40 và 275–400 kVA, GMV, TLC, ECHO), marathon 2 trang (PMG 480 V, 1200 rpm): khớp.
- Cột LTP / PRP của elcos là hình, không có trong chữ; đã nhìn trên trang render. LTP ghi là dự phòng, PRP ghi là prime.

## Không đọc, có lý do

- fg-wilson: ngắn mạch, điện kháng, độ méo (không ghi tải), "Battery Charger Amps" (không rõ của bộ nào), cột 60 Hz của tờ chỉ định mức 50 Hz, tiêu hao dự phòng của PE2500-2 10,5 kV (tờ gõ hỏng). P7.5-1S và P12-1S trống hãng đầu phát.
- Công suất tờ khác web: P1100-1M 1010 / 1110 (web 1000 / 1100), P375-4 prime 343,8 (web 338). Giữ cả hai nguồn.
- elcos: RB, SAPS, TF, AGRIPLUS2 không có tổ máy kèm động cơ. Ba dòng iECHO (mã động cơ là logo), GE ECHO 110 H BM AE (ghi GX 390 nhưng 628 cc), bảng 48 VDC của TLC. "Stage 0" không ghi thành tiêu chuẩn khí thải.
- aurora: dung tích AGi6Y ghi "0.99 (cc)", đầu phát AGi25H-T ghi hai model khác nhau ở hai trang, tiêu hao không ghi "mỗi giờ".
- marathon: rated = liên tục NEMA H 125 °C, standby = NEMA H 150 °C. Mỗi model đọc một điện áp. Năm model Class F ghi "N/A" ở cột H không có bản ghi.

Từng tờ: `pdf-edge.tsv` (URL, SHA-256, kết quả, lý do). Mã tạm của bước kiểm: `genbid-work\pdf-edge\cong-cu\`.

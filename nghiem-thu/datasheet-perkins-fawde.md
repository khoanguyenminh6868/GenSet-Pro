# Datasheet hãng từ perkins.com và fawde.com/engine (phiên ds-perkins-fawde, 14/12/2026)

## Tóm tắt
- Robots: perkins.com chỉ cấm `/*/search`, `/bin/` (không vào hai đường đó). fawde.com cho hết. s7d2 / caterpillar.scene7.com không có robots.txt (404); emc.perkins.com không có (trang lỗi).
- Perkins: tải **87 PDF** vào `genbid-work\datasheet-hang\dong-co\perkins-com\` (kèm `_index.tsv`), từ 76 trang "Electric Power Generation › Diesel Engines".
- Model Perkins ≥ 3 NCC: cần 182, **có tờ mới 119**, chỉ có tờ cũ (repo / datasheet-hang) 19, không có tờ 44. Mọi model ≥ 1 NCC (kể cả cách ghi lạ): 317, có tờ mới 131.
- FAWDE ≥ 3 NCC: cần 82 (mọi: 154), **có tờ 0**. fawde.com/engine chỉ có động cơ xe (China V / VI, khí): 25 trang bảng (7 trang 6DL ở `l1-`…`l6-series/` lần đầu bỏ sót, bổ sung sau khi Khoa hỏi), lưu chữ ở `fawde-com\`, không model máy phát nào khớp. Không gán tờ gần giống.
- Bị chặn: 1 link đòi đăng nhập. Link chết trên perkins.com: 6 (CDN trả 404).

## Link anh phải tự bấm (đòi đăng nhập Caterpillar)
- 2606A-E13TAG: https://emc.perkins.com/cwsdirect.ashx?media_string_id=100024EN- (trang sản phẩm …/diesel-engines/126021.html). Tờ 2606C-E13TAG đã tải được.

## Tờ hãng mới trái số đang có trong repo (tỉ số nén)
| Model | Tờ perkins.com 14/12 | Đang có trong repo |
|---|---|---|
| 4012-46TAG2A | 12,8 | tờ hãng repo `sources/perkins/1036.md` (bản đại lý dbg.co.th) ghi 13,6; NCC ghi 13 / 13,6 / 13,1 |
| 4012-46TAG3A, TWG2A, TWG3A | 12,8 | NCC ghi 13 / 13,6 (gần như không ai ghi 12,8) |
| 4008-30TAG1/2/3 | 12,8 | NCC ghi 13 / 13,1, không ai 12,8 |
| 4016-61TRG1/2/3 | 13 | một phần NCC ghi 13,6 |
| 2506D-E15TAG2 | 16 | 3 NCC ghi 17, không ai 16 |
| 1706A-E93TAG1 | 16,5 | 1 NCC ghi 15,8 |
| 2206D-E13TAG3 | 16,3 | 1 NCC ghi 15,8 |
| 2806A / 2806C (TAG1A, TAG2) | 14,5 hoặc 14 (tờ gộp) | 1 NCC ghi 16 |
| 1104D-44TG2 | 18,2 | 2 NCC ghi 19,3; trang web Perkins cũ (`114.md`) ghi dải 18,2–19,3 |

Trong các tờ `sources/perkins/1001–1067` mà script đọc được dòng "Compression ratio", chỉ 1036 trái. Danh sách lệch đầy đủ ở cuối tệp.

## Perkins ≥ 3 NCC chưa có tờ nào
1006TG1A (21), 4016-61TRG3X (15), 404J-22G (11), 1006TAG2 (10), 1606A-E93TAG5 (10), 1306C-E87TAG3 (9), 2506C-E15TAG1 L (8), 1106C-E66TAG4 (7), 1306A-E87TAG6 (6), 1606A-E93TAG4 (6), 2506C-E15TAG2 L (6), 2806A-E18TAG1 (6), 2806A-E18TAG2 L (6), 2806C-E18TAG2 (6), 404A-22G (6), 1506A-E88TAG3 L (5), 2206C-E13TAG3 L (5), 2506D-E15TAG2 L (5), 4012-46TWG2 (5), 4016-61TRS2 (5), 5012C-E46TAG6 (5), 1103A-33G1 (4), 1103D-33G3 (4), 1306A-E87TAG4 (4), 1506A-E88TAG5 L (4), 1706A-E93TAG1 L (4), 2206D-E13TAG3 L (4), 4006-23TRS1 (4), 4006-23TRS2 (4), 4008-30TRS1 (4), 4008-30TRS2 (4), 4016-61TRS1 (4), 403D-15G L (4), 404D-22G1 (4), 404D-22G L (4), 5016AC-E61TRG3 (4), 1106A-70TAG1 (3), 1506C-E88TAG2 (3), 2206F-E13TAG2 (3), 4016TAG (3), 403A-11G (3), 404J-E22TA (3), 5012C-E46TAG5 (3), 5016A-E61TRG1 (3)

## Cách làm và giới hạn
- Trình duyệt: Edge trên KHOAMINIPC (phiên mở lên; lúc đầu tiện ích nối với Edge ở máy khác nên tệp rơi sang máy đó, ở đó có thể còn một tệp `dspf-perkins-links.json` trong Downloads, xoá được).
- Anh đã cho phép "tải nhiều tệp" cho s7d2.scene7.com và emc.perkins.com trong Edge; muốn thì gỡ ở edge://settings/content/automaticDownloads.
- Banner cookie perkins.com: chọn "Từ chối tất cả"; popup khảo sát: chọn "No". Không đăng nhập, không gửi form. Nút DOWNLOAD kiểu `auth-download` không bấm, chỉ lấy link "specification sheet" công khai.
- PDF tải bằng fetch cùng nguồn trong trang rồi lưu; đọc trang cách nhau ≥ 3 giây.
- 6 link chết (404): 1104D-E44TG1 1800 (C10379364), 2506D-E15TAG1 (CM20150115-16314-06879), 4008TAG1A / 2A / 1 / 2 (CM20150119-34922-29966, -35204-48641, -34714-02665, -35113-46220). Model 4008 và 1104D-E44TG1 còn tờ cũ trong datasheet-hang.
- Trang không có link tờ: 404J-22G, 1103C-33TG, 1103D-33G, 1206D-E70TTAG.
- "Khớp model NCC" = tờ in đúng từng ký tự mã (bỏ dấu cách / gạch). Biến thể "L", "★", "TRG3X", TRS (khí) không gán.
- Chỉ trang Diesel Engines của mục phát điện; không tìm tờ ngoài hai trang anh nêu.
- So sánh mới chỉ tỉ số nén, nòng × hành trình, dung tích (đọc tự động); **công suất kVA / kWm, tiêu hao chưa so** (để phiên nạp số làm, kèm soát từng cột TAG của tờ gộp).
- Số trang, sha256, URL, dòng công suất 50 / 60 Hz: `perkins-com\_index.tsv`. Theo model: `nghiem-thu/datasheet-perkins-fawde.tsv`.

## Lệch dung tích / nòng × hành trình so với dòng NCC (chủ yếu lỗi phía NCC hoặc bộ đọc, không phải tờ)
```
model	truong	to_moi	repo_khac(gia_tri:so_NCC, *=co ho so perkins)
1103A-33G	bs	105x127	105*128:1	32 NCC khop
1104C-44TAG2	disp	4.41	12.6:1	45 NCC khop
1104C-44TAG2	bs	105x127	100×127:1 ; 100*127:1	33 NCC khop
1104D-44TG2	compr	18.2	19.3 ：1:1 ; 19.3:1:1	0 NCC khop
1106A-70TAG2	compr	18.2 | 16	17 : 1:1	19 NCC khop
1106A-70TAG2	disp	7.01	6.6:1 ; 6.6L:1	39 NCC khop
1106A-70TAG2	bs	105x135	100×127:1 ; 103 × 135 mm:1 ; 100*127:1	33 NCC khop
1106A-70TAG4	disp	7.01	9.7:1 ; 9.7L:1	38 NCC khop
1106A-70TAG4	bs	105x135	116×136:1 ; 103 × 135 mm:1 ; 116*136:1	32 NCC khop
1106A-70TAG3	compr	18.2 | 16	16.5:1:2 ; 16.8：1:1	15 NCC khop
1106A-70TAG3	disp	7.01	6.6:1 ; 6.6L:1	38 NCC khop
1106A-70TAG3	bs	105x135	103 × 135 mm:1 ; 100×127:1 ; 100*127:1	33 NCC khop
1106A-70TG1	compr	18.2 | 16	17:1:1	15 NCC khop
1106A-70TG1	disp	7.01	6.6:2 ; 5.65:1 ; 12.6:1	34 NCC khop
1106A-70TG1	bs	105x135	100×127(MM):1 ; 100×120:1 ; 100*120:1 ; 103 × 135 mm:1	30 NCC khop
1506A-E88TAG5	compr	16.1	16:1:1	10 NCC khop
1506A-E88TAG5	disp	8.8	7.01:1	28 NCC khop
1506A-E88TAG5	bs	112x149	105*135:1	24 NCC khop
1506A-E88TAG3	compr	16.1	16:1:1	9 NCC khop
1506A-E88TAG3	bs	112x149	116.6*135.9:1	17 NCC khop
1506A-E88TAG2	bs	112x149	116.6*135.9:1	16 NCC khop
1506A-E88TAG4	disp	8.8	7.01:1	10 NCC khop
1506A-E88TAG4	bs	112x149	105*135:1	10 NCC khop
1706A-E93TAG1	compr	16.5	15.8:1:1	4 NCC khop
2206C-E13TAG3	disp	12.5	14:1 ; 13:1 ; 14L:1	28 NCC khop
2206C-E13TAG3	bs	130x157	137×165:1 ; 137*165:1	24 NCC khop
2206C-E13TAG2	disp	12.5	14:1 ; 51.4:1 ; 13:1 ; 14L:1	28 NCC khop
2206C-E13TAG2	bs	130x157	137×165:1 ; 137*165:1	24 NCC khop
2206D-E13TAG3	compr	16.3	15.8:1:1	1 NCC khop
2206D-E13TAG3	bs	130x157	145*183:1	5 NCC khop
2506D-E15TAG2	compr	16	17.0:1:1 ; 17 ：1:1 ; 17:1:1	0 NCC khop
2806A-E18TAG2	compr	14.5 | 14	16:1:1	12 NCC khop
2806C-E18TAG1A	compr	14.5 | 14	16:1:1	13 NCC khop
4008-30TAG3	compr	12.8	13 : 1:7 ; 13.1:1:3 ; 13.0:1:1 ; 13 ：1:1 ; 13:1 nominal:1	0 NCC khop
4008-30TAG3	disp	30.561	30.0:1	22 NCC khop
4008-30TAG2	compr	12.8	13 : 1:1	0 NCC khop
4008-30TAG1	compr	12.8	13 : 1:1	0 NCC khop
4012-46TAG2A	compr	12.8	13 : 1:9 ; 13.6:1:5 ; 13.0:1:2 ; 13.1:1:1 ; 13:1 nominal:1	1 NCC khop
4012-46TAG2A	bs	160x190	160×169:1 ; 160*169:1	33 NCC khop
4012-46TAG3A	compr	12.8	13 : 1:9 ; 13.6:1:4 ; 13.1:1:1 ; 13.0:1:1	2 NCC khop
4012-46TAG3A	bs	160x190	160×169:1 ; 160*169:1	33 NCC khop
4012-46TWG2A	compr	12.8	13:1:9 ; 13.6:1:4 ; 13.0:1:2 ; 13.1:1:1 ; 13:1 nominal:1	1 NCC khop
4012-46TWG2A	disp	45.8	45 L:1	46 NCC khop
4012-46TWG2A	bs	160x190	160×169:1 ; 160*169:1	32 NCC khop
4012-46TWG3A	compr	12.8	13.6:1:3 ; 13 : 1:3 ; 13.0:1:1	0 NCC khop
4016-61TRG3	compr	13	13.6:1:3 ; 13.1:1	11 NCC khop
4016-61TRG3	bs	160x190	160×169:1 ; 160*169:1	31 NCC khop
4016-61TRG2	compr	13	13.6:1:2	5 NCC khop
4016-61TRG1	compr	13	13.6:1:3	3 NCC khop
4016TAG2A	bs	160x190	160×169:1 ; 160*169:1	30 NCC khop
4016TAG1A	compr	13.6	13.1:1:1	11 NCC khop
4016TAG1A	disp	61.1	45.842L:1	34 NCC khop
4016TAG1A	bs	160x190	160×169:1 ; 160*169:1	28 NCC khop
403D-11G	compr	23	22.5:1:1	12 NCC khop
403J-11G	disp	1.5 | 1.1	1.131:1 ; 1.13 L:1	0 NCC khop
403F-11G	disp	1.5 | 1.1	1.131 L:1	0 NCC khop
404A-22G1	compr	23.3	23:1:1	10 NCC khop
```

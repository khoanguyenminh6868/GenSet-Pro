# cong-suat-ghi-sai — công suất tổ máy trang NCC ghi sai (Khoa duyệt 14/12/2026)

**Kết luận:** XONG. 65 ô sửa + 55 ô bỏ trống bằng ngoại lệ TƯỜNG MINH từng dòng (act mới `fixpower`, `CONG_SUAT_GHI_SAI` của `web/catalog.js`); bảng nguồn giữ nguyên văn. PR #1679 (nháp), nhánh `fix/cong-suat-ghi-sai`, đầu nhánh bea136e6 (đã gộp main f5262d4a), CI 6/6 xanh, không xung đột. Không merge.

**Số liệu chính**
- 120 ô (cũ, mới, căn cứ, nguồn, dòng nguyên văn): `nghiem-thu/cong-suat-ghi-sai.tsv`. elitech n1001: 51 dòng × (prime kVA sửa + standby kVA bỏ trống) = 51 + 51; depco n2257 / n2631: 8 sửa; keypower n987: 2 sửa, n847: 4 sửa, n647 / n725: 4 bỏ trống. Tổng 65 sửa / 55 bỏ trống (đếm mỗi dòng nguồn một lần; bản ghi đầu phát cùng dòng depco n2631 cũng đổi).
- spec-diff (CI, main f5262d4a ↔ bea136e6): 80.351 → 80.351 bản ghi, **58 đổi, chỉ `power`**, 7 bảng của 3 NCC (elitech 51, keypower 4, depco 3), 0 mất, 0 thêm, đảo vai 0 → 0, chuẩn hoá 0 đổi.
- verify 0 lỗi; quality --check không xấu đi; tab-to-may-so 0 lệch (49.359 dòng, mọi mục); test suppliers 3.318 đạt / 0 lỗi; web unit 322; api 238; Playwright 106 spec liên quan (tab Tổ máy, to-may-*, smoke, misc, chi tiết, ba-viec) + spec mới.
- Cờ `absurd` dung tích của depco n2257 DPK-DM-275 tự hết (row-flags: 83 → 82 dòng bị chặn; test).
- Top 30 do-gop (gốc main bb7a0276 ↔ nhánh ab221c4c = bb7a0276 + PR, cùng bidhist 11:09Z, `GENBID_STD_ENGINE=0` cả hai, 1.129 lượt, 0 lỗi): **37 lượt đổi, 37 / 37 giải thích được**: mỗi lượt có dòng elitech EPS…SDA-3(B) đã sửa vào / ra (vào 24 lượt-dòng, ra 21), dòng khác vào 27 / ra 30 là bị đẩy (top 30 cố định; 10 là dòng elitech khác cùng cỡ, trần mỗi NCC). Dòng depco / keypower đã sửa không vào / ra top 30 nào. Danh sách: `nghiem-thu/cong-suat-ghi-sai-top30.tsv`.
- Màn hình: tab Tổ máy (chip "công suất đã sửa" ở cột Công suất; chi tiết ghi chú "đã sửa theo ngoại lệ, Khoa duyệt 14/12/2026"), bảng "Các dòng bảng ghi …" (chi tiết Tổ máy, Danh mục) ghi "Công suất đã sửa: liên tục (prime) kVA; bỏ trống: dự phòng (standby) kVA" — không in số nguồn (SHOW_SRC). API bản chuẩn tổ máy giữ `fixed` chỉ với `khoa`.

**Lưu ý cho điều phối**
- Brief ghi "kèm dấu đã sửa như các fixspec khác": trước PR này màn hình KHÔNG có dấu nào cho `fixspec` (chỉ có `fixed` trong dữ liệu). Dấu ở PR là MỚI, chỉ cho công suất; muốn hiện cho `fixspec` là việc riêng.
- Top 30 đo trên bb7a0276; main sau đó thêm #1664 (deman-power), #1678 / #1683 (giao diện tab Động cơ), không đụng 3 NCC này. Gộp main gây xung đột một chỗ (`rowExceptions`, danh sách `DEMAN_BANG_DU`): giữ cả hai, test deman-bang-du + cong-suat-ghi-sai 12 / 12.
- Một lần sửa `spec-standard.mjs` bằng python heredoc (trái PHIEN-CON "chỉ Edit / Write"); nội dung đúng như ý, test phủ, các lần sau đều dùng Edit.

**Câu cần Khoa quyết (kiểm thêm, CHƯA sửa)** — đề xuất: (a) depco n2548 / n2632 / n2013 sửa bằng `fixpower` theo phần đầu trang (cùng kiểu n2257 / n2631); (b) genlitec n523 lấy theo câu mở đầu trang; (c) repower-gas n1001 là lỗi bộ đọc tờ (việc riêng). Chi tiết ở mục "Kiểm thêm" dưới.

---

## Ngoại lệ (web/catalog.js `CONG_SUAT_GHI_SAI`, act `fixpower`)
Mỗi mục: `supplierId`, `n`, `genset`, `line` (dòng nguồn nguyên văn, khớp như fixspec / dropspec), `fixes: [{ level, unit, from, to, why, src }]`, `khoa: "Khoa 14/12/2026 (cong-suat-ghi-sai)"`. Chỉ đổi ô đang đúng `from`; `to: null` bỏ trống ô (mức hết ô thì mất mức). Bản ghi mang `powerFixed[]`. Ca âm có test: đổi số nguồn (elitech "20KVA" → "21KVA", keypower n725 "47/59" → "55/69") thì đọc như cũ.

1. elitech-power n1001, 51 dòng "EPS…SDA-3(B)" (SDEC): cột Prime / Standby chép y bảng Cummins cùng trang ("| EPS8SDA-3 | SDEC | 20KVA | 22KVA |" = EPS20CMA-3). Tên máy = số trong link cùng dòng (53 / 53, test kiểm), prime kVA = số đó; standby bỏ trống; không ghi kW. EPS625SDA-3 / -3B đúng, không có mục.
2. depco-power n2257 DPK-DM-275: bảng "| Prime output | 32kW/40kVA | Standby output | 35kW/44kVA" → phần đầu trang PRP 200 / 250, ESP 220 / 275. n2631 DPK-DB-44: 18 / 23, 20 / 25 → 32 / 40, 35 / 44 (test đọc lại phần đầu của tệp nguồn).
3. keypower n987 KPX-W3750P standby 2800 / 3500 → 3300 / 4125 (tờ n1260 "| Power | kW/kVA | 3000/ 3750 | 3300/ 4125"); n847 KP-B600P prime 528 / 660 → 480 / 600 (tiêu đề "KP-B600P 50Hz 480kW 600kVA"), standby 440 / 550 → 528 / 660 (agg-fuzhou "| B660D5 | 660/528 | 600/480 | 6M33G660/5", comappower COM660B…, theo brief 10 NCC); n647 KPX-H344P (256 / 320 < 275 / 344), n725 KPX-F63P (47 / 59 < 50 / 63): bỏ standby, giữ prime.

## Bản chuẩn, API, màn hình
- `suppliers/spec-standard.mjs`: mục `power` của mức có ô sửa mang `fixed { cells: [{ unit, from, to }], khoa }`; `raw` là ô nguồn của số CŨ (cellWith). Bag giữ `fixed` của nguồn đầu.
- `web/api/specstd.js` `gensetModelOf`: giữ `fixed: { khoa }` (không `cells`).
- `web/to-may.js`: `indexOf` gắn `powerFixed` cho dòng; `listHtml` chip `.tmfixed`; `itemsOf` ghi chú cho mục `power` có `fixed`.
- `web/index.html`: `catPowFixedHtml(u)` ở `gsRowsHtml` và bảng dòng nguồn của chi tiết Danh mục.
- Test: `suppliers/cong-suat-ghi-sai.test.mjs` (8), `web/test/cong-suat-ghi-sai.spec.mjs` (tab Tổ máy elitech EPS8SDA-3: danh sách, chi tiết, bảng dòng nguồn, EPS625SDA-3 không dấu). `web/CLAUDE.md` thêm mục cong-suat-ghi-sai, sửa câu "depco n2257 giữ cờ".

## Kiểm thêm: quét suppliers/cn (chỉ liệt kê, không sửa)
Cách quét: mọi bản ghi `fromSupplier` của 438 NCC (bản nhánh): (A) standby < prime cùng đơn vị; (B) tên tổ máy / tiêu đề trang ghi MỘT số kVA (kW) có đơn vị, lệch > 25 % mọi mức cùng đơn vị (tiêu đề chỉ xét bảng một tổ máy có tên, bỏ tiêu đề ghi dải "10-40 kVA", "from … to", số chấm nghìn). Bản đầu không lọc ra 4.873 dòng (trang nhiều model): nhiễu, bỏ. Thêm quét riêng depco (phần đầu "PRP (kW): …" ↔ bảng "| Prime output |", lệch > 25 %): 6 trang, 2 là n2257 / n2631 đã sửa.

Sai rõ (đề xuất sửa cùng kiểu, chờ Khoa):
| NCC | n | tổ máy | bản ghi hiện | căn cứ |
|---|---|---|---|---|
| depco-power | 2548 | DPK-DW-55 | P 30/38, S 33/41 | phần đầu trang "PRP (kW): 40", "PRP (kVA): 50", "ESP (kW): 44", "ESP (kVA): 55"; tên máy 55 = ESP kVA |
| depco-power | 2632 | DPK-DB-35 | P 18/23, S 20/25 | phần đầu 26/32, 28/35; bảng chép y bảng cũ của DPK-DB-44 |
| depco-power | 2013 | DPK-DYM-44 | công suất trống (bảng "35kW/344kVA" không qua kiểm) | phần đầu 32/40, 35/44; bảng gõ thừa "3" |
| genlitec | 523 | GPD68D6 / S6 (BF4M2012) | P 60/75, S 53/66 (prime > standby) | câu mở đầu trang "prime power 54KW/68KVA and standby power 60KW/75KVA"; bảng ghi "Standby Power: 53KW/66KVA / Prime Power:60KW/75KVA" |
| repower-gas | 1001 | 500GF-T7 | rated 660 kW | tờ "| Rated power | 500/625 kw/kva"; 660 kW là dòng "| Rated power | 660 kw" dưới "1.2 Gas engine" (công suất động cơ): lỗi bộ đọc tờ |

Không phải dòng sai (tiêu đề lệch, dòng khớp tên máy): depco n2037 DPK-DTY-385 (phần đầu ESP kVA "285" gõ sai, bảng 308/385 đúng tên), bobig n321 BYN62S / n561 BYN9S (tiêu đề trang của máy khác, dòng 56/62 và 8/9 khớp tên), keypower n740 KPX-W150P (tiêu đề "20kW 150kVA" gõ sai, dòng 120/150 khớp tên), minsun n103 GF-C38 (tiêu đề 30 kVA, dòng 38 = tên), wintpower n102 WT-M1375 / n151 WT-C330 (tên = standby kVA của dòng), kingway n117 (trang bể biogas, đã biết).

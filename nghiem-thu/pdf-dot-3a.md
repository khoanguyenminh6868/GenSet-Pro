# PDF đợt 3, phần A — 17 NCC: tải, tách chữ, đọc tờ có lớp chữ (13–14/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Tải XONG trên Actions (nhánh tạm `pdf-dot-3/tai`, run 49168369143, 17/17 job xanh, Windows + xpdf, 2 s / yêu cầu, robots.txt, chỉ lưu CHỮ): 2.509 link (mục `pdf` của `khao-sat/ket-qua/<id>.json`) → 1.984 tờ HTTP 200. **baifa-power dừng ở HTTP 403** (`…/download/FADONGJI/4008 TAG.pdf`, không lách, 37 link chưa hỏi); 404: baifa 414, lees 33, teksan 3, genmac 1. 0 lần 401 / 429 / CAPTCHA.
- Tách hàng: 1.462 tờ có lớp chữ hết, 266 tờ ảnh (mọi trang < 80 ký tự; **chỉ 80 tệp khác nhau theo sha256, 427 trang**), 256 tờ trộn (một số trang ảnh; phần lớn là tờ hãng Stamford / Cummins của baifa / kente). Khảo sát ước 929 tờ OCR là cao: lees 1.115 / 1.116 tờ có chữ. Hàng đợi OCR: `nghiem-thu/pdf-dot-3-ocr.tsv` (NCC, loại, URL, sha256, số trang, trang ảnh, model đoán từ tên, `trung_voi` = URL đầu cùng sha256).
- Đã có tờ trong cn/ trước đợt: lees 198 bảng "Datasheet: PDF" (crawl chung), koten 20 (19 bảng crawl chung 0 bản ghi + 1 "Series … List"), lister-petter 17 (hãng động cơ). Bảng Tìm NCC n2001+: genmac 154, saonon 78, tide 38, senci 22, yingtai 10, lister 76 — không có URL nào trùng tờ đọc ở đợt này nên không thay bảng nào.
- PR nháp **#1663** `pdf-dot-3/a1` SHA 7258f172, base main 439cdcc2: **koten 35 tờ** (`kotenKD`), **kente 6** (`kentKT` = mẫu R của wintpower, hàm `wintpowerR` nhận đầu tờ / ô đầu phát / kiểm thêm), **teksan 18** (`teksanTJ`, tờ cho thuê tiếng Thổ). Kiểm: test 3.294 đạt / 0 lỗi, verify 0, spec-diff 0 đổi (NCC khác 0 đổi; theo nội dung koten 0 mất / 35 thêm), quality qua, tab-to-may-so 0 lệch, mọi giá trị có nguyên văn trong chữ tờ (980 giá trị, 0 thiếu).
- PR nháp **#1665** `pdf-dot-3/a2` SHA 89412dd8, **base `pdf-dot-3/a1`** (chồng): **lees 425 tờ** (`leesLS`): 247 khớp web, 139 model mới, 38 cấu hình riêng, 1 hai động cơ. Không nạp: 103 tổ máy có ≥ 2 bản khác chữ (204 link), 40 tổ máy đã có bảng tờ cũ ở URL khác (giữ bảng cũ), 124 tờ không đọc được, 14 tên lệch. `LEES_DROP` 31 ô trái MỌI NCC khác (nén 17, dung tích 10, nòng 4); một nguồn giữ 60 ô. Kiểm: test 3.298 đạt, verify 0, spec-diff 0 đảo vai (theo nội dung lees 0 mất / 423 thêm / 2 đổi), quality qua (nén mâu thuẫn 83 → 81), tab 0 lệch, 4.636 giá trị 0 thiếu.
- Top 30 (do-gop, cùng bidhist 990 gói / 1.129 lượt): a1 ↔ main **24 lượt đổi** (8 chỉ đổi chỗ), 20 dòng vào / 20 ra, **0 chưa giải thích**; a2 ↔ a1 **101 lượt đổi** (29 chỉ đổi chỗ), 120 vào / 124 ra, **0 chưa giải thích** (mục 3). CI xanh cả hai PR sau khi gộp main (a1 5824b640, a2 44d33e9f).
- Chưa đọc (bàn giao / phần sau): catalogue nhiều model genmac (69 tờ chữ, đã có 154 bảng Tìm NCC), saonon (38), tide (selector 50/60 Hz), senci, bobig (3 tờ một model); baifa chỉ có tờ Stamford (hãng đầu phát) → 0 tờ nạp; keliang (vai alternator_maker), lister-petter / yto (engine_maker): không nạp theo luật; rcg / slong / yingtai / sunny: chỉ tờ ảnh (OCR).

**Câu cần Khoa quyết (kèm đề xuất)**
1. lees 103 tổ máy có 2–3 bản tờ khác chữ (CDN tải lại): nạp MỘT bản khi mọi số đọc ra giống hệt (như `SAME_READ` của gfe)? Đề xuất: có, PR riêng sau a2.
2. lees 40 tổ máy đã có bảng tờ cũ "Datasheet: PDF" (crawl chung, chỉ công suất) ở URL khác: thay bảng cũ bằng tờ mới (bảng cũ đọc kém, vd. LSV350S3-E "rated 254") hay giữ? Đề xuất: thay khi model + động cơ + tần số trùng, liệt kê ô cũ mất.
3. baifa 37 link chưa hỏi sau 403: thử lại một lần ở lượt khác (chỉ host baifapower.cn, giãn 5 s)? Đề xuất: không cần — 228 tờ tải được đều là tờ Stamford, không có tờ tổ máy.
4. Tờ ảnh: OCR 80 tệp (427 trang) bằng tesseract trên Actions (phần B)? Đề xuất: có; koten 39 tệp catalogue "… Series Silent Diesel Generator Set" chiếm phần lớn.

## 1. Mỗi NCC
| NCC | tải / link | chữ / ảnh / trộn | nạp | ghi chú |
|---|---|---|---|---|
| lees-power | 1.116 / 1.149 | 1.115 / 1 / 0 | 425 (a2) | hai mẫu trang 1; mẫu Kubota "LSK8S" + bản "-E" (24 tờ không có công suất), ATS, catalogue: không đọc |
| koten-power | 296 / 296 | 47 / 223 / 26 | 35 (a1) | tờ ảnh: catalogue series; KA… là đầu phát của chính koten (không nạp); 2 tờ KDY-100/S (50 + 60 Hz cùng động cơ) không nạp (luật một tờ); KDY-70/S tờ 50 Hz in dòng 60/1800 → không đọc công suất / Hz |
| kente-power | 120 / 120 | 56 / 0 / 64 | 6 (a1) | còn lại: đường cong Cummins, tờ Stamford |
| teksan | 40 / 43 | 21 / 8 / 11 | 18 (a1) | TM mini (xăng xách tay, không ghi động cơ), tờ "hybrid", chứng chỉ: không đọc |
| baifa-power | 228 / 680 | 118 / 1 / 109 | 0 | HTTP 403 → dừng; mọi tờ là Stamford |
| genmac | 80 / 81 | 69 / 1 / 10 | 0 | catalogue theo series (bảng nhiều model, tiếng Ý / Anh): cần bộ đọc catalog |
| saonon | 58 / 58 | 38 / 9 / 11 | 0 | catalogue series tiếng Trung |
| tide-power | 9 / 9 | 2 / 2 / 5 | 0 | selector sheet 50 / 60 Hz (bảng nhiều model) |
| senci / bobig / slong / rcg / yingtai / sunny / yto | 6 / 7 / 3 / 4 / 1 / 1 / 1 | | 0 | catalogue hoặc tờ ảnh; bobig 3 tờ một model (BBDA825, MKW485D, BBG8.5GS) chưa đọc |
| keliang-fuan / lister-petter | 10 / 39 | | 0 | vai hãng đầu phát / động cơ: không nạp |

## 2. Kiểm từng PR
- a1: spec-diff (439cdcc2 ↔ a1): bản ghi 79.858 → 79.923, 0 đổi; "461 mất / 496 thêm" của koten là dịch số thứ tự bảng (recdiff theo n + vai + model + tổ máy: 0 mất, 35 thêm, 0 đổi). Tờ cũ koten thay: 15 bảng crawl chung cùng URL, 0 bản ghi → 0 ô mất.
- a2: spec-diff (a1 ↔ a2): 79.923 → 80.346, "10 đổi / 51 mất / 474 thêm" theo vị trí; recdiff: 0 mất, 423 thêm, 2 đổi (n1166 LSV380S3-6, n1167 LSV440S3-6: bảng cũ cùng URL đọc "rated 287 / 345 kW", nay standby / prime; ô cũ mất voltage "208/120; 220/127; 416/240;" và speed "1800"). Danh sách ô `drop` / một nguồn: `.tsv` (loại `o-drop`, `o-mot-nguon-giu`, `o-giu-lam-tron`).
- **Bổ sung theo soát #1665 (14/12/2026):** n1166 / n1167 mất ĐỦ 11 ô cũ (mỗi bảng): voltage "208/120; 220/127; 416/240;", speed "1800", bore "131x158", fuel / fuel75 / fuel50 (n1166 73 / 55 / 38 L/h, n1167 88 / 66 / 45 L/h), excit, avr, insul, vreg (đầu phát; bản mới không có bản ghi đầu phát vì tờ không ghi model đầu phát); được: standby / prime đúng tờ (cũ "rated 287 / 345 kW" là công suất động cơ), freq 60, oil 36 L; tiêu đề "Datasheet: PDF" → "Datasheet: LSV380S3-6" / "LSV440S3-6".
- **Sửa theo soát #1665 (commit 795dc944, điều phối 14/12/2026):** (1) n1253 LSY39S-6 (Y4105D-JP205), n1264 LSY39S3-6 (Y4100D-JP203): bỏ ô hãng "Manufacturer…PERKINS" (mã Yangdong; không gán hãng thay) — ngoại lệ tường minh `LEES_NO_MAKE`; (2) n1611 LSV375S3-6E: tờ ghi TAD843GE mà số là của TAD1341GE → không nạp (`LEES_SKIP`, bảng + tệp nguồn n1611 xoá; lees còn 424 tờ); (3) `LEES_DROP` nhất quán: GIỮ 5 ô lệch ≤ 1 % (n1477 nòng 136×156, n1551 / n1552 nòng 114×144,6 / 144,7, n1490 / n1537 dung tích 23,8), BỎ nén n1512 LSP450S3-E 16,3 (↔ pauway 15,8) và n1586 LSC110S3-E 17,3 (↔ aosif 18) theo đúng luật; còn 27 ô bỏ. Top 30 trên 19 gói / 24 lượt có dòng dính các mã này (38569aca ↔ 795dc944): 2 lượt đổi — LSY39S-6 / LSY39S3-6 ra (hết hãng Perkins sai), 3 dòng khác vào ở ranh; 0 chưa giải thích (`pdf-dot-3a-top30-sua.tsv`).

## 3. Top 30
Đo trên code + cn của từng commit đo (gốc main 439cdcc2 → a1 7258f172 → a2 89412dd8; sau đó chỉ gộp main, không đổi dữ liệu của 4 NCC), `topcmp2.mjs` xếp nguyên nhân từng dòng, danh sách `pdf-dot-3a-top30-a1.tsv` / `-a2.tsv`.
- a1: đầu phát có bản ghi mới vào 15 (KT164C… của kente), dòng tờ mới vào 2 (koten KDY-60/S thay dòng web cùng động cơ YT4B2Z-D ra 2), dòng NCC của chính đợt ra 5 (kente KT2W17 bị dòng tờ KT-Y cùng NCC đẩy, trần mỗi NCC / động cơ), ranh top 30 vào 3 / ra 13.
- a2: động cơ có bản ghi mới (tờ lees) vào 87 / ra 53, ranh top 30 vào 33 / ra 71. Động cơ hay gặp: YD380D-JP191 12, QSB5.9-G2 11, QSL8.9-G2 10, YD385D 8, TAD1344GE-B / TAD1345GE-B 8; NCC: lees 39 dòng, fdk-energy 26, jet-power 18, rcg 16, longkai 12, bobig 12.

## 4. Cách làm (để lặp lại)
- Script tạm (không commit vào nhánh mã): bản sao của `nghiem-thu/pdf-dot-4-script/` (mkcache, from, ins, check, recdiff có tham số ref, dump) + `ocrq.mjs` (hàng đợi OCR từ `_index.tsv` cột 8–9), `overlap.mjs` (tổ máy có cả tờ mới lẫn bảng cũ), `conf.mjs` (ô nén / dung tích / xi lanh / nòng so MỌI NCC khác), `mktsv.mjs`.
- `tai.mjs` của đợt 3 = bản đợt 4 + cột 8 số trang (theo dấu \f của `-layout`; runner không có `pdfinfo`) + cột 9 số ký tự từng trang.
- Chạy hai lượt như đợt 4 (lượt 1 mọi link → `log.taken`; lượt 2 `--urls` chỉ các tờ đó), lees thêm lượt 3 bỏ 40 tờ trùng bảng cũ.

# Nghiệm thu codex-3lo-1612: Codex + Firecrawl tìm tờ chính hãng 3 lô (16/12/2026)
Kết luận: A, B, C1 xong. Codex chỉ tìm URL, máy này tải. KHÔNG nạp repo (nạp là việc sau, có soát). Chi tiết từng dòng: `codex-3lo-1612.tsv` (925 dòng).
| Lô | Model | maker | licensed | name variant | reseller | none | URL cần tải | Tải được | curl | Firecrawl (lượt / được) | Có mã trong tệp |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A SDEC | 122 | 41 | 4 | 0 | 73 | 4 | 45 | 45 | 45 | 0 / 0 | 45 |
| B tây | 303 | 22 | 31 | 43 | 191 | 16 | 96 | 85 | 63 | 15 lượt / 14 URL được (22 dòng) | 40 đủ, 28 một phần (tên ghép), 17 không |
| C1 công suất | 500 | 115 | 5 | 2 | 378 | 0 | 122 | 102 | 90 | 17 / 12 | 101 |
- Firecrawl: 32 lượt (khoá -2: 391 → 365 credit; khoá chính 0 credit tới 17/12 05:23 UTC). Không lượt nào 402, chưa cần khoá số 3.
- Codex gpt-6.3-astra medium: A 10 phút, B 28 phút, C1 17 phút (4.304 lượt web search). Sau C1 hết hạn mức 5 giờ (mở lại 19:32 giờ VN); tuần đã 54 % sau A + B.
- Lô C còn 4.329 dòng (C2–C10) chưa giao: `genbid-work\codex\tai-1612\cong-suat-tat-ca.txt`.
- Câu chờ Khoa: `cau-hoi/codex-3lo-1612.md` (C1 sdec.vn có được dùng; C2 lịch chạy C2–C10; C3 nguồn "licensed" đáng ngờ).

## Cách dựng danh sách
- A: 122 model SDEC trong agy lô 5 / 6 (mọi model, kể cả 18 đã có nguồn hãng, để đọc lại từ sdec.vn). Không có danh sách "113 model" cũ trên máy; bản chuẩn có 112 SDEC thiếu công suất, 32 trong đó không có trong lô 5 → nằm trong lô C (C1 có 24 dòng SDEC).
- B: model Perkins / Deutz / Baudouin / Lister Petter / Volvo Penta / Scania / John Deere / Isuzu trong agy lô 5, lô 6 và tệp Perkins tách riêng, bỏ model đã có kết quả maker / licensed ở lô 5 / 6 → 303 (Perkins 93, Deutz 97, Lister 28, Isuzu 19, Scania 19, Deere 17, Baudouin 15, Volvo 15).
- C: `spec-standard.mjs --out` trên bản sạch origin/main 7fd9c38e8 (git archive): 7.341 doc động cơ, 4.911 không có power_kwm / power_hp (bỏ giá trị one-source). Bỏ 141 model đã có tờ ở A / B → 4.829, xếp theo số NCC ghi model giảm dần (máy không có dữ liệu HSMT / ứng viên để đếm, nên dùng số NCC thay). C1 = 500 dòng đầu (≥ 3 NCC).

## Tải
- Script `genbid-work\codex\tai-1612\Tai-ToHang.ps1`: chỉ dòng maker / licensed / name variant có URL; curl thường (không -k, UA mặc định) → 403 / 406 / lỗi kết nối / trang thử thách thì Firecrawl v2/scrape (PDF rawBase64, trang rawHtml, không skipTlsVerification); 401 / 404 / 429 / 301 không gọi Firecrawl. Kiểm mã: `kiem-ma.sh` (pdftotext / bỏ thẻ HTML, so mã đã bỏ dấu cách / gạch).
- Tệp: `genbid-work\firecrawl-{sdec,tay,cong-suat}-1612\<model>\` + `tai.tsv`, `kiem-ma.tsv`, `dem.txt`, `credit.log`.
- Hỏng: B 7 PDF varriale.com (301 không Location), 404 ×2, 401 ×1 (không lách), Firecrawl 500 ×1; C1 404 ×14, Firecrawl lỗi ×6.
- Lãng phí: lô B lần chạy đầu có 12 lượt Firecrawl không cần (curl đã tải được nhưng script hiểu sai mã thoát 23 và chữ "captcha" trong trang listerpetter.com); đã sửa script trước khi chạy tiếp.

## Cảnh báo cho phiên nạp
- Codex xếp "licensed" cả nguồn chưa chứng minh: ghaddar.com (6 Deere, Khoa 08/12 đã loại), dieselpartsdirect.com (5 Deutz), cdn.shopify.com (3 Deutz), sdec-engine.com (4 SDEC, chỉ dựa câu tự giới thiệu của SinoMac), baifapower.com, tech-expo.ru. Phải kiểm bằng chứng từng nơi.
- "name variant" và "mot-phan" (B: tên ghép như "WP10D238E201 6M16G200/6") cần đối chiếu tay.
- C1: 100 / 122 dòng nguồn hãng có câu công suất nguyên văn (cột cong_suat_nguyen_van ở `codex\cong-suat-1612\ket-qua.tsv`); số chưa kiểm với tệp tải.
- C1 không có TONG-KET.txt của Codex (đã dừng lượt chờ hạn mức chỉ để viết tóm tắt; số ở bảng trên do em đếm từ ket-qua.tsv).
- Bộ nhớ nguon-datasheet-hang ghi sdec.vn "không dùng" (08/12) trái với quyết định 09/12 của brief: xem C1 ở cau-hoi.

## Thư mục / lệnh
- Codex: `genbid-work\codex\{sdec,tay,cong-suat}-1612\` (task.txt, PROGRESS.txt, ket-qua.tsv, run.log, resume.cmd). Thread: A 01a27ddc-08dd-7820-aff7-f8c1aabd2fdb, B 01a27dc3-14ec-7ab2-9380-b86588ad57d1, C1 01a27df3-2579-7d20-a98d-a1cd47398b4c.
- Chạy C2: chép task.txt của cong-suat-1612 sang thư mục mới, PROGRESS = dòng 501–1000 của cong-suat-tat-ca.txt, start.cmd như cũ; tải: `tai-1612\Tai-ToHang.ps1 -KetQua … -OutDir …`.
- Bản sạch + bản chuẩn: `genbid-work\codex\src-1612\` (có thể xoá).

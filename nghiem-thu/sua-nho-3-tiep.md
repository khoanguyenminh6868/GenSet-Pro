# sua-nho-3-tiep — 15/12/2026 (phiên con, theo soát nghiem-thu/soat-sua-nho-1512-3.md)

Kết luận: xong cả 3 mục, CI xanh cả 3 PR, KHÔNG merge (chờ điều phối).

| PR | SHA cũ → mới | base | CI |
|---|---|---|---|
| #1744 | 76f24ec1 → ddd17b41 | main | xanh: suppliers, spec-diff, web, khong-cat-chu, server (run 49514168800) |
| #1746 | 65ec3b88 → e5b63985 | sua-nho-1512-2/fgw-pha → **main** | xanh 13 job (suppliers run 49514177582, bot, android, ios, firefox…) |
| #1745 | ef16778d → 03199fcd | claude/dien-ap-nhom → **main** | xanh: suppliers (run 49518141204), server; lượt push trước bị huỷ do đổi base (cancelled), không phải lỗi |

Số liệu chính:
- #1744: `spec-diff` (git:76f24ec1 ↔ bản sửa) 81.271 → 81.271 bản ghi, **1 đổi** 0 mất 0 thêm: uleengen n1004 b84 dòng 2
  UY30GFS 184G `excit` "Brush" → "Brush less, self-exciting". `spec-diff-tsv` cùng 1 dòng. `verify` 0 lỗi (438 bản ghi).
- #1746: diff so main = y diff 7bcadb46..65ec3b88 (4 tệp) ngoài đúng 1 dòng import đã giải.
- #1745: diff so main = y diff 1def1fae..ef16778d (2 tệp: config-bot.mjs, dien-ap-nhom.test.mjs).

Lệch brief (mục 3): #1745 KHÔNG chứa fb95d09f (đầu #1736 lúc squash); nó gộp đầu cũ 1def1fae của #1736. fb95d09f = 1def1fae
+ main (cha 1 là 1def1fae), cây 91a3db1c (squash) = cây fb95d09f. Nên dùng merge-base 1def1fae (với fb95d09f, `git merge-tree`
báo diff 2636 tệp vì fb95d09f không là tổ tiên). Kết quả sạch, không xung đột.

Câu chờ Khoa: không có.

## Chi tiết

### 1. #1744 uleengen ô Exciter Type
- Nguồn: `sources/uleengen/1004.md` dòng 71–72 và `1005.md` dòng 81–82 cùng dạng gãy dòng: "| Exciter Type | Brush" + "less, self-exciting".
- Sửa `"| Exciter Type | Brush"` → `"| Exciter Type | Brush less, self-exciting"` ở `suppliers/cn/uleengen.json` (n1004, n1005) và
  `suppliers/datasheets/uleengen.json` (n1004, n1005); đúng 2 chỗ mỗi tệp, ngoài ra không còn ô "Brush" trơn.
- n1005 (UI25GF/S) không có bản ghi đầu phát (tờ không ghi model đầu phát) nên danh mục không đổi ở n1005.
- `suppliers/pdf-dot-2.test.mjs` ghim giá trị cũ "Brush" của UY30GFS → đổi kỳ vọng + chú thích nguồn. Tự chạy: 6 tệp test có
  "uleengen" (cfg-r4, ctl-module, lech-cot-11, no-nho-bo-doc, pdf-dot-2, to-dau-phat-so-pha) 74/74 qua sau sửa.

### 2. #1746 đổi base main
`git merge-tree --write-tree --merge-base=7bcadb46 origin/main(13d78588) 65ec3b88` → xung đột duy nhất ở `suppliers/spec-standard.mjs`:
```
 <<<<<<< origin/main
import { ..., RATED_KEY, ratingsFor } from "./config-bot.mjs";
 =======
import { ..., RATED_KEY, fgwOnePhase } from "./config-bot.mjs";
 >>>>>>> 65ec3b88
```
Giải: `import { sourceRatings, modelFacts, isEngineMakerOf, geoRows, engineDispVoters, rowsMapOf, titleModelKeys, RATED_KEY, ratingsFor, fgwOnePhase } from "./config-bot.mjs";`
(cả hai export có ở config-bot.mjs bản gộp). Commit gộp e5b63985, cha 65ec3b88 + 13d78588. So diff (bỏ dòng index/@@): chỉ khác dòng `-`/`+` import này.
Sau đó main tiến tới f587c6e9 (#1736 squash, #1696): `merge-tree` e5b63985 với main mới vẫn sạch.

### 3. #1745 đổi base main
#1736 squash = 91a3db1c (đầu fb95d09f). Commit gộp 03199fcd: cha ef16778d + origin/main f587c6e9, cây từ
`git merge-tree --write-tree --merge-base=1def1fae origin/main ef16778d` (sạch). Kiểm: `merge-tree --merge-base=1def1fae ef16778d fb95d09f` cũng sạch.

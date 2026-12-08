Tái lập (trong cây origin/main, Node 22):
1. Lấy danh sách: `git show origin/dieu-phoi:dau-vao/datasheet-dong-co/danh-sach.tsv > ds-e.tsv` (và `danh-sach-dau-phat.tsv > ds-a.tsv`).
2. `node scan.mjs <repo> ds-e.tsv ds-a.tsv scan.json` (~1 phút: CAT.build + quét mọi sources/**/*.md).
3. `node classify.mjs <repo> scan.json cls.json`
4. `node finalize.mjs <repo> cls.json <thư mục ra>` → gan-hang.tsv, danh-sach-gan-hang.tsv.

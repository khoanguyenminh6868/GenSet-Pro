# Bật cờ GENBID_STD_CTL + sửa N1–N3 soát #1346 — 08/12/2026

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN:** PR NHÁP **#1351** (nhánh `ctl-bat-co`, đầu `c45b7657`, từ main e16399fd) đổi `GENBID_STD_CTL` thành **MẶC ĐỊNH BẬT, chỉ `"0"` là tắt** (giống `GENBID_STD_ENGINE` ở #1329) và sửa N1–N3. Không merge. CI trên `c45b7657`: server / suppliers / web / bot / api xanh.
- **N1 (đã sửa):** `CTL_MEMO = SE.runMemo(STD_MEMO)`: `gates` riêng, nhưng ngân sách chờ "writing" tính cả phần động cơ đã chờ (`spentOf` cộng `parent`). Động cơ chờ 20 phút thì BĐK không chờ thêm 20 phút. Test `std-engine.test.mjs` (N1 #1346).
- **N2 (đã sửa):** `web/api/_sandbox.js botEnv` chuyển `GENBID_STD_CTL` (kể cả "0"; không đặt thì không truyền); `bot/sandbox/start-bot.sh` chỉ chuyển tiếp, không ép giá trị. Test `wake.test.mjs`. README sandbox cập nhật.
- **N3 (chưa sửa mã, giữ ghi chú):** `restore-web` là lệnh tay chỉ đọc, vẫn chưa truyền `ctlStd` cho `keepFound`; ghi ở `suppliers/CLAUDE.md`. Không ảnh hưởng lượt bot.
- **Test:** suppliers 2.435 / 2.433 qua / 0 lỗi / 2 bỏ qua; web/api 223 / 223; bot 184 / 184; `verify.mjs` 436 bản ghi 0 lỗi. Các test không muốn đụng mạng đặt `GENBID_STD_CTL=0` tường minh (cover-prep).
- **Bằng chứng 1 — check-all cờ bật ↔ tắt** (`nghiem-thu/ctl-hsmt-c/check-all.mjs`, configmatch tải 00:30Z: 21 gói / 24 lượt; bản chuẩn BĐK = bản bot tải, 15 trường, dựng tại chỗ từ `suppliers/cn` của nhánh, 256 doc, 83 có dữ liệu): **79 lá đổi ở 4 gói** (IB2600613475 45, IB2600601812 12, IB2600601829 12, IB2600612866 10): 28 chưa rõ → đạt, 2 cần xác nhận → đạt, 49 chưa rõ → cần xác nhận; **0 lá hạ, 0 "không đạt" mới, 0 đổi thứ hạng**. **Giống từng cột 79 dòng của bước 2** (`ctl-hsmt-c-buoc2.tsv`; bảng mới chỉ thêm cột `yeu_cau`, bỏ cột `bang`): giải thích cũ vẫn đúng (HGM4020T bản sao → đạt; DSE7320 / AMF25 / AMF9 không đời → cần xác nhận đời). Tệp: `ctl-bat-co.tsv`.
- **Bằng chứng 2 — top 30** (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, cùng bidhist tải 00:43Z, cùng `cn`; 875 gói / 995 lượt / 436 NCC): trước = main e16399fd (851 s), sau = nhánh c45b7657 (779 s): **0 lượt lỗi, 0 lượt đổi, hai tệp kết quả GIỐNG TỪNG BYTE** (`so-top30.mjs`). Đúng dự đoán: cờ BĐK chỉ ảnh hưởng `check`, `candidates` không đọc bản chuẩn BĐK.

## Việc cho điều phối (tôi không tự làm)
1. Merge #1351 (Khoa / điều phối duyệt). Không cần đặt biến Vercel để bật (mặc định bật trong mã).
2. Cờ BĐK chỉ MỞ khi cổng dấu mở: (a) Vercel đã deploy `web/` có `full=1` (API trả `raw`; #1346 đã merge, kiểm lại bản deploy), (b) workflow đăng lại dấu cho mã mới (PR sửa `config-bot.mjs` / `std-engine.mjs` nằm trong `READERS` nên tới lúc đó cả động cơ lẫn BĐK đi đường cũ). Kiểm bằng lệnh thử cổng mục 4 của `ctl-hsmt-c-buoc2.md` (BĐK ra "std 256" là mở).
3. Bot sandbox: `start-bot.sh` mới chỉ chạy từ lần khởi động sandbox sau; sandbox đang chạy giữ giá trị cũ (cờ cũ = tắt) tới lúc đó. Sau deploy, khởi động lại sandbox nếu muốn bật ngay.
4. Tắt khẩn cấp: đặt `GENBID_STD_CTL=0` ở CẢ biến người dùng máy Windows (restart bot) và Vercel; biến Vercel chỉ có hiệu lực sau lần deploy kế tiếp, cần commit mới đụng `web/`.
5. Lưu ý: bản chuẩn BĐK ~0,55 MB mỗi lần tải (bộ đệm theo dấu) — bật cờ làm lượt bot tải thêm lượng này khi dấu đổi.

## Câu cần Khoa quyết
Không (Khoa đã duyệt bật 08/12). Một sai sót quy trình của phiên: vài tệp test sửa bằng Python heredoc trái quy tắc "chỉ Edit / Write"; nội dung đã kiểm bằng `git diff` và test.

## Chi tiết
- Mã đổi: `suppliers/std-ctl.mjs` (`stdCtlOn`: `!== "0"`), `suppliers/std-engine.mjs` (`runMemo(parent)`, `spentOf`), `suppliers/config-bot.mjs` (`CTL_MEMO`), `web/api/_sandbox.js`, `bot/sandbox/start-bot.sh`, `bot/sandbox/README.md`, `suppliers/CLAUDE.md`, test: `std-ctl.test.mjs`, `std-engine.test.mjs`, `cover-prep.test.mjs`, `web/api/test/wake.test.mjs`.
- Lệnh tái lập: `fetchcm.mjs` (nghiem-thu/ctl-hsmt-c-buoc2) → `configmatch.json`; bản chuẩn bot tải = `SC.localSource(suppliers/cn)` ghi `[{key, fields}]`; `node nghiem-thu/ctl-hsmt-c/check-all.mjs <repo> configmatch.json ctlstd.json c.tsv c.json`; `do-gop.mjs <code> <cn> <out> --save-bidhist / --bidhist`.
- Lũy đẳng: IB2600601812 không lũy đẳng ở cả main (có sẵn), 23 / 24 còn lại lũy đẳng.

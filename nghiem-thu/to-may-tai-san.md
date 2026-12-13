# Tổ máy: datasheet bộ điều khiển (PR A) + hiện ngay (PR B) — phiên con to-may-tai-san, 13/12/2026

## Tóm tắt (30 dòng đầu cố định)
- PR A #1631 (nháp, `to-may-bdk`, đầu 2d9ead92, CI xanh): BĐK của chi tiết tổ máy từ model `controllersIn` của ô nguồn → doc theo
  `GenbidSpecStd.ctlDocsOf` (đúng khoá có số → MK2/MK3 → đời `GENERATION`). Dòng ra doc: 69 → 1.105 / 1.296 (soát hết, `.tsv`).
  `GENERATION` chuyển NGUYÊN VĂN từ config-bot sang `web/spec-std.js` (một bản; suppliers 3.046 / 3.048 xanh, 0 lỗi).
  Đời NCC không ghi: 953 cặp (DSE6120 → MKIII 26 trường, DSE7320 → MKII 29, HGM6120 → HGM6120N 18, HGM6110 → N 17, AMF25 →
  InteliLite 4 AMF25 21), tiêu đề "Datasheet của <đời>" + "cần hỏi lại NCC". Không nhận ra 191 ô (RUIFEN6120 156, FG100 23,
  Mebay 12) → chữ nguồn + "chưa có datasheet trong hệ thống". Ô hai bộ 60 → "một trong hai, theo nguồn".
- PR B #1633 (nháp, `to-may-hien-ngay`, đầu 6db2e8de, XẾP TRÊN #1631): `api/specstd.js ?sync` + IndexedDB `genbid-specstd`.
  Đo (fake-shim trễ 300 / 1.000 ms mỗi yêu cầu, máy tính và 390 px như nhau):
    mở lần đầu   main 1.227 / 4.022 ms → nhánh 638 / 2.037 ms (dấu + doc + bộ phận song song: 4 vòng chờ → 2)
    sau F5       main 1.247 / 4.012 ms → nhánh 62–79 ms, 0 yêu cầu mạng (kho đủ cho dấu đang đọc)
    mở lại cùng trang: 9–19 ms cả hai (đã nhớ trong trang từ trước)
  Phép kiểm giữ nguyên: kho chỉ dùng khi đủ cho ĐÚNG dấu `meta.at`; NCC vừa sửa / khác mã đọc / đang đăng → câu lý do như cũ.
  Đăng xuất / không còn quyền: `shim.js local.wipe` xoá kho; sync 401 / 403 xoá kho. Tắt: localStorage `genbid:specsync`="0".
- Egress (chọn phương án 1, không đổi Supabase): lần đầu mỗi máy ~74 MB Supabase → Vercel thô (53 MB cắt, ~3,5 MB gzip tới
  trình duyệt); sau đó chỉ doc đổi — 30 ngày tới 13/12: 300 lượt đăng ghi 32.590 doc / 356 MB thô (`to-may-tai-san/luot-dang-30-ngay.tsv`;
  trung vị 0 doc / lượt, p90 181, 2 lượt > 2.000 doc). Trần mỗi máy ≈ 74 + 356 MB / tháng nếu mở tab sau MỌI lượt đăng.

## Câu cần Khoa quyết (kèm đề xuất)
1. Egress PR B: 3 máy dùng nhiều ≈ tới ~1,3 GB / tháng trên 5 GB (chưa đo được Supabase có nén chặng Supabase → Vercel không:
   proxy của phiên trả 401, không đọc được thật). Đề xuất: merge, xem trang Usage của Supabase sau 7 ngày; cao thì làm phương án 2
   (tệp gzip ở Storage, ~15 lần ít hơn) — cần bucket + chính sách, SQL ở cuối báo cáo, Khoa tự áp.
2. "DSE7320 / EMCP4.4" (1 dòng): EMCP 4.4 chưa có trong `CONTROLLERS` → chỉ hiện DSE7320. Đề xuất: để nguyên.
3. RUIFEN6120 / FG100: không là model hãng nào trong hệ thống. Đề xuất: giữ câu "chưa nhận ra…", không đoán là SmartGen.
4. Sau khi #1584 vào main: `ctlNameApply` gọi `GenbidSpecStd.ctlDocsOf` (cùng thứ tự luật). Đề xuất: PR soát sau.
5. Thứ tự merge: #1631 trước, rồi đổi base #1633 về main. Ảnh: `to-may-tai-san/a-truoc|a-sau|b-sau-f5-*.png`.

## Chi tiết PR A
- `web/to-may.js` `ctlOf` thêm `models` / `brands` (cùng `controllersIn` ô lọc dùng). `web/index.html` `gsCtlHtml` /
  `gsCtlModelHtml`: tải song song mọi khoá có thể là doc (`ctlDocCandidates`), chọn bằng `ctlDocsOf`, vẽ `catStdCtlHtml`.
- Bảng `nghiem-thu/to-may-tai-san.tsv`: ncc, model tổ máy, chữ nguồn, model nhận ra, doc hiện, đời NCC không ghi, số trường,
  doc trước (cách cũ), số trường trước — 1.357 cặp dòng × model của 1.296 dòng.
- Test `web/test/to-may-bdk.spec.mjs` (6 ca, máy tính + 390 px).

## Chi tiết PR B — so ba phương án (số đo 13/12/2026 trên `suppliers/cn`)
| phương án | byte lần đầu / máy | mỗi lượt đăng sau | đổi Supabase | ghi chú |
|---|---|---|---|---|
| 1. API theo lô, chỉ doc đổi (CHỌN) | ~74 MB Supabase→Vercel, ~3,5 MB gzip tới máy | chỉ doc đổi (trung vị 0) | không | `?sync` + updated_at |
| 2. Tệp gzip do workflow sinh | ~3,5 MB từ Storage | phải chia mảnh để chỉ tải phần đổi | bucket + policy | chờ Khoa |
| 3. Tính trên máy từ dữ liệu NCC | 0 | 0 | không | standardOf nạp config-bot + tờ hãng mọi NCC (~123 s cả bộ ở đây); một model cần dữ liệu NCC khác, không chứng minh y hệt → loại |
- Doc thô theo phần: tổ máy 55,2 MB (252 doc, lớn nhất 1,5 MB đã cắt), động cơ 10,6, đầu phát 7,4, BĐK 1,0. Cắt: 43,0 / 5,5 / 4,2 / 0,35 MB.
- Vercel ~4,5 MB / phản hồi: `?sync` ≤ 20 doc tổ máy / 1.000 doc bộ phận và ~3 MB mỗi lượt.
- Bẫy ghi vào web/CLAUDE.md: mọi lần ghi spec_std phải đặt `updated_at` (không thì trang không tải lại doc đó).

## SQL phương án 2 (CHỈ khi Khoa chọn; chưa áp)
    insert into storage.buckets (id, name, public) values ('specstd', 'specstd', false) on conflict do nothing;
    create policy specstd_read on storage.objects for select to authenticated using (bucket_id = 'specstd' and public.is_member());

## Sửa sau soát (13/12/2026)
### #1631 (soát `nghiem-thu/soat-1631.md`) — đầu 93581d02, CI xanh
- Lỗi 1: "DSE7320 / EMCP4.4" → "một trong hai … (Deep Sea DSE7320 hoặc "EMCP4.4" (chưa nhận ra model))" + dòng "EMCP4.4: chưa có datasheet".
- Lỗi 2: đuôi viết cách / trong ngoặc (`ctlOf` → `suffix`): chỉ doc đúng model + đuôi; "DSE7320 (MK2)" → DSE7320 MKII, "HGM 6120 U" →
  HGM6120U, "Deepsea 6120 MKII" / "HGM 6110 NR" → không doc, không lấy đời khác, không "không ghi đời". `controllersIn` không đổi.
- Lỗi 3–4: "biến thể" (N, tên đầy đủ) / "đời" (MKII, MKIII); "Hệ thống còn DSE6120 MKII nhưng chưa có số"; "hệ thống đọc là …".
- Trên main mới (1.346 dòng có BĐK): cách mới ↔ cũ khác đúng 1 dòng (EMCP4.4). `.tsv` cập nhật.
### #1633 (soát `nghiem-thu/soat-1633.md`)
- Lỗi 1: `?sync=part` con trỏ keyset (updated_at, id), id trích ngoặc kép. Test API mô phỏng DB (doc rời nhóm cuối / đầu / giữa,
  3 cỡ lượt) + test trang dữ liệu dạng DB: doc đổi ở nhóm cuối có hash mới trong kho.
- Lỗi 2: mở từ kho đọc lại phần đầu của dấu ở nền (nhớ 60 s): dấu đổi / đang đăng → "Bản chuẩn đang được đăng lại…", không số.
- Lỗi 3: doc tổ máy bỏ khỏi đồng bộ nền; nhớ theo từng model đã mở dưới đúng dấu. Lần đầu mỗi máy: ~18 MB Supabase → Vercel
  (11 MB cắt, trước 73 MB); sau đó chỉ doc bộ phận đổi. Ba số (fake-shim trễ 300 ms / yêu cầu): mở lần đầu 676 ms · tổ máy chưa
  từng xem (kho bộ phận đủ) 629 ms · sau F5 tổ máy đã xem 28 ms (390 px 23 ms), 0 yêu cầu.
- Lỗi 4: đồng bộ bắt đầu lúc rảnh, ghi kho từng 60 doc mỗi lần rảnh; 10.458 doc bộ phận thật, CPU ÷4: 1 tác vụ dài 50 ms
  (soát đo trước khi sửa: 39 tác vụ, dài nhất 152 ms), ÷1: 0.
- Lỗi 6: API giữ 401 / 403; tab khác xoá kho thì trang không mở lại kho. Supabase trả `[]` (không lỗi) cho người hết quyền giữa phiên:
  kho chỉ xoá ở lần tải trang kế (như kho `docs`).
- Lỗi 5 (chờ Khoa, KHÔNG tự áp): trigger để `updated_at` luôn đổi khi sửa tay spec_std:
      create or replace function public.spec_std_touch() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
      drop trigger if exists spec_std_touch on public.spec_std;
      create trigger spec_std_touch before update on public.spec_std for each row execute function public.spec_std_touch();
  (Xoá cứng hàng vẫn không tới kho: spec-standard.mjs ghi "gone", đừng xoá cứng.)

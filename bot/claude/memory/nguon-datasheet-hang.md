---
name: nguon-datasheet-hang
description: "Nguồn datasheet hãng (động cơ, đầu phát, BĐK): thứ tự nguồn, trang hãng / đại lý được dùng, Firecrawl, Perkins, Deep Sea, hồ sơ hãng, giá trị một nguồn (gộp 16/12/2026)"
metadata:
  node_type: memory
  type: project
  originSessionId: 06095eca-d5c4-4f42-83aa-ebb5625cbc0d
  modified: 2026-12-17T01:03:00.444Z
---

Gộp 16/12/2026 từ [[chuan-hoa-datasheet]] (mục Nguồn), [[config-suggest]] (mục Nguồn datasheet hãng) và [[supplier-db]]. Cách cào, Firecrawl, khoá dự phòng, robots: `suppliers/CLAUDE.md` đầu tệp. Manual BĐK ComAp / DSE: [[chuan-hoa-bdk]].

## Thứ tự nguồn, nguồn nào được dùng
- Thứ tự nguồn: trang hãng → bản hãng do đại lý / trang khác đăng lại (tài liệu mang tên hãng + model, ghi URL trang đăng lại; đại lý rõ danh tính như Depco, woodstockpower là tờ hãng) → 1 nguồn internet (Khoa 24/11 hạ từ 2 nguồn xuống 1, cho cả động cơ, đầu phát, BĐK). Chỉ dùng internet khi tờ hãng không ghi; lưu URL + câu trích, đánh dấu riêng.
- Nguồn không dùng (Khoa 08/12): weichai.com.vn là ĐẠI LÝ (không phải trang hãng); Ghaddar, yuchaiengine.com không dùng (sdec.vn: Khoa 16/12 cho DÙNG làm nguồn SDEC, thay câu 08/12). Đại lý Perkins: chỉ dbg.co.th (đã dùng); varriale.com chỉ khi Khoa xác nhận đại lý chính thức; tech-expo.ru / megastar / leedspower không. Không dùng: cửa hàng phụ tùng (dieselpartsdirect, cdn.shopify), baifapower, vpcenter.bg (Volvo), sdec-engine.com (SinoMac) — Codex hay xếp nhầm là "licensed", coi là reseller (Khoa 16/12). Scania tờ "một mã nhiều mức" (DC16 44A / 45A, DC09 072A) bỏ như DC13 072A. Trang bên thứ ba chưa chứng minh là hãng / đại lý chính thức → RÚT tờ, không giữ "tạm" (Khoa 09/12: tờ Perkins 4008TAG của allight.com).
- Khoa 17/12: ĐƯỢC dùng làm trang hãng: yc-europe.com (YC-Europe GmbH, bán hàng châu Âu của Yuchai), us.baudouin.com (tên miền con baudouin.com), kofopower.com (Kofo). KHÔNG dùng cnpc.com.cn (tập đoàn mẹ CNPC, tờ cả họ). VMAN chưa tạo hồ sơ (hỏi lại khi lô khác cần). fptindustrial cert2.ivecogroup.com chưa duyệt. Hai tờ chính hãng ghi khác số cùng mức (8M33G1100/5 prime 880 ↔ 890): giữ cả hai, mỗi số ghi nguồn.
- Khoa 16/12: jichai.com và cnpcjichai.com là MỘT (CNPC Jichai, hồ sơ `jichai`), là nhà ráp tổ máy lớn; tờ ở cả hai tên miền là nguồn chính hãng của jichai.
- Khoa 15/12/2026: nối tên đầu phát với tờ định mức (#1723) chỉ dùng tờ lấy từ trang hãng (tờ hãng NCC đăng lại như depco, gfe-power: chưa nối). Bản tin hãng chung nhiều mã (in tên từng mã, khối chung, vd Volvo TAD1341–1345GE-B) = tờ đúng mã cho luật "tờ hãng thắng" (#1696).
- Giá trị một nguồn (Khoa 24/11): tệp `suppliers/one-source.json`; Gợi ý cấu hình CHỈ HIỂN THỊ có nhãn, không cộng điểm, không loại; kiểm đáp ứng luôn "cần xác nhận"; tờ hãng ghi cùng trường thì CI chặn tới khi xoá bản ghi một nguồn; hai nguồn đơn mâu thuẫn thì không hiện.

## Hồ sơ hãng, Perkins
- Hồ sơ HÃNG (`engine_maker` / `controller_maker` / `alternator_maker`) chưa có trong cn/ (Cummins, Perkins…): ĐƯỢC tạo để nạp tờ hãng (Khoa 08/12, thay luật "không tự tạo"). Vẫn chỉ nguồn của hãng / đơn vị cấp phép.
- Tờ chính hãng (agy, perkins.com) là DÒNG RIÊNG trong hồ sơ hãng, KHÔNG sửa dòng NCC; số NCC ghi trên trang của họ giữ nguyên (Khoa 14/12/2026).
- Perkins (Khoa duyệt 14/12): nạp cả 87 tờ perkins.com; tờ cũ (bản đại lý, 1036) trái số thì theo tờ perkins.com (4012-46TAG2A nén 12,8, không 13,6).

## Trang hãng theo bộ phận
- Wintpower: wintpower.com/uploads/<model>.pdf. Stamford: stamford-avk.com/alternators/stamford/<frame> (HCI4xx đời mới ≠ HCI444), Ratings Book Ed4. Leroy-Somer: leroy-somer.com/documentation_pdf/6608–6613_en.pdf (TAL); LSA ở moen.nidec.com. Baudouin: baudouin.com.
- Deep Sea: <trang model>/downloads/datasheet (manual 403 → Khoa tải tay vào `C:\Projects\GenSet Pro\Datasheets\`). SmartGen: smartgen.cn/yun/data/download/<tên>_en.pdf. ComAp: /productfile/<id>. Nguồn chính hãng: sdeciepower.com (SDEC), cn.yuchaiie.com (Yuchai).
- Cummins: mart.cummins.com; cummins.com và perkins.com trả 403 khi tải thẳng. Không có datasheet theo model: Jet-Power, Bobig, Acepow, Nianfeng. Kho "đã tìm không ra": `genbid-work\web-memo\negative.json` (90 ngày).
- Đầu phát thiếu datasheet: tìm Stamford, Leroy-Somer, hãng Trung Quốc trước; tìm tờ phải chạy trên máy (cloud proxy 403).

## Firecrawl
- Khoa 15/12/2026 ("cứ dùng firecrawl đi, không sao"): trang hãng CÔNG KHAI bị 403 / chặn khi tải thẳng thì đọc qua Firecrawl được (vẫn không đăng nhập, không CAPTCHA, không biểu mẫu; việc nhiều lượt thì báo số lượt trước).
- Khoa 16/12/2026: bỏ kiểm chứng chỉ TLS RIÊNG cho googol-power.com (Firecrawl skipTlsVerification); nơi khác không.

## Deep Sea, cào lại
- Deep Sea: Operator Manual tải bằng tài khoản Khoa, giữ ngoài git ở `genbid-work\dse-datasheets\`, KHÔNG xoá; phần trích vào repo: [[chuan-hoa-bdk]]; lấy manual cho MỌI mã DSE còn thiếu (Khoa 13/12/2026); ~95 sản phẩm ngừng bán không đưa vào hồ sơ trừ model từng có trong HSMT / hàng trúng (24/11). Gặp trang đăng nhập thì dừng nhờ Khoa bấm Log In; em không tự đăng nhập kể cả mật khẩu trình duyệt điền sẵn (đã nói Khoa).
- Việc sau khi chốt trường (24/11): cào lại BĐK các hãng ngoài Deep Sea cho đủ bộ trường; cào lại đầu phát chưa đủ điện theo từng điện áp; `sources/<id>/<n>.md` giữ nguyên chữ nên tờ đã lưu thì đọc lại từ sources.

# Xuất xứ thương hiệu cho tên hãng mới của MODEL_MAKES — PR NHÁP #1377 (phiên con cloud, 08/12/2026)

**Kết luận:** 22 / 23 tên hãng thật có nguồn trang chính thức của hãng → bảng `MAKE_ORIGIN` (`web/catalog.js`), đưa vào
`FOREIGN_ENGINE` + `ENGINE_COUNTRY` (động cơ nước ngoài) / `ALT_COUNTRY` (đầu phát) như các hãng có sẵn. Kaipu không có nguồn → trống.
Ba nhãn riêng (康姆勒, RAYWIN, Kingway) giữ trống (Khoa 08/12). PR #1377 (nhánh `xuat-xu-hang-moi`, đầu ecdb6bb3 sau rebase), base `model-makes`
(#1369, đầu 5b74e5aa): merge #1369 trước rồi đổi base về main. Không merge.

**Số đo (so với #1369 5b74e5aa, cùng bidhist 08/12 14:56Z; đo lại sau rebase):**
- verify 439 bản ghi 0 lỗi; test suppliers 2.492 (0 lỗi, 2 bỏ qua); quality --check không xấu đi.
- check-all (21 configmatch, mọi check mọi cấu hình, có bản chuẩn BĐK): giống từng byte #1369.
- Top 30 (995 lượt): 17 lượt đổi, 22 vào / 11 ra, hạng 1 không đổi. Giải thích đủ (từng dòng ở `xuat-xu-hang-moi.tsv`):
  - 13 lượt (10 gói đòi xuất xứ tổ máy G7 / G7+EU / G20): JCB (GB), VM Motori (IT), Hatz (DE, aurora-generators 3H50TIC)
    nay thuộc nhóm nước → vào tập ứng viên. Bị đẩy (cùng điểm, cuối danh sách): airman 6068HFG06, lister-petter LP443G5, geko N45TE2F.
  - 2 lượt (IB2400362458#0, IB2400495407#0) HSMT đòi đầu phát SX G7 / EU: Agestar / Easternlion / Keliang nay là hãng TQ → −300
    như Engga / Faraday; agestar 4BG1Z ra hạng 28, longkai 4BG1Z vào.
  - 2 lượt (IB2300371456#0, IB2300254479#0): Xinchai / Yunnei / 长松 nay là hãng TQ, tính vào 12 chỗ hãng TQ (`CN_ROWS`):
    Yangdong (tecgen, eastern-lion, victory) nhường cho Yanmar / CAT C1.5; changsong 3012TAG3A (khoá theo NCC) vào thay mecca 5008ACE30TAG1.

**Khoa 08/12/2026 đã chốt:** GIỮ 6 mục dưới đây.
- Q1 (đã chốt — giữ): 6 mục trang chính hãng chỉ ghi địa chỉ tới bang / tỉnh / thành phố, không ghi tên nước: Briggs & Stratton ("headquartered in
  Milwaukee, Wisconsin"), Xinchai (浙江省新昌县), Wuxi Huayuan Kama (无锡), 河柴 (河南省洛阳市), 长松 (山东省潍坊市), Werna (无锡市).
  **Đề xuất: giữ** (là địa chỉ trụ sở do chính hãng ghi, không suy từ tên). Không đồng ý thì bỏ 6 mục, các tên đó về trống.
- Kaipu: kpengine.com (trang chính thức, tìm qua Facebook / LinkedIn của hãng) trả 403 "Your site service has expired". Giữ trống.

---

## Chi tiết nguồn (22 mục; câu nguyên văn đầy đủ trong `MAKE_ORIGIN`)
| Phần | Tên | Nước | Nguồn |
|---|---|---|---|
| ĐC | Briggs & Stratton | US | https://www.briggsandstratton.com/en-us/about-briggs-and-stratton (đọc 08/12) |
| ĐC | Chongqing Camel Power Machinery Co., Ltd | CN | sources/cameo-power/1.md (cameopower.com/about-us) |
| ĐC | Hatz | DE | https://hatz.com/en-global/imprint |
| ĐC | Huafeng | CN | sources/power-hf/2.md (powerhf.com/about) |
| ĐC | JCB | GB | https://www.jcb.com/en-GB/explore/corporate/legal-notice/ |
| ĐC | Jenbacher | AT | https://www.jenbacher.com/en/imprint/ |
| ĐC | VM Motori | IT | sources/vm-motori/2001.md (vmmotori.it product range PDF) |
| ĐC | Wartsila | FI | https://www.wartsila.com/contact |
| ĐC | Wuxi Huayuan Kama Engine Co., Ltd. | CN | sources/hykama-wuxi/2.md (hykama.com/about) |
| ĐC | Xinchai | CN | https://www.xinchaipower.com/aboutus.html |
| ĐC | Yunnei | CN | sources/yunnei-power/2.md |
| ĐC | 无锡动力 | CN | sources/wudong-wuxi/1.md (wdpower.com) |
| ĐC | 河南柴油机重工有限责任公司 | CN | sources/hnd-henan/1.md |
| ĐC | 潍坊市长松柴油机有限责任公司 | CN | sources/changsong-weifang/1.md |
| ĐP | Agestar | CN | sources/agestar/1.md |
| ĐP | Easternlion | CN | sources/eastern-lion-fuan/1.md |
| ĐP | Keliang | CN | sources/keliang-fuan/1.md (motors-world.com) |
| ĐP | Kwise | CN | https://kwisegenerator.com/about/ |
| ĐP | Nenjo | CN | sources/nenjo-generator/2.md |
| ĐP | Nianfeng | CN | https://www.zgnfmotor.com/ |
| ĐP | Shangyan | CN | sources/shangyan-jiangsu/1.md (sypower.com) |
| ĐP | Werna | CN | http://www.werna.cn/ (không dùng brushlessacgenerator.com: nền B2B) |

- Mục nguồn là tệp đã lưu: test kiểm từng câu có trong tệp. Mục URL: đọc qua Firecrawl 08/12/2026 (Wartsila là bản đệm 07/12), không lưu vào repo.
- Không thêm tên vào `ENGINE_BRANDS` / `ALT_BRANDS`: không đổi cách nhận hãng trong chữ nguồn / HSMT; chỉ mục MODEL_MAKES được xuất xứ.
- NCC ghi tên hãng không phải chủ hãng (đừng nhầm khi soát): fukangsi (Kaipu), fdk-energy (Nianfeng), welland-power (Kwise), rise / depco /
  yongcai (Xinchai). `country` của welland-power (GB) và aurora-generators (CA) là nước của NCC, không phải của hãng.
- Script đo (ở phiên, không commit): check-full.mjs / diff-full.mjs (mọi check), so-top.mjs (top 30 + điểm), why.mjs (lý do dòng), orig.mjs.

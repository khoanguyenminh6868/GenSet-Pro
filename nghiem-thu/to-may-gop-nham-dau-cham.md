# Tổ máy bị gộp nhầm vì khoá model bỏ dấu chấm (điều phối quét 12/12/2026, chỉ đọc, danh mục 33.651 model)

`keyOf` bỏ dấu chấm nên "GKW-1.5GF" và "GKW-15GF" thành MỘT tổ máy mang số của cả hai. Cặp chỉ khác dấu * ở cuối là cố ý gộp, không phải lỗi. Phần hai: model mà cùng một mức có hai số lệch từ 1,6 lần (gồm cả lỗi gõ của trang nguồn, như longkai LG22C ghi 0.25 thay 30.25).

```
khoá tổ máy gộp tên khác dấu chấm: 74
  bobig-power|BC15125S BC1512.5S | BC151.25S
  legapower|LG1375C LG1375C | LG137.5C
  bobig-power|BC6875S BC68.75S | BC687.5S
  yingtai-jiangsu|45GF 45GF | 4.5GF
  legapower|LG385P LG38.5P | LG385P
  tecnogen|PK36TSX PK36TSX | PK36TSX*
  bobig-power|BC12375S BC123.75S | BC1237.5S
  kaichen-jiangsu|KCP900GF KCP-900GF* | KCP-900GF
  legapower|LG275C LG275C | LG27.5C
  legapower|LG575P LG57.5P | LG575P
  tecnogen|PK51TSX PK51TSX | PK51TSX*
  kaichen-jiangsu|KCP1400GF KCP-1400GF | KCP-1400GF*
  bobig-power|BC495S BC49.5S | BC495S
  minsun-motor|GFC375 GF-C37.5 | GF-C375
  kaichen-jiangsu|KCP90GF KCP-90GF | KCP-90GF*
  tecnogen|PK90TSX PK90TSX | PK90TSX*
  legapower|LG825P LG825P | LG82.5P
  agg-fuzhou|P165D5 P165D5 | P16.5D5
  mecca-power|MC165P MC165P | MC16.5P
  voltgent|VP1655 VP165-5 | VP16.5-5
  tecnogen|PK72TSX PK72TSX | PK72TSX*
  legapower|LG138P LG138P | LG13.8P
  minsun-motor|GFP125 GF-P125 | GF-P12.5
  kaichen-jiangsu|KCP1200GF KCP-1200GF | KCP-1200GF*
  kaichen-jiangsu|KCP25GF KCP-25GF* | KCP-25GF
  excel-power-ningde|EPCU275 EP-CU275 | EP-CU27.5
  kanpor-fuan|KPC275 KPC275 | KPC27.5
  kaichen-jiangsu|KCP15GF KCP-15GF* | KCP-15GF
  excel-power-ningde|EPPE1125 EP-PE11.25 | EP-PE1125 | EP-PE112.5
  kaichen-jiangsu|KCP10GF KCP-10GF* | KCP-10GF
  bobig-power|BC4125S BC412.5S | BC41.25S
  legapower|LG275P LG27.5P | LG275P
  excel-power-ningde|EPSC625 EP-SC625 | EP-SC62.5
  excel-power-ningde|EPWC225 EP-WC225 | EP-WC22.5
  weiman-fujian|WTWP275 WT-WP275 | WT-WP27.5
  excel-power-ningde|EPWC375 EP-WC375 | EP-WC37.5
  minsun-motor|GFY125 GF-Y125 | GF-Y12.5
  minsun-motor|GFW625 GF-W62.5 | GF-W625
  minsun-motor|GFY625 GF-Y625 | GF-Y62.5
  excel-power-ningde|EPWC1125 EP-WC1125 | EP-WC112.5
  elitech-power|EPS375WCA3 EPS37.5WCA-3 | EPS375WCA-3
  elitech-power|EPS125WCA3 EPS12.5WCA-3 | EPS125WCA-3
  minsun-motor|GFW375 GF-W37.5 | GF-W375
  minsun-motor|GFS375 GF-S375 | GF-S37.5
  excel-power-ningde|EPDE225 EP-DE225 | EP-DE22.5
  minsun-motor|GFY375 GF-Y37.5 | GF-Y375
  excel-power-ningde|EPDE375 EP-DE375 | EP-DE37.5
  minsun-motor|GFS625 GF-S625 | GF-S62.5
  excel-power-ningde|EPDE275 EP-DE275 | EP-DE27.5
  agestar|GF165(S) GF16.5(S) | GF165(S)
  agestar|GF165 GF16.5 | GF165
  voltgent|VSC2755 VSC275-5 | VSC27.5-5
  voltgent|VSC1655 VSC165-5 | VSC16.5-5
  agg-fuzhou|B165D5 B165D5 | B16.5D5
  excel-power-ningde|EPYC725 EP-YC725 | EP-YC72.5
  elitech-power|EPS125BDA3 EPS12.5BDA-3 | EPS125BDA-3
  minsun-motor|GFF125 GF-F125 | GF-F12.5
  excel-power-ningde|EPDE475 EP-DE47.5 | EP-DE475
  sanq-power|SQIC275 SQIC275 | SQIC27.5
  excel-power-ningde|EPPE675 EP-PE67.5 | EP-PE675
  sanq-power|SQY1375 SQY13.75 | SQY1375
  excel-power-ningde|EPXC375 EP-XC37.5 | EP-XC375
  excel-power-ningde|EPKF275 EP-KF27.5 | EP-KF275
  elitech-power|EPS125KFA3 EPS125KFA-3 | EPS12.5KFA-3
  yanfa-yancheng|YC88GF YC-88GF | YC-8.8GF
  sanq-power|SQY165 SQY165 | SQY16.5
  elitech-power|EPS375KFA3 EPS37.5KFA-3 | EPS375KFA-3
  excel-power-ningde|EPKF375 EP-KF37.5 | EP-KF375
  kangwo-guangdong|GKW15GF GKW-15GF | GKW-1.5GF
  agg-fuzhou|AS165D5 AS16.5D5 | AS165D5
  weiman-fujian|WTWT275 WT-WT27.5 | WT-WT275
  tecnogen|JD200TSX JD200TSX* | JD200TSX
  tecnogen|JD110TSX JD110TSX | JD110TSX*
  tecnogen|JD170TSX JD170TSX | JD170TSX*
model mà cùng mức có hai số lệch ≥ 1,6 lần: 72
  excel-power-ningde 15 EP-CU275 standby 242/24 kw ; EP-DE225 standby 200/20/198 kw ; EP-DE275 standby 242/24/242 kw ; EP-DE375 standby 330/33 kw ; EP-DE47.5 standby 42/418 kw
  minsun-motor 10 GF-C37.5 rated 30/300 kw ; GF-F125 rated 100/10 kw ; GF-P125 rated 100/10 kw ; GF-S375 rated 300/30 kw ; GF-S625 rated 500/50 kw
  legapower 7 LG1375C standby 1375/137.5/1375 kva ; LG138P standby 138/13.8 kva ; LG275C standby 275/27.5/275 kva ; LG27.5P standby 27.5/275 kva ; LG38.5P standby 38.5/385 kva
  bobig-power 5 BC123.75S standby 99/990 kw ; BC1512.5S standby 1210/121 kw ; BC412.5S standby 330/33 kw ; BC49.5S standby 40/396 kw ; BC68.75S standby 55/550 kw
  elitech-power 5 EPS12.5BDA-3 standby 15/140 kva ; EPS125KFA-3 standby 138/14 kva ; EPS12.5WCA-3 standby 14/138 kva ; EPS37.5KFA-3 standby 41/413 kva ; EPS37.5WCA-3 standby 40/413 kva
  agestar 4 GF16.5 standby 13.2/132 kw ; GF16.5(S) standby 13.2/132 kw ; GW413 standby 330/330/33 kw ; GW413(S) standby 330/330/33 kw
  agg-fuzhou 3 AS16.5D5 standby 13/132 kw ; B165D5 standby 132/13 kw ; P165D5 standby 132/13 kw
  comappower 3 COM250PE standby 800/200 kw ; COM400PE standby 1100/320 kw ; COM550PE standby 1500/440 kw
  voltgent 3 VP165-5 standby 132/13 kw ; VSC165-5 standby 132/13.2 kw ; VSC275-5 standby 220/22 kw
  yingtai-jiangsu 3 1200GF standby 13500/1340/1320/1300 kw ; 40GF standby 55/72/44/45 kw ; 45GF standby 50/4.9 kw
  longkai-power 2 LG22C rated 0.25/30.25 kva ; LG50I standby 55/88 kw
  weiman-fujian 2 WT-WP275 standby 220/22 kw ; WT-WT27.5 standby 22/220 kw
  aj-power 1 AJ50 standby 38/50/62.5/46 kva
  baifa-power 1 BF-V660-60T4F prime 635/63 kva
  kangwo-guangdong 1 GKW-15GF rated 15/1.5 kw
  kanpor-fuan 1 KPC275 rated 200/20 kw
  kingway-power 1 YC6C935N-D30 prime 2000/500 kw
  mecca-power 1 MC165P standby 132/13 kw
  penlucky 1 PLY200 standby 200/2000 kva
  previa-ningde 1 PR50I standby 55/88 kw
  sanq-power 1 SQIC275 standby 220/22 kw
  xingguang-jiangsu 1 XG- 100GF rated 160/100/100 kw
```

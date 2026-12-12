#!/bin/bash
# Chuẩn bị soát một lượt: kéo nhánh, in tóm tắt chốt kiểm, tải ảnh cắt, ghép trang ảnh vào $S/r<lượt>.
#   bash prep.sh <số lượt>
set -e
S=/tmp/claude-0/s/116710634118/scratchpad; N=$1
cd /home/user/wt-kprun && git pull -q --ff-only origin ocr/keypower-run
D=ocr-data/keypower
ls $D | grep -E '^_(cho-soat|dung)' || true
G=$(ls -t $D/_gate-*.json | head -1); RUN=$(basename $G .json | sed 's/^_gate-//')
echo "gate=$G run=$RUN"
[ -f $D/_dung.json ] && { echo "=== _dung.json"; jq -c '.stop' $D/_dung.json; }
jq -c '{sheets,accepted,rejected:[.rejected[]|{id,why}],noPdf:(.noPdf|map(.id)),failed:(.failed|map(.id)),eye,noLabel,newMakes,newShapes,stop,warn}' $G
cp $G $S/g$N.json
rm -rf $S/c$N && mkdir -p $S/c$N && cd $S/c$N && git init -q && git fetch -q --depth=1 https://github.com/khoanguyenminh6868/genset-pro "tmp/keypower-crops-$RUN" && git checkout -q FETCH_HEAD
cd /home/user/wt-kprun && rm -rf $S/r$N && python3 -I $S/sheetrev.py $S/c$N $D $S/g$N.json $S/r$N 18

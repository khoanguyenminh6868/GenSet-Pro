#!/bin/bash
# lees.sh <worktree>: lượt 1 mọi link → u1 (tờ nhận) → lượt 2 → bỏ tờ mới của tổ máy + động cơ đã có bảng tờ cũ n1001+ (luật một tờ) → u2 → lượt 3
set -e
WT=$1; S=/tmp/claude-0/s/105496143948/scratchpad; SC=$S/s3; T=/home/user/wt-tai/pdf-dot-3/text/lees-power
bash $SC/run2.sh $WT lees-power $T $S/lees-u0.txt | tail -3 | cut -c1-300
node -e 'const l=JSON.parse(require("fs").readFileSync(process.argv[1]));const u=new Set();for(const v of Object.values(l.taken))for(const x of v)u.add(x.split("\t")[1]);require("fs").writeFileSync(process.argv[2],[...u].join("\n")+"\n");console.log("u1",u.size)' $S/lees-power-log.json $S/lees-u1.txt
cp $S/lees-power-log.json $S/lees-log1.json
bash $SC/run2.sh $WT lees-power $T $S/lees-u1.txt | tail -2
cd $WT
node $SC/overlap.mjs . lees-power '^Datasheet: LS' -v | awk -F'\t' '$3 ~ /cũ .*n1[0-9][0-9][0-9] |cũ .*n2[0-9][0-9][0-9][0-9] /' > $S/lees-dup.tsv
node -e '
const fs=require("fs");const j=JSON.parse(fs.readFileSync("suppliers/cn/lees-power.json"));const url=new Map(j.sources.map(s=>[s.n,s.url]));
const ns=fs.readFileSync(process.argv[1],"utf8").split("\n").filter(Boolean).map(l=>l.split("\t")[1].match(/n(\d+)/)[1]);
const drop=new Set(ns.map(n=>url.get(+n)));const u1=fs.readFileSync(process.argv[2],"utf8").split("\n").filter(Boolean);
const u2=u1.filter(u=>!drop.has(u));fs.writeFileSync(process.argv[3],u2.join("\n")+"\n");fs.writeFileSync(process.argv[4],[...drop].join("\n")+"\n");console.log("u2",u1.length,"→",u2.length);' $S/lees-dup.tsv $S/lees-u1.txt $S/lees-u2.txt $S/lees-dropurls.txt
bash $SC/run2.sh $WT lees-power $T $S/lees-u2.txt | tail -2
node $SC/overlap.mjs . lees-power '^Datasheet: LS'

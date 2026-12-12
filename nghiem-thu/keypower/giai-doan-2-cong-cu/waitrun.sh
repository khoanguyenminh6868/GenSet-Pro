#!/bin/bash
# Chờ run "Sheets PDF OCR" của commit $1 trên ocr/keypower-run xong; in id + kết quả.
sha=$1
for i in $(seq 1 240); do
  r=$(gh api "repos/khoanguyenminh6868/genset-pro/actions/runs?branch=ocr/keypower-run&per_page=10" --jq ".workflow_runs[]|select(.head_sha|startswith(\"$sha\"))|select(.name==\"Sheets PDF OCR\")|[.id,.status,(.conclusion//\"\")]|@tsv" 2>/dev/null | head -1)
  if [[ $r == *completed* ]]; then echo "$r"; exit 0; fi
  sleep 60
done
echo "hết giờ chờ: $r"

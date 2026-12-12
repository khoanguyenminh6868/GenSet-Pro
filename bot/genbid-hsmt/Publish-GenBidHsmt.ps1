<#
Đăng tệp HSMT của một gói lên GitHub Release "hsmt-<TBMT>" (mỗi tệp tối đa 200 MB) và ghi danh sách tệp
vào inbox/<TBMT>/release.json trên nhánh hsmt-inbox. Git chỉ giữ danh sách, không giữ tệp.
Sau đó script tự đọc chữ từ tệp và ghi hsmt/<TBMT>, hsmttext và hsmtreq thẳng lên bản web, để trang có tệp
ngay. GitHub Action "hsmt inbox" vẫn đọc release.json và ghi lại đúng dữ liệu đó; script chỉ chờ Action khi
không ghi thẳng được. -QueueAnalysis gửi thêm yêu cầu Phân tích cho gói chưa có bản phân tích đầy đủ.
Tệp lớn hơn giới hạn được ghi vào inbox/<TBMT>/error.txt. Không có tệp nào thì chỉ ghi error.txt.
Cần gh (GitHub CLI) đã đăng nhập.
#>
param(
    [Parameter(Mandatory)][string]$Key,
    [string]$RequestedAt,
    [string]$Src,
    [int]$MaxMB = 200,
    [string]$Reason = 'Không tải được tệp nào từ muasamcong.',
    [string]$Repo = 'khoanguyenminh6868/GenSet-Pro',
    # Linux (sandbox Vercel, 2026-11-17): GENBID_ROOT hoặc ~/genset-pro, như GenBid-Bot.ps1 (trước đây ghi cứng ổ C: nên
    # bot sandbox tải được tệp mà không ghi được danh sách vào hsmt-inbox).
    # [IO.Path]::Combine chỉ ghép chuỗi (Join-Path trên Linux báo lỗi với ổ C: khi test ép GENBID_OS=windows).
    [string]$Clone = [IO.Path]::Combine($(if ($env:GENBID_ROOT) { $env:GENBID_ROOT } elseif (($env:GENBID_OS -eq 'linux' -or (-not $env:GENBID_OS -and $PSVersionTable.Platform -eq 'Unix'))) { Join-Path $HOME 'genset-pro' } else { 'C:\Projects\GenSet Pro' }), 'hsmt-inbox'),
    [string]$StateFile = [IO.Path]::Combine($(if ($env:GENBID_ROOT) { $env:GENBID_ROOT } elseif (($env:GENBID_OS -eq 'linux' -or (-not $env:GENBID_OS -and $PSVersionTable.Platform -eq 'Unix'))) { Join-Path $HOME 'genset-pro' } else { 'C:\Projects\GenSet Pro' }), '.hsmt-worker-state.json'),
    # Chuyển gói cũ sang release: không commit, không ghi state.
    [switch]$NoCommit,
    # Sau khi có tệp: gửi yêu cầu Phân tích (analysisreq) nếu gói chưa có bản phân tích đầy đủ.
    [switch]$QueueAnalysis,
    # Không ghi danh sách lên nhánh hsmt-inbox (không commit, không chạy Action): chỉ release và ghi thẳng lên bản web.
    # Dùng cho lệnh specs của genbid-sync.js (hàng nghìn gói chỉ có Chương V).
    [switch]$NoInbox
)
# gh ghi ra stderr cả khi chỉ báo "release not found"; lỗi thật được kiểm tra qua $LASTEXITCODE.
$ErrorActionPreference = 'Continue'
# Mã gói thành tên thư mục bị xoá / ghi bên dưới: chỉ chữ, số, gạch.
if ($Key -notmatch '^[A-Za-z0-9][A-Za-z0-9_-]*$') { throw "Mã gói không hợp lệ: $Key" }
if (-not $Src) { $Src = Join-Path ([Environment]::GetFolderPath('UserProfile')) "Downloads/GenBid-HSMT/$Key" }
$utf8 = New-Object Text.UTF8Encoding $false
# Linux (sandbox Vercel): pwsh, thư mục tạm của hệ điều hành ($env:TEMP chỉ có trên Windows).
$PsExe = if (($env:GENBID_OS -eq 'linux' -or (-not $env:GENBID_OS -and $PSVersionTable.Platform -eq 'Unix'))) { 'pwsh' } else { 'powershell' }
$PsPolicy = if ($PsExe -eq 'powershell') { @('-ExecutionPolicy', 'Bypass') } else { @() }
$TmpDir = [IO.Path]::GetTempPath()
$tag = "hsmt-$Key"

function Now-Iso { (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ss.fffZ') }
# Số → chữ cơ số 36 thường, như Number.prototype.toString(36) (textSet của R321).
function Convert-Base36([long]$n) {
    $d = '0123456789abcdefghijklmnopqrstuvwxyz'; $s = ''
    do { $s = $d[[int]($n % 36)] + $s; $n = [math]::Floor($n / 36) } while ($n -gt 0)
    $s
}
# Tài liệu <coll>/<Key> trên bản web, hoặc $null khi chưa có hay không đọc được.
function Get-WebDoc([string]$coll) {
    $f = Join-Path $TmpDir "genbid-get-$Key-$coll.json"
    if (Test-Path $f) { Remove-Item $f }
    & $PsExe -NoProfile @PsPolicy -File (Join-Path $PSScriptRoot 'Get-GenBidRequests.ps1') -Kind docs -Coll $coll -Id $Key -Out $f | Out-Null
    if (-not (Test-Path $f)) { return $null }
    $d = Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json
    Remove-Item $f
    $d
}
function Merge-Doc($base, [hashtable]$add) {
    $o = [ordered]@{}
    if ($base) { $base.PSObject.Properties | ForEach-Object { $o[$_.Name] = $_.Value } }
    foreach ($k in $add.Keys) { $o[$k] = $add[$k] }
    $o
}
# Gửi [{coll, id, data}] lên bản web qua Post-GenBidDocs.ps1; trả $true khi gửi được.
function Send-WebDocs([object[]]$rows) {
    $post = Join-Path $TmpDir "genbid-post-$Key-$(Get-Random)"
    foreach ($r in $rows) {
        # IO.Path: trên Linux .NET coi "\" là một ký tự của tên tệp (sandbox 17/11: tài liệu ghi ra ngoài thư mục, không gửi
        # được mà vẫn báo đã ghi lên web).
        $cdir = [IO.Path]::Combine($post, $r.coll)
        New-Item -ItemType Directory -Force $cdir | Out-Null
        [IO.File]::WriteAllText([IO.Path]::Combine($cdir, "$($r.id).json"), ($r.data | ConvertTo-Json -Depth 16), $utf8)
    }
    # Thử lại khi lỗi tạm thời: bỏ ngang giữa các lô chữ thì web giữ chữ lẫn cũ mới. Ghi theo id nên gửi lại vô hại.
    for ($try = 1; $try -le 3; $try++) {
        & $PsExe -NoProfile @PsPolicy -File (Join-Path $PSScriptRoot 'Post-GenBidDocs.ps1') -Dir $post | Write-Host
        $ok = $LASTEXITCODE -eq 0
        if ($ok -or $try -eq 3) { break }
        Start-Sleep -Seconds (5 * $try)
    }
    Remove-Item -Recurse -Force $post
    $ok
}
# Chữ trong tệp (PDF qua pdftotext, .docx, .txt), giống ingest.py của Action.
$pdftotext = (Get-Command pdftotext -ErrorAction SilentlyContinue).Source
if (-not $pdftotext -and (Test-Path 'C:\Program Files\Git\mingw64\bin\pdftotext.exe')) { $pdftotext = 'C:\Program Files\Git\mingw64\bin\pdftotext.exe' }
function Get-FileText($f) {
    if (-not $f) { return '' }
    try {
        switch ($f.Extension.ToLower()) {
            '.pdf' {
                if (-not $pdftotext) { return '' }
                $out = Join-Path ([IO.Path]::GetTempPath()) "genbid-$Key-$(Get-Random).txt"
                & $pdftotext -layout -enc UTF-8 $f.FullName $out 2>$null
                if (-not (Test-Path $out)) { return '' }
                $t = [IO.File]::ReadAllText($out, [Text.Encoding]::UTF8); Remove-Item $out
                # Một phần là trang scan (>= 30% trang gần như không có chữ, 41/969 PDF ngày 04/11), hoặc chữ hỏng font
                # ("3456ÿ89ÿ", TCVN3): coi như chưa có chữ, để Phân tích OCR tệp (ocr-pdf.js giữ trang có chữ tốt,
                # OCR trang scan và trang hỏng font).
                $pg = @($t -split "`f" | Select-Object -SkipLast 1)
                $empty = @($pg | Where-Object { ($_ -replace '\s', '').Length -lt 60 }).Count
                $all = $pg.Count
                # Như garbled() của ocr-pdf.js: hơn 5% ký tự không phải ASCII, dấu tiếng Việt (sau NFD), đ hay dấu câu thường gặp.
                $s = ($t -replace '\s', '').Normalize([Text.NormalizationForm]::FormD)
                $odd = [regex]::Matches($s, '[^\x20-\x7È-ͯđĐЀ-ӿ‐-‧‰-›°±×÷·€§©®™√≤≥≈∑∆Ωµ←→↑↓•▪●■□◦○◆✓✔]').Count
                $bad = $s.Length -gt 2000 -and $odd / $s.Length -gt 0.05
                if (($all -ge 5 -and $empty / $all -ge 0.3) -or $bad) { Write-Host "  $($f.Name): $(if ($bad) { 'chữ hỏng font' } else { "$empty/$all trang scan" }), để OCR lúc Phân tích"; return '' }
                return $t
            }
            '.docx' {
                Add-Type -AssemblyName System.IO.Compression.FileSystem
                $z = [IO.Compression.ZipFile]::OpenRead($f.FullName)
                try { $xml = (New-Object IO.StreamReader($z.GetEntry('word/document.xml').Open(), [Text.Encoding]::UTF8)).ReadToEnd() } finally { $z.Dispose() }
                $xml = $xml -replace '</w:p>', "`n" -replace '<w:tab/>', "`t" -replace '<[^>]+>', ''
                return $xml.Replace('&amp;', '&').Replace('&lt;', '<').Replace('&gt;', '>')
            }
            '.txt' { return [IO.File]::ReadAllText($f.FullName, [Text.Encoding]::UTF8) }
            { $_ -in $NodeExt } { return Get-NodeText $f }
        }
    } catch { Write-Host "  Không đọc được chữ của $($f.Name): $($_.Exception.Message)" }
    ''
}
# .doc/.rtf (Word trên Windows, antiword/catdoc trên sandbox), .xlsx, .zip/.rar/.7z (UnRAR / tar, đọc từng tệp bên trong):
# đọc bằng lệnh publish-text của genbid-sync.js, cùng đường đọc với Phân tích (ocrHsmt) nhưng không OCR (19/11/2026, trước
# đây Publish chỉ đọc PDF/DOCX/TXT, ba loại này chờ tới lượt Phân tích đầu tiên). Tệp nén có trang scan hay ảnh bên trong
# thì để trống cả tệp, Phân tích OCR cả tệp như trước. Lý do không đọc được (mật khẩu, tệp hỏng, quá giới hạn) ghi vào
# $script:ReadNote và files[].readNote.
$NodeExt = @('.doc', '.rtf', '.xlsx', '.zip', '.rar', '.7z')
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
$SyncJs = Join-Path $PSScriptRoot 'genbid-sync.js'
$script:ReadNote = ''
function Get-NodeText($f) {
    # -NoInbox (lệnh specs): genbid-sync.js tự đọc và ghi đè chữ ngay sau đó.
    if ($NoInbox) { return '' }
    if (-not $node) { Write-Host "  $($f.Name): máy không có node, để Phân tích đọc"; return '' }
    $out = Join-Path $TmpDir "genbid-pt-$Key-$(Get-Random)"
    & $node $SyncJs publish-text --file $f.FullName --name $f.Name --out $out | Where-Object { $_ -notmatch '^SUMMARY: ' } | ForEach-Object { Write-Host "  $_" }
    if (-not (Test-Path "$out.json")) { Write-Host "  $($f.Name): publish-text không trả kết quả"; Remove-Item "$out.txt" -ErrorAction SilentlyContinue; return '' }
    $r = [IO.File]::ReadAllText("$out.json", [Text.Encoding]::UTF8) | ConvertFrom-Json
    $t = [IO.File]::ReadAllText("$out.txt", [Text.Encoding]::UTF8)
    Remove-Item "$out.json", "$out.txt"
    $script:ReadNote = (@($r.notes) -join '; ')
    if (@($r.needOcr).Count) { Write-Host "  $($f.Name): có $(@($r.needOcr).Count) tệp scan/ảnh bên trong, để OCR lúc Phân tích"; return '' }
    $t
}
# Cắt chuỗi thành các đoạn tối đa $max byte UTF-8, không cắt giữa một ký tự.
function Split-Utf8([string]$text, [int]$max) {
    $b = [Text.Encoding]::UTF8.GetBytes($text)
    $i = 0
    while ($i -lt $b.Length) {
        $cut = [Math]::Min($b.Length, $i + $max)
        while ($cut -lt $b.Length -and ($b[$cut] -band 0xC0) -eq 0x80) { $cut-- }
        [Text.Encoding]::UTF8.GetString($b, $i, $cut - $i)
        $i = $cut
    }
}

$all = @(if (Test-Path $Src) { Get-ChildItem $Src -File | Where-Object { $_.Name -ne 'manifest.csv' -and $_.Name -notlike '.*' } | Sort-Object Name })
$keep = @($all | Where-Object { $_.Length -le $MaxMB * 1MB })
$skipped = @($all | Where-Object { $_.Length -gt $MaxMB * 1MB } | ForEach-Object { "Bỏ qua $($_.Name): lớn hơn $MaxMB MB" })

# GitHub đổi tên tệp có dấu, nên tên asset là số thứ tự (01.pdf, ...) và tên gốc nằm ở nhãn.
$stage = Join-Path $TmpDir "genbid-$Key"
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory $stage | Out-Null
$items = @()
# Tên asset có mốc giờ: lượt mới không đè lên asset web đang trỏ tới.
$ver = (Get-Date).ToString('yyMMddHHmmssfff')
# GenBid-HSMT.ps1 để lại dấu này khi không tải được hết danh sách.
$miss = Join-Path $Src '.thieu.part'
$partial = if (Test-Path -LiteralPath $miss) { "Chỉ tải được $((Get-Content -LiteralPath $miss -TotalCount 1)) tệp, bấm Lấy lại tệp." } else { '' }
$stale = @()   # asset của lượt trước: chỉ xoá sau khi web đã trỏ sang tệp mới
for ($i = 0; $i -lt $keep.Count; $i++) {
    $ext = ($keep[$i].Extension.ToLower() -replace '[^a-z0-9.]', '')
    $an = '{0}-{1:D2}{2}' -f $ver, ($i + 1), $ext
    Copy-Item $keep[$i].FullName (Join-Path $stage $an)
    $items += [pscustomobject]@{ name = $keep[$i].Name; size = $keep[$i].Length; assetName = $an }
}

$files = @()
if ($items) {
    $up = @($items | ForEach-Object { "$(Join-Path $stage $_.assetName)#$($_.name)" })
    gh release view $tag --repo $Repo --json tagName 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) {
        gh release upload $tag --repo $Repo --clobber @up
        if ($LASTEXITCODE -ne 0) { throw "Không tải được tệp lên release $tag." }
        $want = @($items.assetName)
        $old = gh release view $tag --repo $Repo --json assets | ConvertFrom-Json
        # lamro-*: tệp Làm rõ HSMT (genbid-sync.js lamroUpload) nằm chung release, không phải bản cũ của HSMT.
        $stale = @($old.assets | Where-Object { $want -notcontains $_.name -and $_.name -notlike 'lamro-*' } | ForEach-Object { $_.name })
    } else {
        gh release create $tag --repo $Repo --target hsmt-inbox --title "HSMT $Key" --notes 'Tệp HSMT tải từ muasamcong (VNeGP Agent).' @up
        if ($LASTEXITCODE -ne 0) { throw "Không tạo được release $tag." }
    }
    $assets = (gh release view $tag --repo $Repo --json assets | ConvertFrom-Json).assets
    foreach ($it in $items) {
        $a = $assets | Where-Object { $_.name -eq $it.assetName } | Select-Object -First 1
        if (-not $a) { throw "Release $tag thiếu $($it.assetName)." }
        $files += [ordered]@{ name = $it.name; size = $it.size; asset = [long]($a.apiUrl -replace '.*/', ''); assetName = $it.assetName }
    }
}
Remove-Item -Recurse -Force $stage

$err = @($skipped) + @(if (-not $all) { $Reason }) + @(if ($partial -and $all) { $partial })
if (-not $NoInbox) {
    $dir = Join-Path $Clone "inbox\$Key"
    if (Test-Path $dir) { Remove-Item -Recurse -Force $dir }
    New-Item -ItemType Directory $dir | Out-Null
    if ($files) {
        $json = [ordered]@{ tag = $tag; repo = $Repo; files = $files } | ConvertTo-Json -Depth 4
        [IO.File]::WriteAllText((Join-Path $dir 'release.json'), $json, $utf8)
    }
    if ($err) { [IO.File]::WriteAllText((Join-Path $dir 'error.txt'), (($err -join "`n") + "`n"), $utf8) }
}

# -NoCommit không cập nhật web nên asset cũ ($stale) được giữ; lượt thường sau đó sẽ dọn. Hiện chỉ test dùng.
if (-not $NoCommit) {
    if (-not $NoInbox) {
        git -C $Clone add -A "inbox/$Key"
        git -C $Clone commit -q --allow-empty -m "HSMT $Key"
        # Nhánh hsmt-inbox còn nhận commit từ nơi khác (Action ingest, phiên Claude, máy khác): đẩy thẳng thì bị từ chối
        # (non-fast-forward, 17/11/2026: Lấy tệp báo "đăng tệp bị lỗi" từ 16/11). Kéo về rebase commit của mình rồi đẩy, thử lại một lần.
        $pushed = $false
        for ($try = 1; $try -le 2 -and -not $pushed; $try++) {
            git -C $Clone pull --rebase -q origin hsmt-inbox
            if ($LASTEXITCODE -ne 0) { git -C $Clone rebase --abort 2>$null; throw 'git pull --rebase hsmt-inbox không thành công (clone có thay đổi chưa commit hay xung đột).' }
            git -C $Clone push -q origin hsmt-inbox
            $pushed = ($LASTEXITCODE -eq 0)
        }
        if (-not $pushed) { throw 'git push không thành công.' }
    }
    # Ghi thẳng lên bản web (hsmt, hsmttext, hsmtreq) bằng chữ đọc từ tệp trên máy này, để trang có tệp ngay,
    # không phải chờ Action "hsmt inbox" (Action vẫn chạy và ghi lại đúng dữ liệu đó).
    $req = if ($RequestedAt) { Merge-Doc (Get-WebDoc 'hsmtreq') @{ notifyNo = $Key; requestedAt = $RequestedAt; doneAt = (Now-Iso); error = '' } }
    $direct = $false
    try {
        if ($files) {
            $recs = @(); $texts = @()
            foreach ($it in $items) {
                $f = $keep | Where-Object { $_.Name -eq $it.name } | Select-Object -First 1
                $script:ReadNote = ''
                $text = Get-FileText $f
                $has = ($text -replace '\s', '').Length -gt 40
                $asset = ($files | Where-Object { $_.assetName -eq $it.assetName } | Select-Object -First 1).asset
                $rec = [ordered]@{ name = $it.name; size = $it.size; hasText = $has; converted = $false; path = $it.name; url = "/_gh/$asset" }
                if ($script:ReadNote) { $rec.readNote = $script:ReadNote.Substring(0, [Math]::Min(500, $script:ReadNote.Length)) }
                $recs += $rec
                if ($has) { $texts += "--- Tệp: $($it.name) ---`n$($text.Trim())" }
            }
            $parts = @(Split-Utf8 ($texts -join "`n`n") 190000)
            # R321: bộ id mới (textSet) cho chữ mới, id = <TBMT>_<textSet>_<i>; danh sách cũ trỏ bộ cũ còn nguyên tới khi hsmt mới
            # ghi xong. Cùng luật `hsmtTextId` của sync-pure.js, web/index.html, suppliers/config-bot.mjs.
            $textSet = 't' + (Convert-Base36 ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()))
            $hsmt = Merge-Doc (Get-WebDoc 'hsmt') @{ notifyNo = $Key; updatedAt = (Now-Iso); source = 'muasamcong (VNeGP Agent)'; files = $recs; textChunks = $parts.Count; textSet = $textSet }
            $direct = $true
            # Mỗi lần gửi tối đa 15 đoạn chữ (khoảng 3 MB), dưới giới hạn 4,5 MB của Vercel.
            for ($i = 0; $i -lt $parts.Count -and $direct; $i += 15) {
                $direct = Send-WebDocs @($i..([Math]::Min($i + 14, $parts.Count - 1)) | ForEach-Object { @{ coll = 'hsmttext'; id = "${Key}_${textSet}_$_"; data = @{ text = $parts[$_] } } })
            }
            if ($direct) {
                if ($req -and $partial) { $req.error = $partial }
                $rows = @(@{ coll = 'hsmt'; id = $Key; data = $hsmt }) + @(if ($req) { @{ coll = 'hsmtreq'; id = $Key; data = $req } })
                $direct = Send-WebDocs $rows
            }
        } elseif ($req) {
            $req.error = $err -join ' '
            $direct = Send-WebDocs @(@{ coll = 'hsmtreq'; id = $Key; data = $req })
        } else { $direct = $true }
    } catch { Write-Host "Không ghi thẳng được lên bản web: $($_.Exception.Message)"; $direct = $false }
    if ($direct) { Write-Host "Đã ghi $Key lên bản web ($($files.Count) tệp)." }
    # $webUpdated: web đã trỏ sang tệp mới. $answered: yêu cầu trên web đã có câu trả lời.
    $webUpdated = $direct; $answered = $direct
    if ($RequestedAt -and -not $direct) {
        # Ghi thẳng không được: chờ Action "hsmt inbox" đánh dấu hsmtreq/<TBMT>; nếu Action lỗi, hoặc không
        # chạy vì danh sách tệp không đổi, thì tự ghi hsmtreq để trang thôi hiện "đang chờ".
        $sha = git -C $Clone rev-parse HEAD
        $webError = $null
        if (git -C $Clone diff --name-only HEAD~1 HEAD -- "inbox/$Key") {
            $run = $null
            for ($i = 0; $i -lt 24 -and -not $run; $i++) {
                Start-Sleep 5
                $run = (gh run list --repo $Repo --workflow hsmt-inbox.yml --commit $sha --json databaseId | ConvertFrom-Json | Select-Object -First 1).databaseId
            }
            if ($run) {
                gh run watch $run --repo $Repo --interval 10 > $null
                $concl = (gh run view $run --repo $Repo --json conclusion | ConvertFrom-Json).conclusion
                if ($concl -ne 'success') { $webError = "Đã tải tệp nhưng không ghi được lên bản web (Action $concl). Anh bấm Lấy lại tệp." }
            } else { $webError = 'Đã tải tệp nhưng Action không chạy, chưa ghi được lên bản web. Anh bấm Lấy lại tệp.' }
            if ($webError) { Write-Host "Action hsmt inbox: $webError" }
        } else { $webError = if ($files) { '' } else { $err -join ' ' } }
        if ($null -ne $webError) {
            $req.doneAt = Now-Iso
            $req.error = $webError
            $answered = Send-WebDocs @(@{ coll = 'hsmtreq'; id = $Key; data = $req })
        } else { $webUpdated = $true; $answered = $true }
    }
    if ($webUpdated -and -not $partial) { foreach ($n in $stale) { gh release delete-asset $tag $n --repo $Repo --yes } }
    # Gói chưa có bản phân tích đầy đủ: xếp vào hàng chờ Phân tích, để bot chạy lượt phân tích ngay sau lượt lấy tệp.
    if ($QueueAnalysis -and $files) {
        $a = Get-WebDoc 'analysis'
        if (-not $a -or $a.status -ne 'done' -or $a.basis -eq 'notice' -or $a.basis -eq 'specs') {
            if (Send-WebDocs @(@{ coll = 'analysisreq'; id = $Key; data = @{ notifyNo = $Key; requestedAt = (Now-Iso); from = 'agent' } })) { Write-Host "Đã xếp $Key vào hàng chờ phân tích." }
        }
    }
    # Không ghi "đã làm" khi web chưa nhận được gì: bot còn báo lỗi cho yêu cầu đó.
    if ($RequestedAt -and $answered) {
        $st =if (Test-Path $StateFile) { Get-Content $StateFile -Raw -Encoding UTF8 | ConvertFrom-Json } else { [pscustomobject]@{ done = @() } }
        $st.done = @($st.done) + "$Key|$RequestedAt"
        [IO.File]::WriteAllText($StateFile, ($st | ConvertTo-Json -Compress), $utf8)
    }
}
Write-Host "$Key : $($files.Count) tệp lên release $tag, bỏ qua $($skipped.Count)."

<#
Chép bản bot đang chạy trên máy vào thư mục bot\ của repo này, để GitHub luôn có đủ logic (Khoa, 2026-11-04).
Chạy sau mỗi lần sửa script trong genbid-hsmt\ hoặc skills Claude, rồi commit/PR thư mục bot\.

  powershell -NoProfile -ExecutionPolicy Bypass -File bot\Backup-GenBidBot.ps1          # chép + git status
  powershell -NoProfile -ExecutionPolicy Bypass -File bot\Backup-GenBidBot.ps1 -Check   # chỉ so, exit 1 nếu khác

Không chép: token/khoá (tệp bắt đầu bằng dấu chấm), *.bak*, node_modules, tệp trạng thái và dữ liệu gói thầu.
Bộ nhớ Claude (claude\memory) KHÔNG chép đè: gộp ba bản theo từng tệp, có thể kéo bản mới của git về máy (xem dưới);
xung đột thì thoát mã 2, không ghi đè bên nào.
#>
param(
    [string]$Root = 'C:\Projects\GenSet Pro',
    [switch]$Check,
    # Bản gốc của từng tệp bộ nhớ ở lần đồng bộ gần nhất (xem "Bộ nhớ Claude" dưới đây). Trên máy, ngoài git.
    [string]$BaseDir = ''
)
$ErrorActionPreference = 'Stop'
if (-not $BaseDir) { $BaseDir = Join-Path $Root 'genbid-work\memory-base' }
$Bot = $PSScriptRoot
$Cl = Join-Path $env:USERPROFILE '.claude'
# nguồn trên máy -> đích trong repo
$map = [ordered]@{
    'genbid-hsmt'                               = Join-Path $Root 'genbid-hsmt'
    'claude\skills\run-hsmt-worker'             = Join-Path $Cl 'skills\run-hsmt-worker'
    'claude\skills\genbid-setup'                = Join-Path $Cl 'skills\genbid-setup'
    'claude\skills\tim-thong-so-ncc'            = Join-Path $Cl 'skills\tim-thong-so-ncc'
    'claude\skills\update-bot'                  = Join-Path $Cl 'skills\update-bot'
    'claude\skills\tat-bot'                     = Join-Path $Cl 'skills\tat-bot'
    'claude\skills\bat-bot'                     = Join-Path $Cl 'skills\bat-bot'
    'claude\scheduled-tasks\hsmt-worker'        = Join-Path $Cl 'scheduled-tasks\hsmt-worker'
    'claude\memory'                             = Join-Path $Cl ('projects\' + ($Root -replace '[:\\ ]', '-') + '\memory')
}
function Keep($f) { $f.Name -notmatch '^\.|\.bak|^New Text Document' }

# ---------- Bộ nhớ Claude: gộp ba bản, không chép đè (Khoa 17/11/2026) ----------
# Nhiều phiên / nhiều máy cùng ghi bộ nhớ trong một buổi: chép nguyên thư mục của máy lên git làm mất phần máy khác vừa
# đẩy (17/11: hai lần trong một buổi sáng). Mỗi tệp so ba bản: máy, repo (worktree từ origin/main) và BẢN GỐC = bản của
# lần đồng bộ gần nhất, lưu ở $BaseDir trên máy (ngoài git, ngoài thư mục bộ nhớ).
#   máy = repo                       -> same   (ghi bản gốc)
#   máy = gốc, repo khác             -> pull   (git mới hơn: chép repo về máy; repo đã xoá thì xoá trên máy)
#   repo = gốc, máy khác             -> push   (chỉ máy sửa: chép máy lên repo; máy đã xoá thì xoá trong repo)
#   cả hai khác gốc                  -> merge  (git merge-file; sạch thì ghi cả hai nơi) hoặc conflict (không ghi gì)
#   chưa có bản gốc, hai bên khác    -> pull nếu bản trên máy là một bản cũ từng có trong git; còn lại conflict
# conflict: sửa tay cho tệp trên máy và tệp trong repo GIỐNG NHAU (giữ phần của cả hai), rồi chạy lại.
#
# BẢN GỐC chỉ được ghi bằng nội dung ĐÃ CÓ trên origin/main. Bản vừa chép vào worktree chưa phải: PR còn có thể chưa
# merge hay bị bỏ, ghi nó làm gốc thì lượt sau (worktree mới từ main) tưởng "git mới hơn" và kéo bản cũ đè lên máy.
# Bản đã gửi được giữ ở $BaseDir\.pushed\<tệp>\<thời điểm>-<commit main lúc gửi>; thấy nó trên main thì mới thành bản gốc.
function Get-Sha([string]$p) { if (Test-Path -LiteralPath $p) { (Get-FileHash -LiteralPath $p).Hash } else { $null } }
function Test-InGitHistory([string]$RepoRoot, [string]$Rel, [string]$File) {
    if (-not $RepoRoot) { return $false }
    $eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    try {
        $blob = (& git -C $RepoRoot hash-object "--path=$Rel" $File 2>$null) | Select-Object -Last 1
        if (-not $blob) { return $false }
        [bool]((& git -C $RepoRoot log -1 --format=%h "--find-object=$blob" HEAD -- $Rel 2>$null) | Where-Object { $_ })
    } finally { $ErrorActionPreference = $eap }
}
# Commit của main mà worktree đang dựng lên (không phải đỉnh origin/main: phiên khác fetch thì đỉnh đó đã đi xa hơn).
function Get-MainCommit([string]$RepoRoot) {
    if (-not $RepoRoot) { return '' }
    $eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    try { "$((& git -C $RepoRoot merge-base HEAD origin/main 2>$null) | Select-Object -Last 1)" } finally { $ErrorActionPreference = $eap }
}
function Test-ExistsOnMain([string]$RepoRoot, [string]$Rel) {
    if (-not $RepoRoot) { return $false }
    $eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    try { [bool](& git -C $RepoRoot rev-parse -q --verify "origin/main:$Rel" 2>$null) } finally { $ErrorActionPreference = $eap }
}
# Chép tệp $Rel của $Commit ra $OutFile, nguyên byte (đường ống PowerShell làm hỏng chữ). Không có thì $false.
function Copy-GitFile([string]$RepoRoot, [string]$Commit, [string]$Rel, [string]$OutFile) {
    if (-not $RepoRoot -or -not $Commit) { return $false }
    $psi = New-Object Diagnostics.ProcessStartInfo
    $psi.FileName = 'git'; $psi.Arguments = "-C `"$RepoRoot`" cat-file --filters `"${Commit}:$Rel`""
    $psi.UseShellExecute = $false; $psi.CreateNoWindow = $true; $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
    $p = [Diagnostics.Process]::Start($psi)
    $err = $p.StandardError.ReadToEndAsync()
    $fs = [IO.File]::Create($OutFile)
    try { $p.StandardOutput.BaseStream.CopyTo($fs) } finally { $fs.Dispose() }
    $p.WaitForExit(); $null = $err.Result
    return ($p.ExitCode -eq 0)
}
# Nội dung $File đã lên origin/main chưa: đang là bản trên main, hoặc (nếu có $Since) từng vào main sau commit đó.
# $Since cần cho ca main đã đi tiếp sau khi bản của máy được merge; chặn theo commit để một bản trùng với lịch sử CŨ
# (vd. trả về bản trước) không bị coi là đã merge.
function Test-OnMain([string]$RepoRoot, [string]$Rel, [string]$File, [string]$Since) {
    if (-not $RepoRoot) { return $false }
    $eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    try {
        $blob = (& git -C $RepoRoot hash-object "--path=$Rel" $File 2>$null) | Select-Object -Last 1
        if (-not $blob) { return $false }
        if ((& git -C $RepoRoot rev-parse -q --verify "origin/main:$Rel" 2>$null) -eq $blob) { return $true }
        if (-not $Since) { return $false }
        [bool]((& git -C $RepoRoot log -1 --format=%h "--find-object=$blob" "$Since..origin/main" -- $Rel 2>$null) | Where-Object { $_ })
    } finally { $ErrorActionPreference = $eap }
}
function Sync-MemoryFile([string]$Name, [string]$LocalDir, [string]$RepoDir, [string]$BaseDir, [string]$RepoRoot, [string]$Rel, [bool]$CheckOnly) {
    $l = Join-Path $LocalDir $Name; $g = Join-Path $RepoDir $Name; $b = Join-Path $BaseDir $Name
    $pend = Join-Path (Join-Path $BaseDir '.pushed') $Name
    $hl = Get-Sha $l; $hg = Get-Sha $g
    $put = { param($from, $to) if (-not $CheckOnly) { New-Item -ItemType Directory -Force (Split-Path $to -Parent) | Out-Null; Copy-Item -LiteralPath $from -Destination $to -Force } }
    $del = { param($p) if (-not $CheckOnly -and (Test-Path -LiteralPath $p)) { Remove-Item -LiteralPath $p -Force } }
    $forget = { if (-not $CheckOnly -and (Test-Path -LiteralPath $pend)) { Remove-Item -LiteralPath $pend -Recurse -Force } }
    $sent = @(Get-ChildItem -LiteralPath $pend -File -ErrorAction SilentlyContinue | Sort-Object Name -Descending)
    $note = { param($from)
        $h = Get-Sha $from
        if ($sent | Where-Object { (Get-Sha $_.FullName) -eq $h }) { return }
        # Đuôi -mb: commit ghi trong tên là merge-base. Mục cũ (không đuôi) ghi đỉnh origin/main, có thể đã chứa phần máy
        # khác mà bản gửi không có: không được lấy làm bản gốc (xem $mine dưới).
        $stamp = '{0:D19}-{1}-mb' -f [DateTime]::UtcNow.Ticks, (Get-MainCommit $RepoRoot)
        & $put $from (Join-Path $pend $stamp)
    }
    # Bản gửi mới nhất đã thấy trên main thành bản gốc; bản đó và các bản cũ hơn bỏ khỏi danh sách chờ.
    $baseFile = $b
    for ($i = 0; $i -lt $sent.Count; $i++) {
        $since = ($sent[$i].Name -split '-')[1]
        if (-not (Test-OnMain $RepoRoot $Rel $sent[$i].FullName $since)) { continue }
        if ($CheckOnly) { $baseFile = $sent[$i].FullName }
        else {
            & $put $sent[$i].FullName $b
            $sent[$i..($sent.Count - 1)] | ForEach-Object { Remove-Item -LiteralPath $_.FullName -Force }
        }
        $sent = @($sent | Select-Object -First $i)   # cả khi -Check, để báo đúng việc lượt thật sẽ làm
        break
    }
    $hb = Get-Sha $baseFile
    if ($hl -eq $hg) {
        # Xoá rồi chạy lại trong cùng worktree: main còn tệp thì việc xoá chưa xong, giữ bản gốc.
        if (-not $hl) { if (-not (Test-ExistsOnMain $RepoRoot $Rel)) { & $del $b; & $forget } }
        elseif (Test-OnMain $RepoRoot $Rel $l '') { & $put $l $b; & $forget }
        else { & $note $l }   # giống nhau trong worktree nhưng chưa lên main (chạy lại lần hai, gộp tay)
        return 'same'
    }
    # Repo đang giữ đúng bản máy này đã gửi (chạy lại trong cùng worktree sau khi sửa tiếp): máy mới hơn.
    if ($hl -and $hg -and ($sent | Where-Object { (Get-Sha $_.FullName) -eq $hg })) { & $put $l $g; & $note $l; return 'push' }
    # Máy đang giữ đúng bản đã gửi mà chưa merge (vd. vừa gộp tay): bản gốc là tệp trên main lúc dựng bản đó, vì bản gửi
    # đã gồm phần ấy. Lấy bản gốc cũ hơn thì xung đột vừa gỡ lại hiện ra ở worktree mới.
    $mine = $sent | Where-Object { $_.Name -like '*-mb' -and (Get-Sha $_.FullName) -eq $hl } | Select-Object -First 1
    $at = ''
    if ($hl -and $mine) {
        $at = Join-Path ([IO.Path]::GetTempPath()) ("genbid-mem-base-" + [Guid]::NewGuid().ToString('N'))
        if (Copy-GitFile $RepoRoot (($mine.Name -split '-')[1]) $Rel $at) { $baseFile = $at; $hb = Get-Sha $at }
    }
    try {
    if ($hb) {
        if ($hl -eq $hb) { if ($hg) { & $put $g $l; & $put $g $b } else { & $del $l; & $del $b }; & $forget; return 'pull' }
        # Xoá cũng chỉ xong khi main đã xoá: giữ bản gốc, lượt sau thấy cả hai nơi không còn thì dọn.
        if ($hg -eq $hb) { if ($hl) { & $put $l $g; & $note $l } else { & $del $g }; return 'push' }
        if (-not $hl -or -not $hg) { return 'conflict' }   # một bên xoá, bên kia sửa
        $tmp = Join-Path ([IO.Path]::GetTempPath()) ("genbid-mem-" + [Guid]::NewGuid().ToString('N') + '.md')
        Copy-Item -LiteralPath $l -Destination $tmp -Force
        $eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
        try { & git merge-file -q $tmp $baseFile $g 2>$null | Out-Null; $rc = $LASTEXITCODE } finally { $ErrorActionPreference = $eap }
        if ($rc -ne 0) { Remove-Item -LiteralPath $tmp -Force; return 'conflict' }
        # Bản gốc mới = phần của git (đã trên main), KHÔNG phải bản gộp (bản gộp còn chờ merge).
        if (Test-OnMain $RepoRoot $Rel $g '') { & $put $g $b }
        # Gộp ra đúng bản của git (máy không có gì thêm): chỉ là kéo về.
        $act = if ((Get-Sha $tmp) -eq $hg) { & $put $g $l; 'pull' } else { & $put $tmp $l; & $put $tmp $g; & $note $tmp; 'merge' }
        Remove-Item -LiteralPath $tmp -Force
        return $act
    }
    if (-not $hl) { & $put $g $l; & $put $g $b; return 'pull' }    # tệp mới trên git
    if (-not $hg) { & $put $l $g; & $note $l; return 'push' }      # tệp mới trên máy
    if (Test-InGitHistory $RepoRoot $Rel $l) { & $put $g $l; & $put $g $b; return 'pull' }
    return 'conflict'
    } finally { if ($at -and (Test-Path -LiteralPath $at)) { Remove-Item -LiteralPath $at -Force } }
}
$MemLabel = @{ pull = ' (git mới hơn: kéo về máy)'; merge = ' (gộp phần của máy và của git)'; conflict = ' (XUNG ĐỘT: máy và git cùng sửa, chưa gộp được)'; push = '' }

$diff = New-Object System.Collections.Generic.List[string]
$conflicts = New-Object System.Collections.Generic.List[string]
foreach ($dst in $map.Keys) {
    $src = $map[$dst]; $to = Join-Path $Bot $dst
    if (-not (Test-Path $src)) { Write-Warning "Không có $src"; $diff.Add("$dst (máy thiếu thư mục $src)"); continue }
    New-Item -ItemType Directory -Force $to | Out-Null
    if ($dst -eq 'claude\memory') {
        # Cả tên chỉ còn ở bản gốc: dọn bản gốc khi việc xoá đã lên main (bản gốc thừa làm tệp cùng tên sau này thành xung đột).
        $names = @(@(Get-ChildItem $src -File) + @(Get-ChildItem $to -File) + @(Get-ChildItem $BaseDir -File -ErrorAction SilentlyContinue) |
            Where-Object { Keep $_ } | ForEach-Object { $_.Name } | Sort-Object -Unique)
        foreach ($n in $names) {
            $act = Sync-MemoryFile $n $src $to $BaseDir (Split-Path $Bot -Parent) "bot/claude/memory/$n" ([bool]$Check)
            if ($act -eq 'same') { continue }
            $diff.Add("$dst\$n$($MemLabel[$act])")
            if ($act -eq 'conflict') { $conflicts.Add($n) }
        }
        continue
    }
    $live = @(Get-ChildItem $src -File | Where-Object { Keep $_ })
    foreach ($f in $live) {
        $t = Join-Path $to $f.Name
        if (-not (Test-Path $t) -or (Get-FileHash $t).Hash -ne (Get-FileHash $f.FullName).Hash) {
            $diff.Add("$dst\$($f.Name)")
            if (-not $Check) { Copy-Item $f.FullName $t -Force }
        }
    }
    foreach ($g in @(Get-ChildItem $to -File | Where-Object { $live.Name -notcontains $_.Name })) {
        $diff.Add("$dst\$($g.Name) (đã xoá trên máy)")
        if (-not $Check) { Remove-Item $g.FullName }
    }
}
$hw = Join-Path $Root '.hsmt-worker.md'
if ((Test-Path $hw) -and (Get-FileHash $hw).Hash -ne (Get-FileHash (Join-Path $Root 'genbid-hsmt\hsmt-worker.md')).Hash) {
    Write-Warning '.hsmt-worker.md khác genbid-hsmt\hsmt-worker.md (bản trong kit được lưu; Install chép đè .hsmt-worker.md)'
}
$t = Get-ScheduledTask 'GenBid Bot' -ErrorAction SilentlyContinue
if ($t -and ($t.Actions[0].Arguments -notmatch 'genbid-hsmt\\GenBid-Bot\.ps1')) { Write-Warning "Tác vụ GenBid Bot chạy lệnh khác Install-GenBidBot.ps1: $($t.Actions[0].Arguments)" }
foreach ($x in Get-ScheduledTask | Where-Object { $_.TaskName -like 'GenBid*' -and $_.TaskName -notin 'GenBid Bot', 'GenBid DieuPhoi Sync' -and $_.State -ne 'Disabled' }) {
    Write-Warning "Tác vụ Windows '$($x.TaskName)' không có trong Install-GenBidBot.ps1"
}

if ($diff.Count) { $diff | ForEach-Object { Write-Host "  $_" } } else { Write-Host 'Repo đã giống bản đang chạy.' }
if ($conflicts.Count) {
    Write-Warning ("Bộ nhớ XUNG ĐỘT ($($conflicts -join ', ')): tệp trên máy và tệp trong bot\claude\memory cùng được sửa, không ghi đè bên nào. " +
        "Sửa tay cho hai tệp GIỐNG NHAU (giữ phần của cả hai), rồi chạy lại script này.")
}
if ($Check) { exit [int]($diff.Count -gt 0) }
if ($conflicts.Count) { & git -C (Split-Path $Bot -Parent) status --short -- bot; exit 2 }
& git -C (Split-Path $Bot -Parent) status --short -- bot

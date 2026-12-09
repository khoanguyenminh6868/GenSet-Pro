<#
Đồng bộ sổ điều phối (C:\Projects\GenSet Pro\genbid-work\dieu-phoi\) giữa các máy qua nhánh git "dieu-phoi" của repo
GenSet-Pro (Khoa 16/11/2026: sổ phải giống nhau trên mọi máy để không sót việc). Thư mục đó là một clone riêng của nhánh;
commit + push thẳng, không PR (Vercel bỏ qua nhánh không phải production, CI chỉ chạy trên main).

  powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Projects\GenSet Pro\genbid-hsmt\Sync-DieuPhoi.ps1"
  ... -EnsureTask   # đồng thời tạo tác vụ Windows "GenBid DieuPhoi Sync" (mỗi 15 phút và lúc đăng nhập) nếu chưa có
  ... -Quiet        # cho tác vụ: chỉ ghi log genbid-bot-logs\dieu-phoi-sync.log

Mỗi lượt: commit thay đổi trên máy -> fetch -> merge origin/dieu-phoi -> push. Hai máy sửa cùng chỗ thì merge để lại dấu
xung đột (<<<<<<<): script dừng, báo tên tệp, các lượt sau không commit gì cho tới khi gỡ dấu (Claude gộp tay rồi chạy lại).
Máy mới vào lần đầu: tệp trên máy khác bản trên GitHub được đổi tên <tên>.ban-<MÁY>.<đuôi> để gộp tay, không mất.
Dòng cuối: "SUMMARY: ...".
#>
param(
    [string]$Root = 'C:\Projects\GenSet Pro',
    [switch]$EnsureTask,
    [switch]$Quiet,
    [string]$Url = 'https://github.com/khoanguyenminh6868/GenSet-Pro.git',   # khác chỉ để thử
    [string]$Machine = $env:COMPUTERNAME,
    [int]$GitTimeoutSec = 300,
    [int]$RunTimeoutSec = 480   # cả lượt, dưới giới hạn 10 phút của tác vụ
)
$Run = [Diagnostics.Stopwatch]::StartNew()
$ErrorActionPreference = 'Stop'
$Dir = Join-Path $Root 'genbid-work\dieu-phoi'
$Br = 'dieu-phoi'
$Me = $Machine
$Log = Join-Path $Root 'genbid-bot-logs\dieu-phoi-sync.log'
$TaskName = 'GenBid DieuPhoi Sync'
# Chỉ ghi log. Ghi TRƯỚC mỗi bước, kèm PID: lượt treo thì dòng cuối của nó chỉ đúng bước đang đứng.
function Note($m) {
    try {
        New-Item -ItemType Directory -Force (Split-Path $Log) | Out-Null
        if ((Test-Path $Log) -and (Get-Item $Log).Length -gt 300KB) { Move-Item $Log "$Log.old" -Force }
        Add-Content $Log ("{0:dd/MM HH:mm:ss} {1}" -f (Get-Date), $m) -Encoding UTF8
    } catch {}
}
function Say($m) {
    if (-not $Quiet) { Write-Host $m }
    Note $m
}
# Dòng đầu tiên của mọi lượt (09/12: có tiến trình tác vụ đứng hàng chục phút gần như không dùng CPU, không giữ khoá):
# không thấy dòng này thì PowerShell kẹt trước cả khi chạy script.
Note "[$PID] bắt đầu$(if ($Quiet) { ' (tác vụ)' })"
# Không hộp thoại hỏi mật khẩu nào được đứng chờ trong cửa sổ ẩn.
$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'never'
# Mỗi lệnh git có thời hạn: lệnh đứng (mạng, đĩa) từng giữ khoá 30 phút, và giới hạn giờ của tác vụ chỉ tắt conhost.
function G {
    $all = @('-C', $Dir, '-c', 'core.quotepath=false', '-c', 'http.lowSpeedLimit=1000', '-c', 'http.lowSpeedTime=60', '-c', 'gc.auto=0') + @($args)
    $psi = New-Object Diagnostics.ProcessStartInfo
    $psi.FileName = 'git.exe'
    # Quy tắc dấu nháy của dòng lệnh Windows: nhân đôi \ đứng trước dấu " và trước dấu " đóng.
    $psi.Arguments = (@($all | ForEach-Object { '"' + (("$_" -replace '(\\*)"', '$1$1\"') -replace '(\\+)$', '$1$1') + '"' }) -join ' ')
    $psi.UseShellExecute = $false; $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = [Text.Encoding]::UTF8; $psi.StandardErrorEncoding = [Text.Encoding]::UTF8
    $limit = [Math]::Min($GitTimeoutSec, $RunTimeoutSec - [int]$Run.Elapsed.TotalSeconds)
    if ($limit -le 0) { throw "cả lượt quá $RunTimeoutSec giây, dừng trước git $($args[0])" }
    Note "[$PID] git $($args[0])"
    $t = [Diagnostics.Stopwatch]::StartNew()
    $p = [Diagnostics.Process]::Start($psi)
    $o = $p.StandardOutput.ReadToEndAsync(); $e = $p.StandardError.ReadToEndAsync()
    if (-not $p.WaitForExit($limit * 1000)) {
        $eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
        try { & taskkill.exe /T /F /PID $p.Id 2>&1 | Out-Null } finally { $ErrorActionPreference = $eap }
        throw "git $($args[0]) quá $limit giây, đã tắt"
    }
    $global:LASTEXITCODE = $p.ExitCode
    # Tiến trình cháu còn giữ ống thì không chờ mãi.
    $err = if ($e.Wait(30000)) { $e.Result } else { '' }
    $out = if ($o.Wait(30000)) { $o.Result } else { throw "git $($args[0]): không đọc được kết quả" }
    if ($t.Elapsed.TotalSeconds -ge 10) { Note "[$PID] git $($args[0]) mất $([int]$t.Elapsed.TotalSeconds) giây" }
    # Lệnh hỏng: giữ câu lỗi thật của git trong log (grep thoát 1 = không thấy, bình thường).
    if ($p.ExitCode -and $args[0] -ne 'grep') { Note "[$PID] git $($args[0]) thoát $($p.ExitCode): $(@($err -split "`r?`n" | Where-Object { $_ }) | Select-Object -Last 1)" }
    # stderr trước, stdout sau: nơi gọi lấy dòng cuối làm giá trị (rev-parse, rev-list --count).
    @(($err + "`n" + $out) -split "`r?`n" | Where-Object { $_ })
}
# Tệp còn dấu xung đột. Hỏi git (tệp git theo dõi + tệp mới chưa bị .gitignore) thay vì tự đọc mọi tệp: thư mục đo
# (dau-vao\...\gop-*.json, đã .gitignore vì > 20 MB) lên tới 5 GB chữ, Select-String quét cả giờ và giữ khoá suốt lúc
# đó, mọi lượt khác "bỏ lượt" (20/11/2026: sổ không lên GitHub gần một giờ).
function Conflicted { @(G grep -l --untracked -I -e '^<<<<<<< ' -- '*.md' '*.txt' '*.json' '*.csv' |
    Where-Object { $_ -and (Test-Path -LiteralPath (Join-Path $Dir ($_ -replace '/', '\'))) } |
    ForEach-Object { $_ -replace '/', '\' }) }
# Lần merge dở: tệp BẤT KỲ loại nào git còn ghi là xung đột mà chưa gỡ (còn dấu, hoặc một máy xoá một máy sửa). Không
# kiểm thì lượt sau `add -A` + commit cả dấu xung đột trong .tsv / .mjs / .ps1.
function Unresolved {
    $stages = @{}
    foreach ($l in @(G ls-files -u)) { if ($l -match '^\d+ \S+ (\d)\t(.+)$') { $stages[$Matches[2]] = @($stages[$Matches[2]]) + $Matches[1] } }
    foreach ($k in @($stages.Keys)) {
        $f = Join-Path $Dir ($k -replace '/', '\')
        if ($stages[$k] -notcontains '2' -or $stages[$k] -notcontains '3') { "$($k -replace '/', '\') (một máy xoá, một máy sửa: git add hoặc git rm)" }
        elseif ((Test-Path -LiteralPath $f) -and (Select-String -LiteralPath $f -Pattern '^<<<<<<< ' -Quiet)) { $k -replace '/', '\' }
    }
}

# conhost --headless: powershell -WindowStyle Hidden vẫn nháy cửa sổ console mỗi lần chạy (Khoa 17/11/2026 không muốn thấy).
# Chỉ -EnsureTask mới đụng tới Task Scheduler (CIM): lượt thường không phải chờ dịch vụ đó.
$act = if ($EnsureTask) { New-ScheduledTaskAction -Execute 'conhost.exe' -WorkingDirectory $Root `
    -Argument "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSCommandPath`" -Quiet" }
$old = if ($EnsureTask) { Get-ScheduledTask $TaskName -ErrorAction SilentlyContinue }
if ($old -and $old.Actions[0].Execute -ne 'conhost.exe') {
    Set-ScheduledTask -TaskName $TaskName -Action $act | Out-Null
    Say "Đã sửa tác vụ Windows '$TaskName' chạy ẩn hẳn (conhost --headless)."
}
if ($EnsureTask -and -not $old) {
    $t1 = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 15)
    $t2 = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
    $set = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
        -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
    $pri = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive
    Register-ScheduledTask -TaskName $TaskName -Action $act -Trigger $t1, $t2 -Settings $set -Principal $pri -Force | Out-Null
    Say "Đã tạo tác vụ Windows '$TaskName' (mỗi 15 phút)."
}

$mx = New-Object Threading.Mutex($false, 'Global\GenBidDieuPhoi')
if (-not $mx.WaitOne(120000)) { Say 'SUMMARY: bỏ lượt, đang có lượt đồng bộ khác'; exit 3 }
$script:state = ''
function Sync {
    New-Item -ItemType Directory -Force $Dir | Out-Null
    $renamed = New-Object System.Collections.Generic.List[string]
    if (-not (Test-Path (Join-Path $Dir '.git'))) {
        # Lần đầu trên máy này.
        G init -q | Out-Null
        G remote add origin $Url | Out-Null
        $repo = Join-Path $Root 'GenSet-Pro'
        foreach ($k in 'user.name', 'user.email') {
            if (-not (Test-Path (Join-Path $repo '.git'))) { break }
            $v = try { & git.exe -C $repo config $k } catch { $null }
            if ($v) { G config $k $v | Out-Null }
        }
        if (-not ((G config user.email) | Where-Object { $_ })) {
            G config user.name "GenBid $Me" | Out-Null; G config user.email 'genbid-bot@users.noreply.github.com' | Out-Null
        }
        G fetch -q origin $Br | Out-Null
        if (-not $LASTEXITCODE) {
            # Nhánh đã có trên GitHub: giữ bản GitHub, tệp trên máy khác thì đổi tên để gộp tay.
            foreach ($rel in @(G ls-tree -r --name-only "origin/$Br")) {
                $p = Join-Path $Dir ($rel -replace '/', '\')
                if (-not (Test-Path $p)) { continue }
                $blob = (G rev-parse "origin/${Br}:$rel") | Select-Object -Last 1
                if (((G hash-object $p) | Select-Object -Last 1) -eq $blob) { continue }
                $f = Get-Item $p
                $new = "$($f.BaseName).ban-$Me$($f.Extension)"
                Rename-Item $p $new
                $renamed.Add("$rel -> $new")
            }
            G checkout -q -f -B $Br "origin/$Br" | Out-Null
            if ($LASTEXITCODE) { throw "Không checkout được origin/$Br trong $Dir" }
        } else {
            G checkout -q -b $Br | Out-Null   # máy đầu tiên: nhánh tạo từ tệp trên máy
        }
    }
    # Đang dở một lần merge có xung đột.
    $left = @(@(Conflicted) + @(Unresolved) | Where-Object { $_ } | Sort-Object -Unique)
    if ($left.Count) { $script:state = "CÒN DẤU XUNG ĐỘT, gộp tay rồi chạy lại: $($left -join ', ')"; return }
    if (Test-Path (Join-Path $Dir '.git\MERGE_HEAD')) { G add -A | Out-Null; G commit -q --no-edit | Out-Null }

    # Tệp lớn (> 20 MB) không lên git (GitHub chặn 100 MB): ghi vào .gitignore.
    $gi = Join-Path $Dir '.gitignore'
    $ign = @(if (Test-Path $gi) { Get-Content $gi -Encoding UTF8 })
    Note "[$PID] quét tệp lớn"
    $big = @(Get-ChildItem $Dir -Recurse -File | Where-Object { $_.Length -gt 20MB -and $_.FullName -notmatch '\\\.git\\' } |
        ForEach-Object { '/' + ($_.FullName.Substring($Dir.Length + 1) -replace '\\', '/') } | Where-Object { $ign -notcontains $_ })
    if ($big.Count) { Add-Content $gi $big -Encoding UTF8; Say "Bỏ qua tệp lớn: $($big -join ', ')" }

    G add -A | Out-Null
    $changed = @(G status --porcelain | Where-Object { $_ })
    if ($changed.Count) {
        $o = G commit -q -m "Sổ điều phối: $Me $(Get-Date -Format 'dd/MM HH:mm') ($($changed.Count) tệp)"
        if ($LASTEXITCODE) { $script:state = "lỗi commit: $(($o | Select-Object -Last 1))"; return }
    }

    $pulled = 0
    for ($try = 1; $try -le 3; $try++) {
        G fetch -q origin $Br | Out-Null
        $hasRemote = -not $LASTEXITCODE
        if ($hasRemote) {
            $pulled += [int]((G rev-list --count "HEAD..origin/$Br") | Select-Object -Last 1)
            G merge -q --no-edit "origin/$Br" | Out-Null
            if ($LASTEXITCODE) {
                $c = @(G diff --name-only --diff-filter=U)
                $script:state = "XUNG ĐỘT khi gộp với máy khác, gộp tay (bỏ dấu <<<<<<< ======= >>>>>>>) rồi chạy lại: $($c -join ', ')"
                return
            }
        }
        if (-not $hasRemote -or [int]((G rev-list --count "origin/$Br..HEAD") | Select-Object -Last 1)) {
            G push -q -u origin $Br | Out-Null
            if ($LASTEXITCODE) { Start-Sleep 3; continue }   # máy khác vừa đẩy: kéo về rồi thử lại
        }
        break
    }
    if ($try -gt 3) { $script:state = 'push lỗi 3 lần (mạng? quyền GitHub?)'; return }
    $script:state = "đẩy $($changed.Count) tệp, kéo $pulled commit từ máy khác"
    if ($renamed.Count) { $script:state += "; tệp trên máy khác bản GitHub đã đổi tên, cần gộp tay: $($renamed -join '; ')" }
}
$Run.Restart()   # thời hạn cả lượt tính từ lúc giữ được khoá
try { Sync | Out-Null } catch { $script:state = "lỗi: $($_.Exception.Message)" } finally { $mx.ReleaseMutex() }
# Git bị tắt giữa chừng để lại tệp khoá: mọi lượt sau hỏng với câu lỗi lạc hướng, nên nói thẳng.
if ($script:state -match 'lỗi') {
    $locks = @(Get-ChildItem (Join-Path $Dir '.git') -Recurse -Filter '*.lock' -File -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
    if ($locks.Count) { $script:state += "; còn tệp khoá git, kiểm không còn git chạy rồi xoá: $($locks -join ', ')" }
}
Say "SUMMARY: sổ điều phối $Me - $script:state"
if ($script:state -match 'XUNG ĐỘT|DẤU XUNG|lỗi') { exit 1 }

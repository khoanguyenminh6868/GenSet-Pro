# Sync-DieuPhoi.ps1 với repo git thật trong thư mục tạm: hai "máy" dùng chung một kho trần. Chạy bản chép với tên mutex
# riêng (tác vụ thật giữ 'Global\GenBidDieuPhoi'). Chỉ Windows: script gọi git.exe và tác vụ Windows.
. (Join-Path $PSScriptRoot 'TestHelpers.ps1')

$NotWindows = [IO.Path]::DirectorySeparatorChar -ne '\'

Describe 'Sync-DieuPhoi.ps1' {
    BeforeAll {
        $global:BotTD = $TestDrive
        $dir = New-BotTemp 'dp'
        $global:Script = Join-Path $dir 'Sync-DieuPhoi.copy.ps1'
        $src = [IO.File]::ReadAllText((Join-Path $global:BotDir 'Sync-DieuPhoi.ps1'), $global:Utf8NoBom)
        [IO.File]::WriteAllText($global:Script, $src.Replace('Global\GenBidDieuPhoi', "DpTest-$([guid]::NewGuid().ToString('N'))"), (New-Object Text.UTF8Encoding $true))
        function global:New-Pair([string]$name) {
            $base = New-BotTemp "dp-$name"
            $bare = Join-Path $base 'kho thử.git'
            & git init -q --bare $bare 2>$null
            @{ Url = $bare; A = Join-Path $base 'máy A'; B = Join-Path $base 'máy B' }
        }
        function global:Sync-Dp($pair, [string]$m) {
            $out = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $global:Script -Root $pair[$m] -Url $pair.Url -Machine $m 2>&1 | ForEach-Object { "$_" }
            @{ Code = $LASTEXITCODE; Out = ($out -join "`n") }
        }
        function global:Dp($pair, [string]$m, [string]$file) { Join-Path $pair[$m] "genbid-work\dieu-phoi\$file" }
    }

    It 'máy A đẩy, máy B kéo; log ghi từng bước trước khi chạy' -Skip:$NotWindows {
        $p = New-Pair 'co-ban'
        Write-BotText (Dp $p 'A' 'so.md') "một`n"
        Assert-Eq (Sync-Dp $p 'A').Code 0
        Assert-Eq (Sync-Dp $p 'B').Code 0
        Assert-True (Test-Path (Dp $p 'B' 'so.md'))
        $log = Get-Content -Raw -Encoding UTF8 (Join-Path $p.A 'genbid-bot-logs\dieu-phoi-sync.log')
        Assert-Match $log 'git add'
        Assert-Match $log 'git push'
    }
    It 'còn index.lock: báo lỗi và chỉ ra tệp khoá' -Skip:$NotWindows {
        $p = New-Pair 'khoa'
        Write-BotText (Dp $p 'A' 'so.md') "một`n"
        Sync-Dp $p 'A' | Out-Null
        Write-BotText (Dp $p 'A' 'so.md') "hai`n"
        Write-BotText (Dp $p 'A' '.git\index.lock') ''
        $r = Sync-Dp $p 'A'
        Assert-Eq $r.Code 1
        Assert-Match $r.Out 'còn tệp khoá git.*index\.lock'
    }
    It 'xung đột ở tệp .tsv: lượt sau không commit dấu xung đột' -Skip:$NotWindows {
        $p = New-Pair 'tsv'
        Write-BotText (Dp $p 'A' 'do.tsv') "gốc`n"
        Sync-Dp $p 'A' | Out-Null; Sync-Dp $p 'B' | Out-Null
        Write-BotText (Dp $p 'A' 'do.tsv') "của A`n"; Write-BotText (Dp $p 'B' 'do.tsv') "của B`n"
        Sync-Dp $p 'A' | Out-Null
        Assert-Match (Sync-Dp $p 'B').Out 'XUNG ĐỘT'
        $again = Sync-Dp $p 'B'
        Assert-Eq $again.Code 1
        Assert-Match $again.Out 'CÒN DẤU XUNG ĐỘT.*do\.tsv'
        Write-BotText (Dp $p 'B' 'do.tsv') "của A và B`n"
        Assert-Eq (Sync-Dp $p 'B').Code 0
    }
    It 'một máy xoá, một máy sửa: dừng và báo, không tự commit' -Skip:$NotWindows {
        $p = New-Pair 'xoa'
        Write-BotText (Dp $p 'A' 'x.md') "gốc`n"
        Sync-Dp $p 'A' | Out-Null; Sync-Dp $p 'B' | Out-Null
        Remove-Item (Dp $p 'A' 'x.md'); Write-BotText (Dp $p 'B' 'x.md') "B sửa`n"
        Sync-Dp $p 'A' | Out-Null; Sync-Dp $p 'B' | Out-Null
        $again = Sync-Dp $p 'B'
        Assert-Eq $again.Code 1
        Assert-Match $again.Out 'một máy xoá, một máy sửa'
    }
}

# GenBid-Bot.ps1, Send-RunLog (Khoa 01/12/2026): mỗi lượt con ghi tóm tắt vào .genbid-bot-runs.json (30 lượt gần nhất)
# và gửi botrun/<máy> lên web qua Post-GenBidDocs.ps1 (ở đây thay bằng tệp giả chép thư mục gửi ra chỗ khác).
. (Join-Path $PSScriptRoot 'TestHelpers.ps1')

Describe 'GenBid-Bot.ps1: Send-RunLog' {
    BeforeAll {
        $global:BotTD = $TestDrive
        Import-BotFunctions 'GenBid-Bot.ps1' @('Log', 'Stamp', 'Read-Json', 'Get-RunHost', 'Send-RunLog')
        $global:OnLinux = ($PSVersionTable.Platform -eq 'Unix')
        $global:Utf8 = $global:Utf8NoBom
    }
    BeforeEach {
        $r = New-BotTemp ('runlog-' + [guid]::NewGuid().ToString('N'))
        $global:Root = $r; $global:RunsFile = "$r/.genbid-bot-runs.json"; $global:Lane = 'ai'; $global:Job = $null
        $global:LogDir = "$r/logs"; New-Item -ItemType Directory -Force $global:LogDir | Out-Null
        $global:Sent = "$r/sent"
        $global:PostDocs = "$r/fake-post.ps1"
        # Chép nội dung thư mục gửi (ghi đè lần trước): gọi nhiều lần trong một giây thì tên thư mục post-* trùng nhau.
        Write-BotText $global:PostDocs ('param([string]$Dir) $to = Join-Path "' + $global:Sent + '" botrun; New-Item -ItemType Directory -Force $to | Out-Null; Get-ChildItem (Join-Path $Dir botrun) -File | Copy-Item -Destination $to -Force; exit 0')
        $global:Endpoint = 'https://x/api/requests?kind=all&host=sandbox'
    }

    It 'ghi lượt vào tệp và gửi botrun/sandbox' {
        Send-RunLog 'ai' @('analysis:IB2600601829|2026-11-30T20:36:58Z') 0 'Phân tích IB2600601829: đã gửi'
        $j = Get-Content -Raw $global:RunsFile | ConvertFrom-Json; $runs = @($j | ForEach-Object { $_ })
        $runs.Count | Should -Be 1
        $runs[0].lane | Should -Be 'ai'
        $runs[0].summary | Should -Be 'Phân tích IB2600601829: đã gửi'
        $doc = Get-Content -Raw "$global:Sent/botrun/sandbox.json" | ConvertFrom-Json
        $doc.host | Should -Be 'sandbox'
        @($doc.runs).Count | Should -Be 1
    }

    It 'chỉ giữ 30 lượt gần nhất, cắt tóm tắt dài' {
        1..32 | ForEach-Object { Send-RunLog 'browser' @("sync:$_") 0 ('x' * 700) }
        $j = Get-Content -Raw $global:RunsFile | ConvertFrom-Json; $runs = @($j | ForEach-Object { $_ })
        $runs.Count | Should -Be 30
        $runs[0].sigs | Should -Be 'sync:3'
        $runs[-1].sigs | Should -Be 'sync:32'
        $runs[-1].summary.Length | Should -Be 603
    }

    It 'máy Windows: botrun theo tên máy' {
        $global:Endpoint = 'https://x/api/requests?kind=all'
        Use-Env @{ COMPUTERNAME = 'KHOAMINIPC' } { Send-RunLog 'config' @('config') 1 '' }
        Test-Path "$global:Sent/botrun/KHOAMINIPC.json" | Should -BeTrue
        (Get-Content -Raw $global:RunsFile | ConvertFrom-Json).code | Should -Be 1
    }
}

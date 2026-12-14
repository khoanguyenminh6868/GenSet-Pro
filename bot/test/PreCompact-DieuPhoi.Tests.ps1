# PreCompact-DieuPhoi.ps1: -Register thêm hook PreCompact (async) vào settings.json mà giữ hook sẵn có, chạy lại không thêm
# trùng; lúc là hook thì chỉ chạy Sync-DieuPhoi.ps1 trong phiên GenSet, bỏ qua phiên bot (GENBID_CLAUDE) và thư mục khác.
# Sync-DieuPhoi.ps1 là bản giả ghi một tệp đánh dấu. Ca chạy Sync gọi powershell.exe nên chỉ chạy trên Windows.
. (Join-Path $PSScriptRoot 'TestHelpers.ps1')

$NotWindows = [IO.Path]::DirectorySeparatorChar -ne '\'

Describe 'PreCompact-DieuPhoi.ps1' {
    BeforeAll {
        $global:BotTD = $TestDrive
        $global:PcScript = Join-Path $global:BotDir 'PreCompact-DieuPhoi.ps1'
        $global:PcExe = (Get-Process -Id $PID).Path
        function global:New-PcRoot([string]$name) {
            $root = New-BotTemp "pc-$name"
            $mark = Join-Path $root 'da-sync.txt'
            Write-BotText (Join-Path (Join-Path $root 'genbid-hsmt') 'Sync-DieuPhoi.ps1') "param([string]`$Root, [switch]`$Quiet)`n[IO.File]::WriteAllText('$mark', `"`$Root|`$Quiet`")`n"
            @{ Root = $root; Mark = $mark }
        }
        function global:Invoke-PcHook($r, [string]$cwd, [string]$botEnv = '') {
            $old = $env:GENBID_CLAUDE; $oldEnc = $OutputEncoding
            try {
                if ($botEnv) { $env:GENBID_CLAUDE = $botEnv } else { Remove-Item Env:GENBID_CLAUDE -ErrorAction SilentlyContinue }
                $OutputEncoding = $global:Utf8NoBom   # Claude Code gửi JSON không BOM
                $json = ConvertTo-Json @{ hook_event_name = 'PreCompact'; trigger = 'auto'; cwd = $cwd } -Compress
                $out = $json | & $global:PcExe -NoProfile -ExecutionPolicy Bypass -File $global:PcScript -Root $r.Root 2>&1 | ForEach-Object { "$_" }
                @{ Code = $LASTEXITCODE; Out = ($out -join "`n") }
            } finally { $env:GENBID_CLAUDE = $old; $OutputEncoding = $oldEnc }
        }
        function global:Invoke-PcRegister([string]$profileDir) {
            $old = $env:USERPROFILE
            try {
                $env:USERPROFILE = $profileDir
                $out = & $global:PcExe -NoProfile -ExecutionPolicy Bypass -File $global:PcScript -Register 2>&1 | ForEach-Object { "$_" }
                @{ Code = $LASTEXITCODE; Out = ($out -join "`n") }
            } finally { $env:USERPROFILE = $old }
        }
    }

    It '-Register: settings.json chưa có thì tạo, hook async gọi đúng script' {
        $p = New-BotTemp 'pc-reg-moi'
        Assert-Eq (Invoke-PcRegister $p).Code 0
        $s = Get-Content -Raw -Encoding UTF8 (Join-Path (Join-Path $p '.claude') 'settings.json') | ConvertFrom-Json
        $h = @($s.hooks.PreCompact)
        Assert-Eq $h.Count 1
        Assert-Eq $h[0].hooks[0].type 'command'
        Assert-True $h[0].hooks[0].async
        Assert-Match $h[0].hooks[0].command 'genbid-hsmt/PreCompact-DieuPhoi\.ps1'
    }
    It '-Register: giữ hook PreCompact và Stop sẵn có, chạy lại không thêm trùng' {
        $p = New-BotTemp 'pc-reg-cu'
        Write-BotJson (Join-Path (Join-Path $p '.claude') 'settings.json') ([pscustomobject]@{
            env = [pscustomobject]@{ CLAUDE_AUTOCOMPACT_PCT_OVERRIDE = '55' }
            hooks = [pscustomobject]@{
                PreCompact = @([pscustomobject]@{ matcher = 'auto'; hooks = @([pscustomobject]@{ type = 'command'; command = 'echo giu-viec-do' }) })
                Stop = @([pscustomobject]@{ hooks = @([pscustomobject]@{ type = 'command'; command = 'Test-GenBidBotGit.ps1' }) })
            } })
        Assert-Eq (Invoke-PcRegister $p).Code 0
        $r2 = Invoke-PcRegister $p
        Assert-Eq $r2.Code 0
        Assert-Match $r2.Out 'đã có'
        $s = Get-Content -Raw -Encoding UTF8 (Join-Path (Join-Path $p '.claude') 'settings.json') | ConvertFrom-Json
        $h = @($s.hooks.PreCompact)
        Assert-Eq $h.Count 2
        Assert-Eq $h[0].hooks[0].command 'echo giu-viec-do'
        Assert-Match $h[1].hooks[0].command 'PreCompact-DieuPhoi'
        Assert-Eq @($s.hooks.Stop).Count 1
        Assert-Eq $s.env.CLAUDE_AUTOCOMPACT_PCT_OVERRIDE '55'
    }
    It 'hook: phiên ngoài thư mục GenSet thì không chạy Sync' {
        $r = New-PcRoot 'ngoai'
        $x = Invoke-PcHook $r (New-BotTemp 'pc-du-an-khac')
        Assert-Eq $x.Code 0
        Assert-Null $x.Out
        Assert-False (Test-Path $r.Mark)
    }
    It 'hook: phiên claude -p của bot (GENBID_CLAUDE) thì không chạy Sync' {
        $r = New-PcRoot 'bot'
        $x = Invoke-PcHook $r $r.Root 'claude.exe'
        Assert-Eq $x.Code 0
        Assert-False (Test-Path $r.Mark)
    }
    It 'hook: phiên GenSet (cả worktree wt-*) chạy Sync -Quiet, không in gì ra stdout' -Skip:$NotWindows {
        $r = New-PcRoot 'genset'
        $x = Invoke-PcHook $r (Join-Path $r.Root 'wt-thu')
        Assert-Eq $x.Code 0
        Assert-Null $x.Out
        Assert-Eq ([IO.File]::ReadAllText($r.Mark)) "$($r.Root)|True"
    }
}

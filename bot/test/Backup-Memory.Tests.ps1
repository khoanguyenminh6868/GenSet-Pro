# Backup-GenBidBot.ps1, phần bộ nhớ Claude: gộp ba bản (máy / repo / bản gốc) theo từng tệp, không chép đè
# (Khoa 17/11/2026: hai phiên cùng sao lưu bộ nhớ trong một buổi đã chép đè mất phần của nhau hai lần).
. (Join-Path $PSScriptRoot 'TestHelpers.ps1')

Describe 'Backup-GenBidBot.ps1: Sync-MemoryFile' {
    BeforeAll {
        Import-BotFunctions '../Backup-GenBidBot.ps1' @('Get-Sha', 'Test-InGitHistory', 'Get-MainCommit', 'Copy-GitFile', 'Sync-MemoryFile')   # "/" chạy được cả trên Linux (CI)
        function global:Test-ExistsOnMain($RepoRoot, $Rel) { $null -ne $global:MemMain }
        # "Bản trên main" giả: nội dung của thư mục repo lúc tạo ca (worktree vừa tạo từ main).
        function global:Test-OnMain($RepoRoot, $Rel, $File, $Since) { $null -ne $global:MemMain -and [IO.File]::ReadAllText($File) -ceq $global:MemMain }
        $global:MemTD = $TestDrive
        # Một bộ ba thư mục mới cho mỗi ca; $null = không có tệp ở nơi đó.
        function global:New-Mem([string]$Case, $Local, $Repo, $Base) {
            $root = Join-Path $global:MemTD $Case
            $d = @{ L = Join-Path $root 'local'; G = Join-Path $root 'repo'; B = Join-Path $root 'base' }
            foreach ($k in 'L', 'G', 'B') { New-Item -ItemType Directory -Force $d[$k] | Out-Null }
            $w = { param($dir, $text) if ($null -ne $text) { [IO.File]::WriteAllText((Join-Path $dir 'm.md'), $text, $global:Utf8NoBom) } }
            & $w $d.L $Local; & $w $d.G $Repo; & $w $d.B $Base
            $global:MemMain = $Repo
            $d
        }
        function global:Read-Mem($d, [string]$k) { $p = Join-Path $d[$k] 'm.md'; if (Test-Path $p) { [IO.File]::ReadAllText($p) } else { $null } }
        function global:Run-Mem($d, [bool]$CheckOnly = $false) { Sync-MemoryFile 'm.md' $d.L $d.G $d.B '' 'bot/claude/memory/m.md' $CheckOnly }
        $global:Base3 = "dòng 1`ndòng 2`ndòng 3`ndòng 4`ndòng 5`n"
    }

    It 'máy và repo giống nhau: same, ghi bản gốc' {
        $d = New-Mem 'same' $Base3 $Base3 $null
        Assert-Eq (Run-Mem $d) 'same'
        Assert-Eq (Read-Mem $d 'B') $Base3
    }
    It 'chỉ máy sửa: push, repo nhận bản của máy; bản gốc giữ nguyên vì bản mới chưa lên main' {
        $new = $Base3 + "dòng máy thêm`n"
        $d = New-Mem 'push' $new $Base3 $Base3
        Assert-Eq (Run-Mem $d) 'push'
        Assert-Eq (Read-Mem $d 'G') $new; Assert-Eq (Read-Mem $d 'B') $Base3
    }
    It 'chỉ git mới hơn (máy còn bản gốc): pull, KHÔNG chép bản cũ của máy đè lên repo' {
        $new = $Base3 + "dòng máy khác vừa đẩy`n"
        $d = New-Mem 'pull' $Base3 $new $Base3
        Assert-Eq (Run-Mem $d) 'pull'
        Assert-Eq (Read-Mem $d 'G') $new; Assert-Eq (Read-Mem $d 'L') $new; Assert-Eq (Read-Mem $d 'B') $new
    }
    It 'cả hai cùng sửa ở hai chỗ khác nhau: merge, cả hai nơi có phần của cả hai (ca 17/11)' {
        $local = "dòng 1 (máy sửa)`ndòng 2`ndòng 3`ndòng 4`ndòng 5`n"
        $repo = "dòng 1`ndòng 2`ndòng 3`ndòng 4`ndòng 5 (máy khác sửa)`n"
        $d = New-Mem 'merge' $local $repo $Base3
        Assert-Eq (Run-Mem $d) 'merge'
        $want = "dòng 1 (máy sửa)`ndòng 2`ndòng 3`ndòng 4`ndòng 5 (máy khác sửa)`n"
        Assert-Eq (Read-Mem $d 'L') $want; Assert-Eq (Read-Mem $d 'G') $want
        Assert-Eq (Read-Mem $d 'B') $repo 'bản gốc là phần đã trên main, không phải bản gộp'
    }
    It 'cả hai cùng sửa một dòng: conflict, không ghi đè bên nào' {
        $local = "dòng 1`ndòng 2`ndòng 3 (máy)`ndòng 4`ndòng 5`n"; $repo = "dòng 1`ndòng 2`ndòng 3 (git)`ndòng 4`ndòng 5`n"
        $d = New-Mem 'conflict' $local $repo $Base3
        Assert-Eq (Run-Mem $d) 'conflict'
        Assert-Eq (Read-Mem $d 'L') $local; Assert-Eq (Read-Mem $d 'G') $repo; Assert-Eq (Read-Mem $d 'B') $Base3
    }
    It 'chưa có bản gốc, hai bên khác nhau, bản máy không có trong lịch sử git: conflict (không đoán bên nào mới)' {
        $d = New-Mem 'nobase' ($Base3 + "máy`n") ($Base3 + "git`n") $null
        Assert-Eq (Run-Mem $d) 'conflict'
        Assert-Eq (Read-Mem $d 'G') ($Base3 + "git`n")
    }
    It 'tệp mới: chỉ có trên máy thì push, chỉ có trên git (chưa có bản gốc) thì pull' {
        $d = New-Mem 'newlocal' 'mới trên máy' $null $null
        Assert-Eq (Run-Mem $d) 'push'; Assert-Eq (Read-Mem $d 'G') 'mới trên máy'
        $e = New-Mem 'newgit' $null 'mới trên git' $null
        Assert-Eq (Run-Mem $e) 'pull'; Assert-Eq (Read-Mem $e 'L') 'mới trên git'
    }
    It 'xoá: máy xoá tệp chưa ai sửa thì xoá trong repo; git xoá tệp máy chưa sửa thì xoá trên máy; một bên xoá một bên sửa là conflict' {
        $d = New-Mem 'dellocal' $null $Base3 $Base3
        Assert-Eq (Run-Mem $d) 'push'; Assert-Eq (Read-Mem $d 'G') $null
        $e = New-Mem 'delgit' $Base3 $null $Base3
        Assert-Eq (Run-Mem $e) 'pull'; Assert-Eq (Read-Mem $e 'L') $null
        $f = New-Mem 'delvsedit' $null ($Base3 + "git sửa`n") $Base3
        Assert-Eq (Run-Mem $f) 'conflict'; Assert-Eq (Read-Mem $f 'G') ($Base3 + "git sửa`n")
    }
    It '-Check: báo đúng việc sẽ làm nhưng không ghi gì' {
        $new = $Base3 + "dòng máy khác vừa đẩy`n"
        $d = New-Mem 'check' $Base3 $new $Base3
        Assert-Eq (Run-Mem $d $true) 'pull'
        Assert-Eq (Read-Mem $d 'L') $Base3; Assert-Eq (Read-Mem $d 'B') $Base3
    }
}

# Kịch bản nhiều lượt với repo git thật: origin/main là một ref, "worktree mới" là chép lại tệp trên main, "merge PR" là
# commit bản trong worktree rồi dời origin/main.
Describe 'Backup-GenBidBot.ps1: bản gốc chỉ theo origin/main' {
    BeforeAll {
        Import-BotFunctions '../Backup-GenBidBot.ps1' @('Get-Sha', 'Test-InGitHistory', 'Get-MainCommit', 'Test-ExistsOnMain', 'Copy-GitFile', 'Test-OnMain', 'Sync-MemoryFile')
        $global:MemTD = $TestDrive
        function global:git-t { & git -C $global:R -c user.name=t -c user.email=t@t.invalid -c core.autocrlf=false @args 2>$null | Out-Null }
        function global:Set-Mem([string]$dir, [string]$text) { [IO.File]::WriteAllText((Join-Path $dir 'm.md'), $text, $global:Utf8NoBom) }
        function global:Get-Mem([string]$dir) { [IO.File]::ReadAllText((Join-Path $dir 'm.md')) }
        function global:Merge-Pr([string]$text) { Set-Mem $global:G $text; git-t add -A; git-t commit -q -m pr; git-t update-ref refs/remotes/origin/main HEAD }
        function global:New-Worktree { git-t checkout -q -f refs/remotes/origin/main -- bot }
        function global:Sync-T { Sync-MemoryFile 'm.md' $global:L $global:G $global:B $global:R 'bot/claude/memory/m.md' $false }
        function global:New-Case([string]$name) {
            $root = Join-Path $global:MemTD $name
            $global:R = Join-Path $root 'repo'; $global:L = Join-Path $root 'local'; $global:B = Join-Path $root 'base'
            $global:G = Join-Path $global:R 'bot/claude/memory'
            foreach ($d in $global:G, $global:L, $global:B) { New-Item -ItemType Directory -Force $d | Out-Null }
            git-t init -q
            git-t config core.autocrlf false   # ghi vào repo thử: Copy-GitFile đọc cấu hình của repo, như trên máy thật
            Merge-Pr "v0`n"; Set-Mem $global:L "v0`n"; Set-Mem $global:B "v0`n"
        }
    }

    It 'PR chưa merge, phiên khác chạy Backup trong worktree mới: bản trên máy không bị bản cũ đè' {
        New-Case 'chua-merge'
        Set-Mem $L "v1`n"
        Assert-Eq (Sync-T) 'push'
        New-Worktree
        Assert-Eq (Sync-T) 'push'
        Assert-Eq (Get-Mem $L) "v1`n"; Assert-Eq (Get-Mem $G) "v1`n"; Assert-Eq (Get-Mem $B) "v0`n"
    }
    It 'PR đã merge: lượt sau ghi bản gốc' {
        New-Case 'da-merge'
        Set-Mem $L "v1`n"; Assert-Eq (Sync-T) 'push'
        Merge-Pr "v1`n"
        Assert-Eq (Sync-T) 'same'
        Assert-Eq (Get-Mem $B) "v1`n"
    }
    It 'PR merge rồi máy khác sửa tiếp trên main, máy chưa chạy lại: kéo bản mới, không xung đột' {
        New-Case 'main-di-tiep'
        Set-Mem $L "v1`n"; Assert-Eq (Sync-T) 'push'
        Merge-Pr "v1`n"; Merge-Pr "v2 máy khác`n"
        Assert-Eq (Sync-T) 'pull'
        Assert-Eq (Get-Mem $L) "v2 máy khác`n"
    }
    It 'gộp tay xong, worktree mới trước khi PR merge: không xung đột lại' {
        New-Case 'gop-tay'
        Merge-Pr "v0`ncủa git`n"; Set-Mem $L "v0`ncủa máy`n"
        Assert-Eq (Sync-T) 'conflict'
        $both = "v0`ncủa git`ncủa máy`n"
        Set-Mem $L $both; Set-Mem $G $both
        Assert-Eq (Sync-T) 'same'
        New-Worktree
        Assert-Eq (Sync-T) 'push'
        Assert-Eq (Get-Mem $L) $both; Assert-Eq (Get-Mem $G) $both
    }
    It 'mục chờ kiểu cũ (ghi đỉnh origin/main, không đuôi -mb): không làm bản gốc, phần của git còn nguyên' {
        New-Case 'muc-cu'
        # Máy gửi v0 + Y; lúc đó origin/main đã có thêm X (phiên khác fetch) nhưng bản gửi không gồm X.
        Merge-Pr "X`nv0`n"
        Set-Mem $L "v0`nY`n"
        $tip = (& git -C $R rev-parse refs/remotes/origin/main)
        $pend = Join-Path $B '.pushed/m.md'; New-Item -ItemType Directory -Force $pend | Out-Null
        Copy-Item (Join-Path $L 'm.md') (Join-Path $pend "0000000000000000001-$tip")
        New-Worktree
        Assert-Ne (Sync-T) 'push'
        Assert-Match (Get-Mem $G) 'X'
    }
    It 'xoá rồi chạy lại cùng worktree, PR chưa merge: tệp không bị kéo về lại' {
        New-Case 'xoa-chay-lai'
        Remove-Item (Join-Path $L 'm.md')
        Assert-Eq (Sync-T) 'push'
        Assert-Eq (Sync-T) 'same'
        New-Worktree
        Assert-Eq (Sync-T) 'push'
        Assert-False (Test-Path (Join-Path $L 'm.md'))
    }
    It 'sửa tiếp khi PR trước chưa merge (cùng worktree): vẫn push, không xung đột' {
        New-Case 'sua-tiep'
        Set-Mem $L "v1`n"; Assert-Eq (Sync-T) 'push'
        Set-Mem $L "v1b`n"; Assert-Eq (Sync-T) 'push'
        Assert-Eq (Get-Mem $G) "v1b`n"; Assert-Eq (Get-Mem $B) "v0`n"
    }
}

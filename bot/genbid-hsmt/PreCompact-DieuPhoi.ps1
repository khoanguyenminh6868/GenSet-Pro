<#
Hook PreCompact của Claude Code (Khoa 14/12/2026: "làm precompact thôi"): ngay trước khi phiên GenSet compact (tay
/compact hay tự động ở ngưỡng), đẩy sổ điều phối lên GitHub bằng Sync-DieuPhoi.ps1 -Quiet.

Cài với "async": true: chạy nền, KHÔNG làm compact phải chờ (Sync có thể chờ khoá 2 phút rồi chạy tới 8 phút) và KHÔNG
chặn compact (chặn auto-compact khi context đã đầy thì phiên kẹt). Hook không bắt Claude ghi được gì: chỉ đẩy phần đã ghi
xuống đĩa. Không in gì ra stdout: stdout của PreCompact thành lời dặn cho bản tóm tắt.

Bỏ qua: phiên ngoài C:\Projects\GenSet Pro, và phiên claude -p của bot (GenBid-Bot.ps1 đặt GENBID_CLAUDE trước khi gọi;
tác vụ "GenBid DieuPhoi Sync" 15 phút đã lo sổ, lượt bot không cần thêm tiến trình git).

  ... -Register   # thêm hook vào ~\.claude\settings.json nếu chưa có (Install-GenBidBot.ps1, Update-GenBidBot.ps1 gọi)
#>
param([switch]$Register, [string]$Root = 'C:\Projects\GenSet Pro')
$ErrorActionPreference = 'Stop'
$Kit = [IO.Path]::Combine($Root, 'genbid-hsmt')   # không Join-Path: nó đòi ổ C: phải có (test chạy cả trên Linux)

if ($Register) {
    $sf = Join-Path (Join-Path $env:USERPROFILE '.claude') 'settings.json'
    $raw = if (Test-Path $sf) { Get-Content $sf -Raw -Encoding UTF8 } else { '' }
    $s = if ("$raw".Trim()) { $raw | ConvertFrom-Json } else { New-Object psobject }
    if ((ConvertTo-Json $s -Depth 20) -match 'PreCompact-DieuPhoi') { Write-Host 'Hook PreCompact sổ điều phối: đã có.'; exit 0 }
    # Giữ nguyên các hook PreCompact sẵn có (vd. hook nhắc tóm tắt giữ đủ việc dở), chỉ thêm một mục.
    $hook = [pscustomobject]@{ hooks = @([pscustomobject]@{ type = 'command'; async = $true
        command = "powershell -NoProfile -ExecutionPolicy Bypass -File `"$($Kit -replace '\\','/')/PreCompact-DieuPhoi.ps1`"" }) }
    if (-not $s.hooks) { $s | Add-Member -Force hooks (New-Object psobject) }
    $s.hooks | Add-Member -Force PreCompact (@($s.hooks.PreCompact | Where-Object { $_ }) + $hook)
    New-Item -ItemType Directory -Force (Split-Path $sf) | Out-Null
    [IO.File]::WriteAllText($sf, (ConvertTo-Json $s -Depth 20), (New-Object Text.UTF8Encoding $false))
    Write-Host "Đã thêm hook PreCompact sổ điều phối vào $sf (phiên Claude đang mở cần mở lại mới nhận)."
    exit 0
}

$in = $null
try { $in = [Console]::In.ReadToEnd() | ConvertFrom-Json } catch {}
if ($env:GENBID_CLAUDE) { exit 0 }
if (-not ($in -and "$($in.cwd)" -like "$Root*")) { exit 0 }
$sync = Join-Path $Kit 'Sync-DieuPhoi.ps1'
if (-not (Test-Path $sync)) { exit 0 }
# Kết quả ở genbid-bot-logs\dieu-phoi-sync.log; xung đột thì lượt Sync sau (tác vụ hay chạy tay) báo lại.
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $sync -Root $Root -Quiet *> $null
exit 0

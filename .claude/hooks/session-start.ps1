[Console]::OutputEncoding = [Text.Encoding]::UTF8
try {
    $source = ''
    try {
        if ([Console]::IsInputRedirected) {
            $raw = [Console]::In.ReadToEnd()
            if (-not [string]::IsNullOrWhiteSpace($raw)) { $source = [string](($raw | ConvertFrom-Json).source) }
        }
    } catch { }
    $branch = (git rev-parse --abbrev-ref HEAD 2>$null)
    $count = (git status --short 2>$null | Measure-Object).Count
    Write-Output "[세션 시작] 브랜치 $branch · 미커밋 ${count}개"
    Write-Output '최근 커밋:'
    git log --oneline -3 2>$null | ForEach-Object { Write-Output "  $_" }

    $conn = Get-NetTCPConnection -LocalPort 4321 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($conn) {
        $procId = $conn.OwningProcess
        $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$procId" -ErrorAction SilentlyContinue).CommandLine
        if (-not [string]::IsNullOrWhiteSpace($cmd)) {
            if ($cmd.Length -gt 120) { $cmd = $cmd.Substring(0, 120) }
            Write-Output "⚠ 4321 사용 중: PID $procId $cmd"
            Write-Output '  e2e는 E2E_PORT=4400으로 돌리세요.'
        } else {
            Write-Output "⚠ 4321 사용 중: PID $procId (명령줄 확인 불가)"
            Write-Output '  e2e는 E2E_PORT=4400으로 돌리세요.'
        }
    }

    $goal = $null
    $handoff = Join-Path (Get-Location) '.claude/handoff.md'
    if (Test-Path $handoff) {
        $lines = @(Get-Content $handoff -Encoding UTF8)
        $text = ($lines -join '').Trim()
        if ($text.Length -gt 0) {
            Write-Output '[인계 메모]'
            $lines | Select-Object -First 6 | ForEach-Object { Write-Output $_ }
            if ($lines.Count -gt 6) { Write-Output '(이하 생략: .claude/handoff.md)' }
            $g = $lines | Where-Object { $_ -match '^목표:\s*(.+)$' } | Select-Object -First 1
            if ($g) { $goal = ($g -replace '^목표:\s*', '').Trim() }
        }
    }
    if (-not $goal) { $goal = '새 작업 대기' }
    if ($source -ne 'compact') { & (Join-Path $PSScriptRoot 'set-title.ps1') -Summary $goal }
} catch { }
exit 0

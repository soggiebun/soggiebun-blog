param([string]$Summary)
[Console]::OutputEncoding = [Text.Encoding]::UTF8
try {
    if ([string]::IsNullOrWhiteSpace($Summary)) { $Summary = '새 작업 대기' }
    $Summary = $Summary.Trim()
    if ($Summary.Length -gt 25) { $Summary = $Summary.Substring(0, 25) + '…' }
    $title = "조정자 : $Summary"
    if (-not (Get-Command orca -ErrorAction SilentlyContinue)) { exit 0 }
    if ($env:ORCA_TERMINAL_HANDLE) {
        orca terminal rename --terminal $env:ORCA_TERMINAL_HANDLE --title $title --json | Out-Null
    } else {
        orca chat rename --name $title --json | Out-Null
    }
} catch { }
exit 0

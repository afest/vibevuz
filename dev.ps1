# VibeVuz — сайт локально. Запускается двойным щелчком по dev.bat.
# Первый запуск ставит зависимости, потом поднимает сайт и сам открывает его в браузере.
# Адрес — по IP компьютера в домашней сети, а не localhost: такие адреса VPN пропускает напрямую.
# Окно не закрывать, пока смотришь сайт. Остановить — Ctrl+C или закрыть окно.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$port = 4330
$Host.UI.RawUI.WindowTitle = "VibeVuz — сайт на порту $port"

if (-not (Test-Path 'node_modules')) {
    Write-Host 'Первый запуск: ставлю зависимости, это минута-две...'
    npm install --no-fund --no-audit
}

$ranges = '^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)'
$gw = @((Get-NetIPConfiguration -ErrorAction SilentlyContinue | Where-Object { $_.IPv4DefaultGateway }).InterfaceIndex)
$cands = @(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -match $ranges })
$ip = ($cands | Where-Object { $gw -contains $_.InterfaceIndex } | Select-Object -First 1).IPAddress
if (-not $ip) { $ip = '127.0.0.1' }
$url = "http://${ip}:${port}/"

Write-Host ''
Write-Host "  Сайт поднимается: $url"
Write-Host '  Браузер откроется сам, когда сайт ответит. Это окно не закрывай.'
Write-Host ''

# фоновое ожидание: как только сайт ответил — открыть браузер
Start-Job -ArgumentList $url -ScriptBlock {
    param($u)
    for ($i = 0; $i -lt 90; $i++) {
        try { Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 2 | Out-Null; Start-Process $u; return } catch { Start-Sleep -Milliseconds 700 }
    }
    Start-Process $u
} | Out-Null

npm run dev -- --port $port --host
Write-Host ''
Write-Host 'Сайт остановлен. Нажми любую клавишу, чтобы закрыть окно.'
[void][System.Console]::ReadKey($true)

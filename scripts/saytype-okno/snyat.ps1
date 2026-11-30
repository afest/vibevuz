# Window shots of SayType for the /saytype/ page carousel (T-845). Run when the program window changed.
# Starts SayType from source (1-Projects/iwhisper/code) in a temp profile with made-up data:
# no window on screen, no sound, CPU only, hotkeys stay with the running SayType. About a minute.
# Window size = the size the program opens with (760 x 780).
# Result: public/saytype/okno-1..5.webp (order and captions - src/content/продукты/saytype.md, field shots), then npm run build.
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$site = Split-Path -Parent (Split-Path -Parent $here)
$code = 'D:\Vault\1-Projects\iwhisper\code'
$py = 'C:\Users\1\AppData\Local\Programs\Python\Python312\python.exe'
$tmp = Join-Path $env:TEMP 'saytype-okno'
& $py "$here\make_demo_profile.py" "$tmp\demo"
$env:PYTHONPATH = "$code\src"; $env:SAYTYPE_PROFILE_DIR = "$tmp\demo\profile"; $env:SAYTYPE_INSTANCE = 'shots'
$env:SAYTYPE_UI = 'v5'; $env:CUDA_VISIBLE_DEVICES = '-1'; $env:QT_QPA_PLATFORM = 'offscreen'; $env:QT_QPA_FONTDIR = 'C:/Windows/Fonts'
$env:SAYTYPE_BENCH = "$here\shots_site.py"; $env:SITE_SHOTS_OUT = "$tmp\out"
$p = Start-Process -FilePath $py -ArgumentList '-m', 'saytype' -WorkingDirectory $tmp -PassThru -NoNewWindow -RedirectStandardOutput "$tmp\app.log" -RedirectStandardError "$tmp\app.err.log"
if (-not $p.WaitForExit(240000)) { throw "SayType did not finish in 4 min, log: $tmp\app.log" }
New-Item -ItemType Directory -Force "$site\public\saytype" | Out-Null
# slide order: okno-1 dictations, okno-2 recording, okno-3 calls, okno-4 models, okno-5 recognition settings
$map = [ordered]@{ 'okno-1' = 'home'; 'okno-2' = 'home-recording'; 'okno-3' = 'calls'; 'okno-4' = 'models'; 'okno-5' = 'settings-recognition' }
foreach ($k in $map.Keys) {
    $src = "$tmp\out\$($map[$k]).png"
    if (-not (Test-Path $src)) { throw "no shot: $src (log: $tmp\app.log)" }
    & ffmpeg -v error -y -i $src -c:v libwebp -quality 88 "$site\public\saytype\$k.webp"
}
# temp profile holds a 1.5 GB copy of the model - remove it
Remove-Item -LiteralPath "$tmp\demo" -Recurse -Force
Write-Output "ok: $site\public\saytype\okno-1..5.webp (other screens: $tmp\out)"

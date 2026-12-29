# Downloads everything Tadashi needs from the official pages.
# Safe to run again: finished files are skipped and half-finished ones continue.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

function Ask($q) { (Read-Host "$q (y/n)") -match '^\s*y' }

# Get one file, then check it is complete ($bytes) and unchanged ($sha)
function Get-It($url, $out, $bytes, $sha) {
  $name = Split-Path $out -Leaf
  if (Test-Path $out) {
    if (-not $bytes -or (Get-Item $out).Length -eq $bytes) { Write-Host "  Already have $name"; return }
    Remove-Item $out
  }
  New-Item (Split-Path $out -Parent) -ItemType Directory -Force | Out-Null
  $part = "$out.part"
  if (-not ($bytes -and (Test-Path $part) -and (Get-Item $part).Length -eq $bytes)) {
    Write-Host "  Getting $name"
    curl.exe -fL --retry 5 --retry-delay 3 -C - --progress-bar -o $part $url
    if ($LASTEXITCODE -ne 0) { throw "The download of $name stopped. Check your internet and run Setup again." }
  }
  $size = (Get-Item $part).Length
  $bad = ($bytes -and $size -ne $bytes) -or ($sha -and (Get-FileHash $part -Algorithm SHA256).Hash -ne $sha)
  if ($bad) { Remove-Item $part; throw "$name did not download correctly. Run Setup again. If it keeps failing, the file may have changed online." }
  Move-Item $part $out
}

try {
  Write-Host "`n  TADASHI SETUP`n"
  if (-not [Environment]::Is64BitOperatingSystem) { throw 'Tadashi needs 64-bit Windows 10 or 11.' }
  $ram = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
  Write-Host "  Memory: $ram GB"
  if ($ram -lt 12) { Write-Host '  Warning: 16 GB is recommended. Tadashi may be very slow or close by himself.' -ForegroundColor Yellow }

  $smart  = Ask "`n  Add the smarter but slower brain? (4.7 GB more, not possible on FAT32 drives)"
  $vision = Ask '  Add photo and video reading? (3.3 GB more)'
  $need = 4; if ($smart) { $need += 5 }; if ($vision) { $need += 4 }
  $free = [math]::Floor((New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($root))).AvailableFreeSpace / 1GB)
  if ($free -lt $need) { Write-Host "  This drive has $free GB free. A full setup needs about $need GB." -ForegroundColor Yellow
    if (-not (Ask '  Continue anyway?')) { exit } }

  New-Item user -ItemType Directory -Force | Out-Null
  if (-not (Test-Path 'user\about.js')) {
    $name = ((Read-Host '  What should Tadashi call you?') -replace '[^\p{L}\p{N} .\-]', '').Trim()
    $who = if ($name) { "- My name is $name." } else { '- (add your name here)' }
    $about = @"
// What Tadashi knows about you. Edit the text between the `` marks, then restart him.
// This file stays on your drive. Don't put passwords in it.
window.USER_NAME = "$name";
window.PERSONALITY = ``You are Tadashi, my personal assistant, calm, loyal and a little witty.
Keep answers short and natural, since they are read out loud. If you don't know something, say so. Tell me if my idea has a problem.
About me:
$who
``;
"@
    [IO.File]::WriteAllText("$root\user\about.js", $about, (New-Object Text.UTF8Encoding $false))
  }

  Write-Host "`n  Downloading. This can take a while, and you can leave it running.`n"
  Get-It 'https://github.com/LostRuins/koboldcpp/releases/latest/download/koboldcpp-nocuda.exe' "$root\runtime\koboldcpp.exe"
  if (-not (Test-Path "$root\runtime\electron\electron.exe")) {
    $zip = "$root\runtime\electron.zip"
    Get-It 'https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-win32-x64.zip' $zip 158598101 '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'
    Write-Host '  Unpacking the app window'
    Expand-Archive $zip "$root\runtime\electron" -Force
    Remove-Item $zip
  }

  $hf = 'https://huggingface.co'
  Get-It "$hf/koboldcpp/whisper/resolve/main/whisper-small-q5_1.bin" "$root\models\whisper-small-q5_1.bin" 190085487
  Get-It "$hf/koboldcpp/tts/resolve/main/Kokoro_no_espeak_Q4.gguf" "$root\models\Kokoro_no_espeak_Q4.gguf" 198096736
  Get-It "$hf/bartowski/Qwen_Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf" "$root\models\Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf" 2497280736
  if ($smart) { Get-It "$hf/bartowski/Qwen2.5-7B-Instruct-GGUF/resolve/main/Qwen2.5-7B-Instruct-Q4_K_M.gguf" "$root\models\Qwen2.5-7B-Instruct-Q4_K_M.gguf" 4683074240 }
  if ($vision) {
    $vl = "$hf/bartowski/Qwen_Qwen3-VL-4B-Instruct-GGUF/resolve/main"
    Get-It "$vl/Qwen_Qwen3-VL-4B-Instruct-Q4_K_M.gguf" "$root\models\Qwen_Qwen3-VL-4B-Instruct-Q4_K_M.gguf" 2497281952
    Get-It "$vl/mmproj-Qwen_Qwen3-VL-4B-Instruct-f16.gguf" "$root\models\mmproj-Qwen_Qwen3-VL-4B-Instruct-f16.gguf" 836180256
  }

  $npm = 'https://cdn.jsdelivr.net/npm'
  $v = "$root\app\vendor"
  Get-It "$npm/pdfjs-dist@3.11.174/build/pdf.min.js" "$v\pdf.min.js" 320004 '5b5799e6f8c680663207ac5b42ee14eed2a406fa7af48f50c154f0c0b1566946'
  Get-It "$npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js" "$v\pdf.worker.min.js" 1087212 'feabdf309770ed24bba31a5467836cdc8cf639c705af27d52b585b041bb8527b'
  Get-It "$npm/mammoth@1.8.0/mammoth.browser.min.js" "$v\mammoth.min.js" 642194 'deb07bf230d1cb3e190bc5adc6743f35c6531b6571d1e5469b24f452a7f0f4ab'
  $hands = [ordered]@{
    'hands.js' = @(45581, 'a68b21c9553d614384f7f459622e46e02e3c9cfdf7392915a2fa1d615e338473')
    'hands.binarypb' = @(550, 'ab76c4215fca99cc2db1b5885cb8398d210e59ebe685245f72e692b4b58421e4')
    'hand_landmark_lite.tflite' = @(2071408, 'd7fde8ac11f8ce03f8663775bfc323f4fc9f2a38062b4f4efa142874ef5b2a48')
    'hands_solution_packed_assets_loader.js' = @(8327, 'd05c073a62a0c8d2d21c18bc8f158424ece0078ea00a636e9527083b10ca1e17')
    'hands_solution_packed_assets.data' = @(4326731, 'bdce7b66bfc5b39ba86a47775c98e0b186fe73f8308c2279f852af4c89ffdf42')
    'hands_solution_simd_wasm_bin.js' = @(276479, '7720172e0775636e64955fb1091958c8294e01aa100c3272b59b2a543c028cb5')
    'hands_solution_simd_wasm_bin.wasm' = @(6026259, '78ef7eb86ebc6424ac06b13f89b9a1fc01ff35e07520e37de98887cf88c06653')
    'hands_solution_wasm_bin.js' = @(276474, '2e1faa9965a87f496316e85731c41bde1d9b07dd448f6cd30f5c2262bcd35e29')
    'hands_solution_wasm_bin.wasm' = @(5917209, '4e70eaf8063e0e9ac10e682d9d6b55c08d0788f0a8d49925e2e484636526e157')
  }
  foreach ($f in $hands.Keys) { Get-It "$npm/@mediapipe/hands@0.4.1675469240/$f" "$v\hands\$f" $hands[$f][0] $hands[$f][1] }
  Set-Content "$v\hands\hands_solution_simd_wasm_bin.data" $null   # this one is meant to be empty

  Write-Host "`n  Computer commands let Tadashi open apps, type and click on this PC when you ask."
  if (Ask '  Turn them on? (you can change this later)') { Set-Content user\commands.on 'on' }
  elseif (Test-Path user\commands.on) { Remove-Item user\commands.on }

  Write-Host "`n  All done! Double-click Start to meet Tadashi.`n" -ForegroundColor Green
} catch { Write-Host "`n  Setup stopped: $($_.Exception.Message)`n" -ForegroundColor Red }
Read-Host '  Press Enter to close'

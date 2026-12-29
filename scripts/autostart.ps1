# Makes THIS PC start Tadashi when this drive is plugged in, or turns that off again
$root = Split-Path $PSScriptRoot -Parent
$boot = "$([Environment]::GetFolderPath('Startup'))\Tadashi.cmd"
$drive = (Split-Path $root -Qualifier)
$serial = (Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='$drive'").VolumeSerialNumber
$folder = (Split-Path $root -NoQualifier).Replace("'", "''")
$home2 = "$env:LOCALAPPDATA\Tadashi"
New-Item $home2 -ItemType Directory -Force | Out-Null
# stop any older watcher so only one is running
Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object CommandLine -like '*Tadashi\watch.ps1*' |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
if (Test-Path $boot) {
  Remove-Item $boot
  Remove-Item $home2 -Recurse -Force
  Read-Host 'Auto-start is now OFF. Press Enter to close'; exit
}
@"
`$log = "$home2\log.txt"
function Note(`$t) { "`$(Get-Date -Format T)  `$t" | Add-Content `$log }
Set-Content `$log 'Watcher started'
`$was = `$false
while (`$true) {
  try {
    `$d = Get-CimInstance Win32_LogicalDisk | Where-Object VolumeSerialNumber -eq '$serial' | Select-Object -First 1
    `$dir = if (`$d) { `$d.DeviceID + '$folder' }
    `$here = [bool]`$dir -and (Test-Path "`$dir\Start.bat")
    if (`$here -ne `$was) { Note "Drive here: `$here `$dir" }
    if (`$here -and -not `$was) {
      Start-Process cmd.exe -ArgumentList '/c Start.bat' -WorkingDirectory `$dir -WindowStyle Minimized
      Note 'Ran Start.bat'
    }
    `$was = `$here
  } catch { Note "Error: `$_" }
  Start-Sleep 3
}
"@ | Set-Content "$home2\watch.ps1"
Set-Content $boot "start `"`" /min powershell -NoProfile -WindowStyle Minimized -ExecutionPolicy Bypass -File `"$home2\watch.ps1`""
Start-Process $boot
Start-Sleep 8
Write-Host "Watcher log:"
Get-Content "$home2\log.txt"
Write-Host "Auto-start is now ON. Leave the small PowerShell window running. Run this again to turn it off."
Read-Host "Press Enter to close"

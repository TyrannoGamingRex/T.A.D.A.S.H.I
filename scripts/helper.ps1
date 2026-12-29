# Tadashi's helper: only does the actions listed here
Add-Type -AssemblyName System.Windows.Forms, UIAutomationClient, UIAutomationTypes
Add-Type 'using System; using System.Runtime.InteropServices; using System.Text; public class W {
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint id);
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
 [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
 [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, int d, int e);
 [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, int e); }'
$key = [guid]::NewGuid().ToString()
$folders = @{ files='explorer.exe'; downloads="$env:USERPROFILE\Downloads"; desktop=[Environment]::GetFolderPath('Desktop')
  documents=[Environment]::GetFolderPath('MyDocuments'); pictures=[Environment]::GetFolderPath('MyPictures')
  music=[Environment]::GetFolderPath('MyMusic'); videos=[Environment]::GetFolderPath('MyVideos') }
$sites = @{ youtube='youtube.com'; gmail='mail.google.com'; email='mail.google.com'; 'google drive'='drive.google.com'; drive='drive.google.com'
  calendar='calendar.google.com'; maps='maps.google.com'; netflix='netflix.com'; twitch='twitch.tv'; reddit='reddit.com'; github='github.com' }
$safe = '.txt','.md','.pdf','.docx','.pptx','.xlsx','.csv','.png','.jpg','.jpeg','.mp3','.mp4'
function Esc($s) { [uri]::EscapeDataString($s) }
function Tap([byte[]]$codes) { foreach($k in $codes){[W]::keybd_event($k,0,0,0)}; foreach($k in $codes){[W]::keybd_event($k,0,2,0)} }
# Go back to the window you were using before Tadashi
function Target {
  $t = New-Object Text.StringBuilder 256
  [void][W]::GetWindowText([W]::GetForegroundWindow(), $t, 256)
  if ("$t" -like '*Tadashi*') { Tap 18,9; Start-Sleep -Milliseconds 600 }
  $id = 0; [void][W]::GetWindowThreadProcessId([W]::GetForegroundWindow(), [ref]$id)
  # never type or click in a command window
  if ((Get-Process -Id $id).ProcessName -match 'cmd|powershell|pwsh|WindowsTerminal|conhost') { throw 'terminal' }
}
function OpenIt($n) {
  if ($folders[$n]) { Start-Process $folders[$n]; return "Opening $n." }
  if ($sites[$n]) { Start-Process "https://$($sites[$n])"; return "Opening $n." }
  $all = Get-StartApps
  $app = @($all | Where-Object Name -eq $n) + @($all | Where-Object { $_.Name.ToLower().StartsWith($n) }) + @($all | Where-Object { $_.Name.ToLower().Contains($n) }) | Select-Object -First 1
  if ($app) { Start-Process "shell:AppsFolder\$($app.AppID)"; "Opening $($app.Name)." } else { "I couldn't find an app called $n." }
}
function ClickIt($n) {
  if ($n -match 'delete|remove|buy|pay|order|purchase|send|submit|uninstall|format') { return "That one you should click yourself." }
  Target
  $root = [Windows.Automation.AutomationElement]::FromHandle([W]::GetForegroundWindow())
  $items = $root.FindAll('Descendants', [Windows.Automation.Condition]::TrueCondition) | Where-Object { -not $_.Current.IsOffscreen -and $_.Current.Name }
  $hit = @($items | Where-Object { $_.Current.Name -eq $n }) + @($items | Where-Object { $_.Current.Name.ToLower().Contains($n) }) | Select-Object -First 1
  if (-not $hit) { return "I don't see $n." }
  if ($hit.Current.Name -match 'delete|buy now|pay|purchase|place order|^send') { return "That one you should click yourself." }
  $r = $hit.Current.BoundingRectangle
  [void][W]::SetCursorPos([int]($r.X + $r.Width/2), [int]($r.Y + $r.Height/2))
  [W]::mouse_event(2,0,0,0,0); [W]::mouse_event(4,0,0,0,0)
  "Clicked $n."
}
$keys = @{ 'press enter'=@(13); 'press escape'=@(27); 'press tab'=@(9); 'copy'=@(17,67); 'paste'=@(17,86); 'undo'=@(17,90); 'save'=@(17,83); 'select all'=@(17,65)
  'new tab'=@(17,84); 'close tab'=@(17,87); 'go back'=@(18,37); 'refresh'=@(116); 'scroll down'=@(34); 'scroll up'=@(33); 'close window'=@(18,115) }
$system = @{ 'volume up'=@(175,175,175); 'volume down'=@(174,174,174); 'mute'=@(173); 'pause'=@(179); 'resume'=@(179); 'next song'=@(176); 'previous song'=@(177) }
$web = New-Object System.Net.HttpListener
$web.Prefixes.Add('http://localhost:5002/')
try { $web.Start() } catch { exit }
Set-Content "$PSScriptRoot\..\user\key.js" "window.KEY='$key';"
while ($web.IsListening) {
  $c = $web.GetContext(); $q = $c.Request; $say = 'Not allowed'
  $c.Response.Headers.Add('Access-Control-Allow-Origin','*')
  $c.Response.Headers.Add('Access-Control-Allow-Headers','content-type,x-key')
  try {
    if ($q.HttpMethod -eq 'POST' -and $q.Headers['x-key'] -eq $key) {
      $m = (New-Object IO.StreamReader($q.InputStream,[Text.Encoding]::UTF8)).ReadToEnd() | ConvertFrom-Json
      $v = [string]$m.value; $say = 'Done.'
      switch ($m.action) {
        'open'    { $say = OpenIt $v }
        'site'    { Start-Process "https://$v"; $say = "Going to $v." }
        'youtube' { Start-Process "https://www.youtube.com/results?search_query=$(Esc $v)"; $say = "Here are videos. Say click and a title." }
        'search'  { Start-Process "https://www.google.com/search?q=$(Esc $v)"; $say = "Searching for $v." }
        'mail'    { Start-Process "https://mail.google.com/mail/?view=cm&fs=1&to=$(Esc $m.to)&su=$(Esc $m.subject)&body=$(Esc $v)"; $say = 'Your email is drafted. Check it, then press send.' }
        'message' { Set-Clipboard $v; [void](OpenIt 'discord'); $say = 'Copied. Pick the chat, paste it, check it, then press enter.' }
        'read'    { Target; Set-Clipboard ' '; Tap 17,67; Start-Sleep -Milliseconds 400; $t = "$(Get-Clipboard -Raw)".Trim()
                    $say = if ($t) { $t.Substring(0, [Math]::Min(1500, $t.Length)) } else { 'Highlight the text first, then ask me again.' } }
        'click'   { $say = ClickIt $v }
        'type'    { Target; Set-Clipboard $v; Tap 17,86 }
        'key'     { if ($keys[$v]) { Target; Tap $keys[$v] } else { Tap $system[$v] } }
        'switch'  { $p = Get-Process | Where-Object { $_.MainWindowTitle -and $_.MainWindowTitle.ToLower().Contains($v) } | Select-Object -First 1
                    if ($p) { [void](New-Object -ComObject WScript.Shell).AppActivate($p.Id) } else { $say = "$v isn't open." } }
        'desktop' { (New-Object -ComObject Shell.Application).MinimizeAll() }
        'lock'    { rundll32.exe user32.dll,LockWorkStation }
        'shot'    { Tap 91,44; $say = 'Screenshot saved in Pictures.' }
        'battery' { $say = "Battery is at $((Get-CimInstance Win32_Battery).EstimatedChargeRemaining) percent." }
        'file'    { $hit = Get-ChildItem $folders.desktop, $folders.documents, $folders.downloads -File -Recurse -Depth 3 -ErrorAction SilentlyContinue |
                      Where-Object { $safe -contains $_.Extension -and $_.BaseName.ToLower().Contains($v) } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
                    if ($hit) { Invoke-Item -LiteralPath $hit.FullName; $say = "Opening $($hit.Name)." } else { $say = "I couldn't find that file." } }
      }
    }
  } catch { $say = 'That did not work.' }
  $out = [Text.Encoding]::UTF8.GetBytes($say)
  $c.Response.OutputStream.Write($out,0,$out.Length); $c.Response.Close()
}

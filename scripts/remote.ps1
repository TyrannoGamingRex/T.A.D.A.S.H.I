# Phone remote: works only while this window is open, on your home Wi-Fi
Add-Type -AssemblyName System.Windows.Forms
Add-Type 'using System; using System.Runtime.InteropServices; public class K {
 [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, int e);
 [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, int d, int e); }'
function Tap([byte[]]$c) { foreach($k in $c){[K]::keybd_event($k,0,0,0)}; foreach($k in $c){[K]::keybd_event($k,0,2,0)} }
$keys = @{ enter=@(13); back=@(8); esc=@(27); tab=@(9); space=@(32); left=@(37); up=@(38); right=@(39); down=@(40); win=@(91)
  switch=@(18,9); close=@(18,115); full=@(122); copy=@(17,67); paste=@(17,86); undo=@(17,90); desktop=@(91,68); shot=@(91,44)
  play=@(179); next=@(176); prev=@(177); louder=@(175,175); quieter=@(174,174); mute=@(173) }
function OpenIt($n) {
  if ($n -match '^[\w-]+(\.[\w-]+)+(/\S*)?$') { Start-Process "https://$n"; return "Opening $n" }
  $all = Get-StartApps
  $app = @($all | Where-Object Name -eq $n) + @($all | Where-Object { $_.Name.ToLower().Contains($n.ToLower()) }) | Select-Object -First 1
  if ($app) { Start-Process "shell:AppsFolder\$($app.AppID)"; return "Opening $($app.Name)" }
  Start-Process "https://www.google.com/search?q=$([uri]::EscapeDataString($n))"; "Searching for $n"
}
function Act($a, $v, $q) {
  switch ($a) {
    'move'   { [K]::mouse_event(1, [int]$q['x'], [int]$q['y'], 0, 0) }
    'click'  { [K]::mouse_event(2,0,0,0,0); [K]::mouse_event(4,0,0,0,0) }
    'right'  { [K]::mouse_event(8,0,0,0,0); [K]::mouse_event(16,0,0,0,0) }
    'scroll' { [K]::mouse_event(2048,0,0,[int]$v,0) }
    'key'    { if ($keys[$v]) { Tap $keys[$v] } }
    'type'   { [Windows.Forms.SendKeys]::SendWait([regex]::Replace($v, '[+^%~(){}\[\]]', '{$0}')) }
    'open'   { OpenIt $v }
    'lock'   { rundll32.exe user32.dll,LockWorkStation }
    'sleep'  { [void][Windows.Forms.Application]::SetSuspendState('Suspend', $false, $false) }
    'off'    { shutdown /s /t 15; 'Shutting down in 15 seconds' }
    'restart'{ shutdown /r /t 15; 'Restarting in 15 seconds' }
    'cancel' { shutdown /a; 'Cancelled' }
  }
}
$page = @'
<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,user-scalable=no">
<style>body{margin:0;padding:12px;background:#03080f;color:#e6f6ff;font:16px sans-serif;text-align:center}h2{color:#46d3ff;letter-spacing:.2em}
button,input{font:inherit;color:#e6f6ff;background:#0c1c30;border:1px solid #46d3ff;border-radius:8px;padding:13px 6px;min-width:0}
.g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}.r{display:flex;gap:8px}input{flex:1}
#pad{height:220px;border:1px solid #46d3ff;border-radius:12px;display:grid;place-items:center;color:#7d9bb5;touch-action:none}</style>
<h2>TADASHI REMOTE</h2><div id=login class=r><input id=code inputmode=numeric placeholder=Code><button onclick=login()>Connect</button></div><p id=note></p>
<div id=main hidden><div id=pad>Drag to move, tap to click</div>
<div class=g><button onclick="send('click')">Click</button><button onclick="send('right')">Right click</button><button onclick="send('key','switch')">Switch app</button>
<button onclick="send('scroll',360)">Scroll up</button><button onclick="send('scroll',-360)">Scroll down</button><button onclick="send('key','close')">Close window</button></div>
<div class=r><input id=text placeholder="Type on laptop"><button onclick="take('type','text')">Type</button></div><p></p>
<div class=r><input id=app placeholder="App, website or search"><button onclick="take('open','app')">Open</button></div><div class=g id=keys></div>
<div class=g id=power></div></div>
<script>
const $=id=>document.getElementById(id);let code="",dx=0,dy=0,busy=false,far=0,last;
async function send(a,v="",extra=""){const r=await fetch(`/c?code=${code}&a=${a}&v=${encodeURIComponent(v)}${extra}`);const t=await r.text();if(a!="move")$("note").textContent=t;return r.ok}
async function login(){code=$("code").value;if(await send("hello")){$("login").hidden=true;$("main").hidden=false}}
function take(a,id){const v=$(id).value;if(v){send(a,v);$(id).value=""}}
function make(box,label,run){const b=document.createElement("button");b.textContent=label;b.onclick=run;$(box).append(b)}
for(const k of "enter back esc tab space win left up down right full desktop copy paste undo shot prev play next quieter mute louder".split(" "))make("keys",k,()=>send("key",k));
for(const [l,a] of [["Lock","lock"],["Sleep","sleep"],["Restart","restart"],["Shut down","off"],["Cancel shutdown","cancel"]])make("power",l,()=>{if(!["off","restart","sleep"].includes(a)||confirm(l+"?"))send(a)});
const pad=$("pad");
pad.onpointerdown=e=>{last=e;far=0;pad.setPointerCapture(e.pointerId)};
pad.onpointermove=e=>{if(!last)return;const x=e.clientX-last.clientX,y=e.clientY-last.clientY;dx+=x*2;dy+=y*2;far+=Math.abs(x)+Math.abs(y);last=e;flush()};
pad.onpointerup=()=>{if(far<6)send("click");last=null};
async function flush(){if(busy||(!dx&&!dy))return;busy=true;const q=`&x=${Math.round(dx)}&y=${Math.round(dy)}`;dx=dy=0;try{await send("move","",q)}finally{busy=false;flush()}}
</script>
'@
$code = '{0:D6}' -f (Get-Random -Maximum 1000000)
$wrong = 0
$ip = (Get-NetIPConfiguration | Where-Object IPv4DefaultGateway | Select-Object -First 1).IPv4Address.IPAddress
$server = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Parse($ip), 5050)
$server.Start()
Write-Host "On your phone (same Wi-Fi) open:  http://${ip}:5050"
Write-Host "Code: $code"
$waiting = New-Object Collections.ArrayList
while ($wrong -lt 5) {
  while ($server.Pending()) { [void]$waiting.Add(@{c=$server.AcceptTcpClient(); t=Get-Date}) }
  foreach ($w in @($waiting)) {
    if (-not $w.c.Available) { if (((Get-Date) - $w.t).TotalSeconds -gt 10) { $w.c.Close(); $waiting.Remove($w) }; continue }
    try {
      $stream = $w.c.GetStream()
      $path = ((New-Object IO.StreamReader($stream)).ReadLine() -split ' ')[1]
      $status = '200 OK'; $body = $page
      if ($path -like '/c?*') {
        $q = @{}; foreach($p in $path.Substring(3) -split '&') { $k,$val = $p -split '=',2; $q[$k] = [uri]::UnescapeDataString("$val") }
        if ($q['code'] -ne $code) { $wrong++; $status = '403 Forbidden'; $body = 'Wrong code' }
        else { $body = "$(Act $q['a'] $q['v'] $q)" }
      }
      $bytes = [Text.Encoding]::UTF8.GetBytes($body)
      $head = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $status`r`nContent-Type: text/html; charset=utf-8`r`nContent-Length: $($bytes.Length)`r`nConnection: close`r`n`r`n")
      $stream.Write($head,0,$head.Length); $stream.Write($bytes,0,$bytes.Length)
    } catch { } finally { $w.c.Close(); $waiting.Remove($w) }
  }
  Start-Sleep -Milliseconds 10
}
$server.Stop()
Read-Host 'Too many wrong codes, remote turned off. Press Enter'

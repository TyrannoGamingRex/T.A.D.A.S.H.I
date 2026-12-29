// Boot sequence, HUD, mood colors and wave-to-stop
(() => {
  const root = document.documentElement;
  const style = document.createElement("style");
  style.textContent = `
  #boot{position:fixed;inset:0;z-index:99;display:grid;place-content:center;justify-items:center;gap:22px;background:#02060c;color:var(--blue);letter-spacing:.3em;transition:opacity .8s;cursor:pointer}
  #boot i{width:180px;height:180px;border-radius:50%;border:4px solid transparent;border-top-color:var(--blue);border-bottom-color:var(--blue);box-shadow:0 0 50px var(--blue);animation:spin 1s linear infinite}
  #boot p{margin:0;font-size:13px}
  #hud{position:fixed;right:18px;top:60px;display:grid;gap:12px;justify-items:center;font-size:11px;color:var(--dim)}
  .dial{width:76px;height:76px;border-radius:50%;display:grid;place-items:center;font-size:15px;color:var(--text);background:radial-gradient(var(--bg) 55%,transparent 57%),conic-gradient(var(--blue) calc(var(--v)*1%),var(--line) 0)}
  @media(min-width:1101px){main,footer{padding-left:112px;padding-right:112px}}
  @media(max-width:1100px){#hud{display:none}}`;
  document.head.append(style);

  const boot = document.createElement("div");
  boot.id = "boot";
  boot.innerHTML = "<i></i><h1>TADASHI</h1><p>POWERING CORE</p>";
  document.body.append(boot);
  const line = boot.querySelector("p");
  const done = () => { boot.style.opacity = 0; setTimeout(() => boot.remove(), 800); };
  boot.onclick = done;
  ["LOADING MEMORY BANKS","CALIBRATING VOICE","CONNECTING TO BRAIN"].forEach((t,i) => setTimeout(() => line.textContent = t, 900*(i+1)));
  setTimeout(async () => {
    for(let i = 0; i < 60; i++){
      try{ if((await fetch(API + "/v1/models")).ok) break; }catch(e){}
      await new Promise(ok => setTimeout(ok, 1000));
    }
    const h = new Date().getHours();
    line.textContent = "ALL SYSTEMS ONLINE";
    done();
    speak(`Good ${h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}${window.USER_NAME ? ", " + window.USER_NAME : ""}. All systems online.`);
  }, 3600);

  const hud = document.createElement("div");
  hud.id = "hud";
  hud.innerHTML = ["POWER","UPTIME","CHATS"].map(n => `<div class="dial" id="d${n}"></div><span>${n}</span>`).join("");
  document.body.append(hud);
  const dial = (n, percent, text) => { const d = $("d"+n); d.style.setProperty("--v", percent); d.textContent = text; };
  const started = Date.now();
  let battery;
  navigator.getBattery?.().then(b => battery = b);

  setInterval(() => {
    const charge = battery ? Math.round(battery.level*100) : null;
    const mins = Math.floor((Date.now()-started)/60000), chats = Math.floor(saved.length/2);
    dial("POWER", charge ?? 0, charge === null ? "?" : charge + "%");
    dial("UPTIME", mins % 60 / .6, mins + "m");
    dial("CHATS", Math.min(chats, 100), chats);
    const low = battery && !battery.charging && battery.level < .2;
    const mood = low ? "#ff4d4d" : talking ? "#ffb640" : $("send").disabled || hearing ? "#c08bff" : live || rec ? "#5dff9b" : $("theme").value;
    root.style.setProperty("--blue", mood);
  }, 300);

  // wave at the camera to stop him talking
  const btn = Object.assign(document.createElement("button"), {type:"button", textContent:"✋ Wave control: off"});
  $("vault").before(btn);
  let stop = null;
  btn.onclick = async () => {
    if(stop){ stop(); return; }
    let cam;
    try{ cam = await navigator.mediaDevices.getUserMedia({video:{width:320, height:240}}); }
    catch(e){ $("status").textContent = "I can't use the camera"; return; }
    const video = document.createElement("video"), canvas = document.createElement("canvas");
    video.srcObject = cam; video.muted = true; await video.play();
    canvas.width = 64; canvas.height = 48;
    const g = canvas.getContext("2d", {willReadFrequently:true});
    let old, lastX, way = 0, turns = [];
    const timer = setInterval(() => {
      g.drawImage(video, 0, 0, 64, 48);
      const now = g.getImageData(0, 0, 64, 48).data;
      if(old){
        let n = 0, x = 0;
        for(let i = 0; i < now.length; i += 4) if(Math.abs(now[i+1] - old[i+1]) > 35){ n++; x += (i/4) % 64; }
        if(n > 80){
          x /= n;
          if(lastX !== undefined && Math.abs(x - lastX) > 3){
            const d = Math.sign(x - lastX);
            if(way && d !== way) turns.push(Date.now());
            way = d;
          }
          lastX = x;
        }
        turns = turns.filter(t => Date.now() - t < 1500);
        if(turns.length >= 3){ turns = []; hush(); $("status").textContent = "Wave seen"; }
      }
      old = now;
    }, 100);
    stop = () => { clearInterval(timer); cam.getTracks().forEach(t => t.stop()); stop = null; btn.textContent = "✋ Wave control: off"; };
    btn.textContent = "✋ Wave control: on";
  };
})();

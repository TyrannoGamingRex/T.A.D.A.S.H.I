// AirForge: a hand-controlled holo desk
(() => {
const el = (tag, props = {}, parent) => { const e = Object.assign(document.createElement(tag), props); parent?.append(e); return e; };
el("style", {textContent:`
#af{position:fixed;inset:0;z-index:60;background:#000;color:#dff8ff;overflow:hidden;font-size:14px}
#af>video,#af>canvas{position:absolute;inset:0;width:100%;height:100%}#af>video{object-fit:cover;transform:scaleX(-1)}#af>canvas{pointer-events:none}
.af-w{position:absolute;width:240px;padding:10px;background:#04203699;backdrop-filter:blur(6px);border:1px solid #46d3ff;box-shadow:0 0 16px #46d3ff77;border-radius:8px;user-select:none}
.af-w h2{margin:0 0 6px;font-size:32px;font-weight:200;color:#dff8ff}
.af-w h4{margin:0 0 6px;color:#46d3ff;font-weight:400;letter-spacing:.2em}.af-w textarea,.af-w input{width:100%;background:#0006;color:inherit;border:1px solid #46d3ff55;padding:4px}
#af button{clip-path:none;border-radius:20px;background:#06263add;border:1px solid #46d3ff;padding:6px 11px;margin:2px}
.af-bar{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);display:flex;white-space:nowrap;z-index:900}
.af-m{position:absolute;width:0;height:0;z-index:950}#af .af-m button{position:absolute;width:74px;height:74px;margin:-37px;padding:0;border-radius:50%;font-size:12px}
.af-dot{position:absolute;width:20px;height:20px;margin:-10px;border:2px solid #46d3ff;border-radius:50%;box-shadow:0 0 14px #46d3ff;pointer-events:none;z-index:999}.af-dot.on{background:#46d3ff}
.af-orb{position:absolute;width:64px;height:64px;margin:-32px;border-radius:50%;background:radial-gradient(#fff,#46d3ff 45%,transparent 70%);z-index:800}
#af-tip{position:absolute;top:8px;width:100%;text-align:center;text-shadow:0 0 6px #000}`}, document.head);

const web = window.fetch;
window.fetch = (u, o) => /hand|\.binarypb|\.tflite|\.data|\.wasm/.test(String(u)) && !/^http/.test(u)
  ? new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open("GET", u); x.responseType = "arraybuffer"; x.onerror = no;
      x.onload = () => ok(new Response(x.response, {headers:{"Content-Type":String(u).endsWith(".wasm") ? "application/wasm" : "application/octet-stream"}})); x.send(); })
  : web(u, o);

const helper = (action, value) => fetch("http://localhost:5002/", {method:"POST", headers:{"Content-Type":"application/json","x-key":window.KEY}, body:JSON.stringify({action, value})}).catch(() => {});
const load = k => localStorage.getItem("af-" + k) || "", keep = (k, v) => localStorage.setItem("af-" + k, v);
let desk = null, api;

async function start(){
  if(desk) return api;
  desk = el("div", {id:"af"}, document.body);
  const video = el("video", {muted:true}, desk), ink = el("canvas", {width:innerWidth, height:innerHeight}, desk), pen = ink.getContext("2d");
  const tip = el("div", {id:"af-tip", textContent:"Starting camera…"}, desk);
  let z = 1, alive = true, cam, tracker, last = null, drawing = false, score = 0, game = 0;
  const timers = [], menus = {}, hands = {};

  function widget(name, x, y, build){
    desk.querySelector(`[data-n="${name}"]`)?.remove();
    const w = el("div", {className:"af-w"}, desk);
    w.dataset.n = name; w.dataset.s = 1;
    Object.assign(w.style, {left:x + "px", top:y + "px", zIndex:++z});
    el("h4", {textContent:name}, w); build(w);
    w.onpointerdown = e => { if(e.target.closest("button,input,textarea,canvas")) return;
      const dx = e.clientX - w.offsetLeft, dy = e.clientY - w.offsetTop; w.setPointerCapture(e.pointerId);
      w.onpointermove = m => Object.assign(w.style, {left:m.clientX - dx + "px", top:m.clientY - dy + "px", zIndex:++z});
      w.onpointerup = () => w.onpointermove = null; };
    return w;
  }
  const button = (parent, label, run) => el("button", {type:"button", textContent:label, onclick:run}, parent);
  const live = (node, text) => { const t = setInterval(() => node.isConnected ? node.textContent = text() : clearInterval(t), 500); timers.push(t); };
  const note = (name, key) => w => { const t = el("textarea", {rows:5, value:load(key)}, w); t.oninput = () => keep(key, t.value); t.onfocus = () => last = t; };

  async function look(source, question){
    const out = widgets.Tadashi().querySelector("p");
    try{
      if(!(await (await fetch(API + "/api/extra/version")).json()).vision){ out.textContent = "Start me with Start Vision so I can see."; return; }
      out.textContent = "Tadashiing… this can take a minute.";
      const c = el("canvas", {width:640, height:Math.round(640 * source.height / source.width || 480)}), g = c.getContext("2d");
      g.fillRect(0, 0, c.width, c.height); g.drawImage(source, 0, 0, c.width, c.height);
      const r = await fetch(API + "/v1/chat/completions#air", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({max_tokens:200,
        messages:[{role:"user", content:[{type:"text", text:question}, {type:"image_url", image_url:{url:c.toDataURL("image/jpeg", .85)}}]}]})});
      const text = (await r.json()).choices[0].message.content; out.textContent = text; speak(text);
    }catch(e){ out.textContent = "I couldn't look at that."; }
  }

  function model(w){
    const c = el("canvas", {width:220, height:200}, w), g = c.getContext("2d");
    let pts, lines, ax = .5, ay = .5, from = null;
    const cube = () => { pts = [...Array(8)].map((_, i) => [i&1?1:-1, i&2?1:-1, i&4?1:-1]); lines = []; pts.forEach((_, i) => [1,2,4].forEach(b => i&b || lines.push([i, i|b]))); };
    const globe = () => { pts = []; lines = []; for(let a = 0; a < 9; a++) for(let b = 0; b < 16; b++){ const t = a/8*Math.PI, p = b/16*2*Math.PI, i = pts.length;
      pts.push([1.4*Math.sin(t)*Math.cos(p), 1.4*Math.cos(t), 1.4*Math.sin(t)*Math.sin(p)]); lines.push([i, a*16 + (b+1)%16]); if(a < 8) lines.push([i, i+16]); } };
    cube(); button(w, "Cube", cube); button(w, "Globe", globe);
    const file = el("input", {type:"file", accept:".obj"}, w);
    file.onchange = async () => { const rows = (await file.files[0].text()).split("\n").map(r => r.trim().split(/\s+/));
      pts = rows.filter(r => r[0] === "v").map(r => r.slice(1,4).map(Number));
      lines = rows.filter(r => r[0] === "f").flatMap(r => r.slice(1).map((v, i, f) => [parseInt(v)-1, parseInt(f[(i+1)%f.length])-1])).slice(0, 6000);
      const mid = [0,1,2].map(k => pts.reduce((s,p) => s + p[k], 0) / pts.length), big = pts.reduce((m,p) => Math.max(m, ...p.map((v,k) => Math.abs(v - mid[k]))), 0);
      pts = pts.map(p => p.map((v,k) => (v - mid[k]) / big * 1.4)); };
    c.onpointerdown = e => { from = e; c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => { if(!from) return; ay += (e.clientX - from.clientX)/60; ax += (e.clientY - from.clientY)/60; from = e; };
    c.onpointerup = () => from = null;
    c.turn = (dx, dy) => { ay += dx/60; ax += dy/60; };
    const t = setInterval(() => { if(!c.isConnected) return clearInterval(t); if(!from) ay += .02; g.clearRect(0,0,220,200); g.strokeStyle = "#46d3ff"; g.beginPath();
      const flat = pts.map(([x,y,q]) => { const x1 = x*Math.cos(ay) - q*Math.sin(ay), z1 = x*Math.sin(ay) + q*Math.cos(ay), y1 = y*Math.cos(ax) - z1*Math.sin(ax), d = 4 + y*Math.sin(ax) + z1*Math.cos(ax); return [110 + x1*220/d, 100 + y1*220/d]; });
      lines.forEach(([a,b]) => { if(flat[a] && flat[b]){ g.moveTo(...flat[a]); g.lineTo(...flat[b]); } }); g.stroke(); }, 50);
    timers.push(t);
  }

  const right = () => innerWidth - 270, mid = () => innerWidth/2 - 120;
  const widgets = {
    Tadashi: () => desk.querySelector('[data-n="Tadashi"]') || widget("Tadashi", mid(), 40, w => { live(el("p", {}, w), () => w.said || ($("log").lastElementChild?.textContent || "Ready.").slice(0, 300));
      button(w, "Talk / Stop", () => $("mic").click()); button(w, "What is this?", () => look(video, "Briefly, what is the person holding up or showing?")); }),
    Clock: () => widget("Clock", 20, 40, w => live(el("h2", {}, w), () => new Date().toLocaleTimeString([], {hour:"numeric", minute:"2-digit"}))),
    Battery: () => widget("Battery", 20, 160, w => { let b; navigator.getBattery().then(x => b = x); live(el("h2", {}, w), () => b ? Math.round(b.level*100) + "%" : "…"); }),
    Timer: () => widget("Timer", 20, 280, w => { let end = 0; const out = el("h2", {textContent:"0:00"}, w);
      [1,5,25].forEach(m => button(w, m + " min", () => end = Date.now() + m*60000)); button(w, "Stop", () => { end = 0; out.textContent = "0:00"; });
      timers.push(setInterval(() => { if(!end) return; const s = Math.max(0, Math.ceil((end - Date.now())/1000)); out.textContent = `${s/60|0}:${String(s%60).padStart(2,"0")}`; if(!s){ end = 0; speak("Timer finished."); } }, 500)); }),
    Notes: () => widget("Notes", right(), 40, note("Notes", "notes")),
    "To-do": () => widget("To-do", right(), 220, note("To-do", "todo")),
    Calendar: () => widget("Calendar", right(), 400, w => { el("p", {textContent:new Date().toDateString()}, w); note("Calendar", "events")(w); }),
    Music: () => widget("Music", mid(), 300, w => [["⏮","previous song"],["⏯","pause"],["⏭","next song"],["🔉","volume down"],["🔊","volume up"]].forEach(([l,v]) => button(w, l, () => helper("key", v)))),
    Apps: () => widget("Apps", 300, 260, w => ["discord","steam","spotify","youtube","files","gmail"].forEach(a => button(w, a, () => helper("open", a)))),
    "3D": () => widget("3D viewer", 290, 80, model),
    Keys: () => widget("Keys", mid() - 120, innerHeight - 320, w => { w.style.width = "470px";
      ["qwertyuiop","asdfghjkl","zxcvbnm,.?"," ⌫"].forEach(row => { const d = el("div", {}, w); [...row].forEach(k => button(d, k === " " ? "space" : k, () => {
        if(!last?.isConnected) return; last.value = k === "⌫" ? last.value.slice(0,-1) : last.value + k; last.dispatchEvent(new Event("input")); })); }); }),
    Draw: () => { drawing = true; widget("Air drawing", mid(), innerHeight - 220, w => { el("p", {textContent:"Pinch in empty space to draw."}, w);
      button(w, "Ask Tadashi", () => look(ink, "What does this hand drawing show?")); button(w, "Clear", () => pen.clearRect(0,0,ink.width,ink.height));
      button(w, "Done", () => { drawing = false; pen.clearRect(0,0,ink.width,ink.height); w.remove(); }); }); },
    Game: () => { score = 0; const w = widget("Orb catch", mid(), 40, w => live(el("h2", {}, w), () => `Score ${score} · ${Math.max(0, Math.ceil((game - Date.now())/1000))}s`)); game = Date.now() + 30000; spawn(); },
    Exit: () => stop()
  };
  function spawn(){ desk.querySelector(".af-orb")?.remove(); if(Date.now() > game) return;
    const o = el("div", {className:"af-orb"}, desk); o.style.left = 80 + Math.random()*(innerWidth-160) + "px"; o.style.top = 160 + Math.random()*(innerHeight-300) + "px";
    o.onclick = () => { score++; spawn(); }; }

  const spaces = {Study:["Tadashi","Clock","Timer","Notes","To-do","Calendar"], Gaming:["Clock","Apps","Music","Battery"], Chill:["Tadashi","Music","3D"]};
  function space(name){ desk.querySelectorAll(".af-w").forEach(w => w.remove()); drawing = false; spaces[name].forEach(n => widgets[n]()); }
  const bar = el("div", {className:"af-bar"}, desk);
  Object.keys(spaces).forEach(n => button(bar, n, () => space(n)));
  ["Tadashi","3D","Keys","Draw","Game","Exit"].forEach(n => button(bar, n, () => widgets[n]()));

  const sides = {Right:["Tadashi","3D","Draw","Keys","Game","Timer"], Left:["Apps","Music","Notes","To-do","Calendar","Battery"]};
  Object.entries(sides).forEach(([side, list]) => { const m = menus[side] = el("div", {className:"af-m", hidden:true}, desk);
    list.forEach((n, i) => { const a = i/list.length*2*Math.PI, b = button(m, n, () => { m.hidden = true; widgets[n](); }); b.style.left = 110*Math.cos(a) + "px"; b.style.top = 110*Math.sin(a) + "px"; }); });

  const esc = e => { if(e.key === "Escape") stop(); };
  function stop(){ alive = false; timers.forEach(clearInterval); cam?.getTracks().forEach(t => t.stop()); tracker?.close(); desk.remove(); desk = null; removeEventListener("keydown", esc); }
  addEventListener("keydown", esc);
  api = {space};
  space("Study");

  function track(results){
    const seen = new Set();
    (results.multiHandLandmarks || []).forEach((p, i) => {
      const side = results.multiHandedness[i].label; seen.add(side);
      const h = hands[side] ||= {x:0, y:0, palm:0, dot:el("div", {className:"af-dot"}, desk)};
      const gap = (a,b) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y), size = gap(0,9);
      const k = Math.max(innerWidth/video.videoWidth, innerHeight/video.videoHeight), vw = video.videoWidth*k, vh = video.videoHeight*k;
      const px = h.x, py = h.y;
      h.x += ((1 - p[8].x)*vw - (vw - innerWidth)/2 - h.x)*.6; h.y += (p[8].y*vh - (vh - innerHeight)/2 - h.y)*.6;
      Object.assign(h.dot.style, {left:h.x + "px", top:h.y + "px", display:"block"});
      const pinch = gap(4,8) < size*(h.pinch ? .45 : .3), other = Object.values(hands).find(o => o !== h && o.held);
      if(pinch && !h.pinch){
        const hit = document.elementFromPoint(h.x, h.y), b = hit?.closest("button,.af-orb"), field = hit?.closest("input,textarea"), w = hit?.closest(".af-w");
        if(b) b.click(); else if(field){ field.focus(); last = field; }
        else if(other && w === other.held) h.zoom = {w, d:Math.hypot(h.x - other.x, h.y - other.y), s:+w.dataset.s};
        else if(hit?.tagName === "CANVAS" && w) h.spin = hit;
        else if(w){ h.held = w; h.dx = h.x - w.offsetLeft; h.dy = h.y - w.offsetTop; w.style.zIndex = ++z; }
      }
      if(pinch){
        if(h.zoom && other){ const s = Math.max(.5, Math.min(2.5, h.zoom.s*Math.hypot(h.x - other.x, h.y - other.y)/h.zoom.d)); h.zoom.w.dataset.s = s; h.zoom.w.style.transform = `scale(${s})`; }
        else if(h.held) Object.assign(h.held.style, {left:h.x - h.dx + "px", top:h.y - h.dy + "px"});
        else if(h.spin) h.spin.turn?.(h.x - px, h.y - py);
        else if(drawing && h.pinch){ pen.strokeStyle = "#46d3ff"; pen.lineWidth = 6; pen.lineCap = "round"; pen.beginPath(); pen.moveTo(px, py); pen.lineTo(h.x, h.y); pen.stroke(); }
      } else {
        if(h.held && Math.hypot(h.x - px, h.y - py) > 90) h.held.remove();
        h.held = h.spin = h.zoom = null;
      }
      h.pinch = pinch; h.dot.classList.toggle("on", pinch);
      if(game > Date.now()) document.elementFromPoint(h.x, h.y)?.closest(".af-orb")?.click();
      const open = [8,12,16,20].every(j => gap(0,j) > size*1.6) && gap(4,8) > size*.7, m = menus[side];
      h.palm = open && m.hidden ? h.palm + 1 : 0;
      if(h.palm > 8){ m.hidden = false; m.style.left = Math.max(150, Math.min(innerWidth-150, h.x)) + "px"; m.style.top = Math.max(150, Math.min(innerHeight-170, h.y)) + "px"; }
      if([8,12,16,20].every(j => gap(0,j) < size*1.1)) m.hidden = true;
    });
    Object.entries(hands).forEach(([side, h]) => { if(!seen.has(side)){ h.dot.style.display = "none"; h.held = h.spin = h.zoom = null; h.pinch = false; h.palm = 0; } });
  }

  try{
    cam = await navigator.mediaDevices.getUserMedia({video:{width:1280, height:720}});
    video.srcObject = cam; await video.play();
    tracker = new Hands({locateFile:f => "vendor/hands/" + f});
    tracker.setOptions({maxNumHands:2, modelComplexity:0, minDetectionConfidence:.6, minTrackingConfidence:.5});
    tracker.onResults(track);
    tip.textContent = "Loading hand tracking…";
    (async () => { try{ while(alive){ await tracker.send({image:video}); tip.textContent = "AIRFORGE · pinch: grab · open palm: menu · fist: close · Esc: exit"; await new Promise(ok => setTimeout(ok, 30)); } }
      catch(e){ if(alive) tip.textContent = "Hand tracking stopped: " + e.message + ". Mouse still works."; } })();
  }catch(e){ tip.textContent = `Camera or tracking didn't start (${e.message}). Mouse still works.`; }
  return api;
}
const open = el("button", {type:"button", textContent:"◎ AirForge (beta)", onclick:start});
$("vault").before(open);
const next = send;
send = async function(){
  const m = $("box").value.toLowerCase().match(/\b(?:(study|gaming|chill) (?:mode|workspace)|air ?forge)\b/);
  if(!m) return next();
  $("box").value = "";
  const d = await start();
  if(m[1]) d.space(m[1][0].toUpperCase() + m[1].slice(1));
};
})();

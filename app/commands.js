// Spots commands before they reach the chat model. Chain them with "then".
const chat = send;
function parse(text){
  const t = text.trim().replace(/[.!?]+$/,"").replace(/^(hey |ok )?tadashi[,.]? */i,"").replace(/^(can you |could you |please )+/i,"").replace(/ please$/i,"");
  const low = t.toLowerCase(); let m;
  const go = (action, value = "", more) => ({action, value, ...more});
  if(/^(press (enter|escape|tab)|copy|paste|undo|save|select all|new tab|close tab|go back|refresh|scroll (up|down)|close window|volume (up|down)|mute|pause|resume|next song|previous song)$/.test(low)) return go("key", low);
  if(low === "show desktop") return go("desktop");
  if(low === "lock my computer") return go("lock");
  if(low === "take a screenshot") return go("shot");
  if(/^(battery|how much battery.*)$/.test(low)) return go("battery");
  if(/^read (this|that|it|the email|my email)$/.test(low)) return go("read");
  if(/^(check|open|show) (my )?(emails?|inbox)$/.test(low)) return go("open", "gmail");
  if(m = t.match(/^(?:send an |write an |draft an )?email (?:to )?(.+?)(?: about (.+?))? (?:saying|that says)[,:]? (.+)$/i))
    return go("mail", m[3], {to: m[1].replace(/ at /g,"@").replace(/ dot /g,".").replace(/ /g,""), subject: m[2] || ""});
  if(m = t.match(/^(?:send a |write a )?message (?:saying|that says)[,:]? (.+)$/i)) return go("message", m[1]);
  if(m = t.match(/^open (?:the |my )?file (.+)$/i)) return go("file", m[1].toLowerCase());
  if(m = low.match(/^(?:go to|visit) (\S+\.\S+)$/)) return go("site", m[1]);
  if(m = t.match(/^play (.+) on youtube$/i) || t.match(/^play (?:the |a )?video (.+)$/i)) return go("youtube", m[1]);
  if(m = t.match(/^(?:search|google|look up) (?:for |up )?(.+)$/i)) return go("search", m[1]);
  if(m = low.match(/^click (?:on )?(?:the )?(.+)$/)) return go("click", m[1]);
  if(m = t.match(/^type (.+)$/i)) return go("type", m[1]);
  if(m = low.match(/^switch to (.+)$/)) return go("switch", m[1]);
  if(m = low.match(/^(?:open|launch|start) (?:up )?(?:my |the )?(.+)$/)) return go("open", m[1]);
}
send = async function(){
  if(!window.KEY) return chat();   // commands are off
  const text = $("box").value.trim();
  const steps = text.split(/,? (?:and )?then /i).map(parse);
  if(!text || steps.some(s => !s) || $("send").disabled) return chat();
  $("box").value = ""; show(text, true);
  for(const [i, step] of steps.entries()){
    if(i) await new Promise(r => setTimeout(r, 3000));
    let answer;
    try{
      const r = await fetch("http://localhost:5002/", {method:"POST", headers:{"Content-Type":"application/json","x-key":window.KEY}, body:JSON.stringify(step)});
      answer = await r.text();
    }catch(e){ answer = "My helper isn't running. Close everything and double-click Start."; }
    show(answer); speak(answer);
  }
};

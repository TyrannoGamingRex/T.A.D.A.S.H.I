// Talks while still writing, using Tadashi's own offline voice
(() => {
  let already = "", pending = 0, chain = Promise.resolve(), current = -1;
  if(!$("voice").value) $("voice").value = "kobo";

  // Make the audio for one sentence with Tadashi's own voice; retry if he's busy
  async function make(text){
    for(let tries = 0; ; tries++){
      try{
        const r = await post("/api/extra/tts", {input:text, voice:$("voice").value || "kobo"});
        return await audio().decodeAudioData(await r.arrayBuffer());
      }catch(e){
        if(tries >= 5) throw e;
        await new Promise(ok => setTimeout(ok, 1000));
      }
    }
  }
  function say(text, mine){
    const clean = text.replace(/[\p{Extended_Pictographic}*#`]/gu, "").trim();
    if(mine !== turn || $("mute").checked || !clean) return;
    if(current !== mine){ current = mine; pending = 0; chain = Promise.resolve(); }
    pending++; talking = true;
    const sound = make(clean);
    sound.catch(() => {});
    chain = chain.then(async () => { const s = await sound; if(mine === turn) await play(s); })
      .catch(() => { $("status").textContent = "Voice didn't play"; })
      .then(() => { if(mine === turn && --pending === 0) talking = false; });
  }
  speak = text => { if(text === already){ already = ""; return; } hush(); say(text, turn); };

  const before = window.fetch;
  window.fetch = async (url, options) => {
    if(!String(url).endsWith("/v1/chat/completions")) return before(url, options);
    const body = JSON.parse(options.body);
    body.stream = true; body.max_tokens = 300;
    body.messages[0] = {...body.messages[0], content:body.messages[0].content + " Reply in one or two short sentences unless asked for detail."};
    const res = await before(url, {...options, body:JSON.stringify(body)});
    if(!res.ok) return res;
    hush();
    const mine = turn, box = $("log").lastElementChild, reader = res.body.getReader(), decoder = new TextDecoder();
    let answer = "", buffer = "", spoken = 0;
    for(;;){
      const {value, done} = await reader.read();
      if(done) break;
      buffer += decoder.decode(value, {stream:true});
      const lines = buffer.split("\n"); buffer = lines.pop();
      for(const line of lines){
        if(!line.startsWith("data:") || line.includes("[DONE]")) continue;
        answer += JSON.parse(line.slice(5)).choices?.[0]?.delta?.content || "";
      }
      if(answer){ box.textContent = answer; box.scrollIntoView(); }
      const ready = answer.slice(spoken).match(/^[\s\S]*[.!?](?=\s)/);
      if(ready){ spoken += ready[0].length; say(ready[0], mine); }
    }
    say(answer.slice(spoken), mine);
    already = answer.trim();
    return new Response(JSON.stringify({choices:[{message:{content:answer}}]}));
  };
})();

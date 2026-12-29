// Adds a photo/video button. The picture goes along with your questions until you remove it.
(() => {
  let frames = [], name = "";
  const pick = Object.assign(document.createElement("input"), {type:"file", accept:"image/*,video/*", hidden:true});
  const add = Object.assign(document.createElement("button"), {textContent:"Add photo/video", type:"button"});
  const chip = Object.assign(document.createElement("button"), {hidden:true, type:"button"});
  $("vault").before(add, chip, pick);
  add.onclick = () => pick.click();
  chip.onclick = () => { frames = []; chip.hidden = true; };

  function shrink(source, w, h){
    const k = Math.min(1, 672 / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.round(w*k); c.height = Math.round(h*k);
    c.getContext("2d").drawImage(source, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .85);
  }
  const wait = (el, event) => new Promise((ok, no) => { el.addEventListener(event, ok, {once:true}); el.addEventListener("error", no, {once:true}); });

  async function video(file){
    const v = document.createElement("video");
    v.muted = true; v.preload = "auto"; v.src = URL.createObjectURL(file);
    await wait(v, "loadeddata");
    const out = [];
    for(const part of [.1, .37, .63, .9]){
      const ready = wait(v, "seeked");
      v.currentTime = v.duration * part;
      await ready;
      out.push(shrink(v, v.videoWidth, v.videoHeight));
    }
    URL.revokeObjectURL(v.src);
    return out;
  }
  pick.onchange = async () => {
    const f = pick.files[0];
    if(!f) return;
    try{
      if(f.type.startsWith("video")) frames = await video(f);
      else { const b = await createImageBitmap(f); frames = [shrink(b, b.width, b.height)]; }
      name = f.name; chip.textContent = `Remove ${name}`; chip.hidden = false;
      show(`I have ${name}. What would you like to know?`);
    }catch(e){ show("I couldn't open that file. Try a JPG, PNG or MP4."); }
    pick.value = "";
  };

  // slip the pictures into the next question sent to the model
  const send_ = window.fetch;
  window.fetch = (url, options) => {
    if(frames.length && String(url).endsWith("/v1/chat/completions")){
      const body = JSON.parse(options.body), last = body.messages[body.messages.length-1];
      const note = frames.length > 1 ? "These are frames from a video, in order. " : "";
      last.content = [{type:"text", text:note + last.content}, ...frames.map(u => ({type:"image_url", image_url:{url:u}}))];
      options = {...options, body:JSON.stringify(body)};
    }
    return send_(url, options);
  };
})();

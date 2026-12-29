// Tadashi credits
(() => {
  const style = document.createElement("style");
  style.textContent = `
  #credits{width:min(520px,92vw);max-height:85vh;overflow-y:auto}
  #credits h4{margin:14px 0 2px;color:var(--blue);font-weight:600}
  #credits p{margin:2px 0;font-size:14px}`;
  document.head.append(style);
  const box = document.createElement("dialog");
  box.id = "credits";
  box.innerHTML = `<form method="dialog"><h3 tabindex="-1" autofocus style="outline:0">CREDITS</h3>
  <h4>Tadashi</h4><p>Created by Abdullah Barlas</p><p>Code written with Claude, by Anthropic</p>
  <h4>Models</h4><p>Qwen3, Qwen2.5 and Qwen3-VL by the Qwen team, Alibaba (Apache 2.0)</p><p>GGUF versions of the Qwen models by bartowski</p><p>Whisper speech recognition by OpenAI (MIT)</p><p>Kokoro voice by hexgrad (Apache 2.0)</p><p>Converted Whisper and Kokoro files from the KoboldCpp team</p>
  <h4>AI engine</h4><p>KoboldCpp by LostRuins and contributors (AGPL-3.0)</p><p>llama.cpp, whisper.cpp and ggml by ggml-org and contributors (MIT)</p><p>TTS.cpp by mmwillet and contributors (MIT)</p>
  <h4>App and tools</h4><p>Electron by the OpenJS Foundation and contributors (MIT)</p><p>MediaPipe Hands by Google (Apache 2.0)</p><p>PDF.js by Mozilla (Apache 2.0)</p><p>Mammoth by Michael Williamson (BSD 2-Clause)</p>
  <h4>Inspiration</h4><p>J.A.R.V.I.S. from Marvel’s films</p>
  <p>Not affiliated with or endorsed by any of the above.</p><button>Close</button></form>`;
  const btn = Object.assign(document.createElement("button"), {type:"button", textContent:"★ Credits"});
  btn.onclick = () => box.showModal();
  $("gear").after(btn);
  document.body.append(box);
})();

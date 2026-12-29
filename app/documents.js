// Lets "Add document" read PDF and Word files too
$("pick").accept = ".pdf,.docx,.txt,.md,.csv";
async function readDocument(file){
  const name = file.name.toLowerCase(), limit = 16000;
  if(name.endsWith(".docx"))
    return (await mammoth.extractRawText({arrayBuffer: await file.arrayBuffer()})).value;
  if(name.endsWith(".pdf")){
    const pdf = await pdfjsLib.getDocument({data: await file.arrayBuffer(), isEvalSupported: false}).promise;
    let text = "";
    for(let p = 1; p <= pdf.numPages && text.length <= limit; p++){
      const words = await (await pdf.getPage(p)).getTextContent();
      text += words.items.map(i => i.str + (i.hasEOL ? "\n" : " ")).join("") + "\n";
    }
    return text;
  }
  return file.text();
}
$("pick").onchange = async () => {
  const f = $("pick").files[0];
  if(!f) return;
  try{
    const text = (await readDocument(f)).trim(), limit = 16000;
    if(!text) show(`I couldn't find any text in ${f.name}. It may be a scanned picture.`);
    else {
      data.docs = data.docs || {};
      data.docs[current] = {name: f.name, text: text.slice(0, limit)};
      docLabel(); write();
      show(text.length > limit ? `I can only fit the first part of ${f.name}.` : `I've got ${f.name}. Ask me about it.`);
    }
  }catch(e){ console.error(e); show(`I couldn't open ${f.name}.`); }
  $("pick").value = "";
};

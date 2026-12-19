/* ---------- gegevens exporteren en importeren ---------- */
function exportFile(){
  const blob=new Blob([JSON.stringify({app:'De Dart Struners',exported:new Date().toISOString(),S},null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='dart-struners-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}
function importFile(f){const r=new FileReader();r.onload=()=>importText(String(r.result));r.readAsText(f)}
function importText(txt){
  {try{
    let d=JSON.parse(String(txt).trim());if(d&&d.S)d=d.S;
    if(!d||!Array.isArray(d.players))throw new Error('Dit is geen bestand van De Dart Struners.');
    if(!confirm('Alle huidige gegevens worden vervangen door het bestand. Doorgaan?'))return;
    S=Object.assign(DEF(),d);if(!S.comp||!Array.isArray(S.comp.players))S.comp={players:[],started:false};
    openId=null;darts=[];pasteOpen=false;save();render();alert('Gegevens geïmporteerd.');
  }catch(e){alert('Importeren mislukt: '+(e instanceof SyntaxError?'de tekst is niet compleet of niet goed gekopieerd.':e.message))}}
}


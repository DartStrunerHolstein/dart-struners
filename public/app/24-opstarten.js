/* ---------- opstarten ---------- */
// Startpagina: een tik op het logo gooit de pijl opnieuw
if(HOME&&!tv)document.getElementById('app').addEventListener('click',e=>{const l=e.target.closest('.czheld .logo');if(!l)return;const h=l.closest('.czheld');h.classList.remove('gooi');void h.offsetWidth;h.classList.add('gooi')});
(async()=>{
  if(tv){tvTO=setTimeout(()=>{tvSlow=true;renderTV()},10000);renderTV();stream();liveFetch();setInterval(()=>{if(KIJK||monLive()||Date.now()%15000<5000)liveFetch()},5000);return}
  if(HOME||SPELEN||CARR){ready=true;render();if(SPELEN)checkSessies();splInit();
    if(HOME){if(location.hash==='#account'){const a=document.getElementById('account');if(a)a.scrollIntoView()}homeLaad(true);let n=0;setInterval(()=>{if(!document.hidden)homeLaad(++n%4===0)},15000)}return}
  if(camOn&&kopCode)camStream();
  if(SPELP){S=DEF();S.kind='spel';try{const o=JSON.parse(localStorage.getItem('dartstruners-spel'));if(o&&o.spel){S.spel=o.spel;if(o.dout!==undefined)S.dout=o.dout;if(o.sound!==undefined)S.sound=o.sound;if(o.voice)S.voice=o.voice}}catch(e){}
    if(TRAIN)spTrain();
    try{const r=await fetch('/api/spel/top',{cache:'no-store'});topTake(await r.json());setNet(true)}catch(e){}
    ready=true;render();stream();splInit();return}
  try{const r=await fetch('/api/info',{cache:'no-store'});const d=await r.json();if(d&&typeof d.versie==='string')versie=d.versie;if(d&&typeof d.publicUrl==='string'&&/^https:\/\//.test(d.publicUrl))publicUrl=d.publicUrl}catch(e){}
  if(pin){await login(pin)}else{await loadState();ready=true;render()}
  stream();if(!tv){splInit();if(!SID){trnFetch(true);wedFetch(true)}}
})();

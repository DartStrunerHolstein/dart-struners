/* ---------- opstarten ---------- */
// Startpagina: groot logo (elders een smalle balk); een tik erop gooit de pijl opnieuw
if(HOME&&!tv){document.body.classList.add('home');const hin=document.querySelector('.hin');
  hin.querySelector('.logo').addEventListener('click',()=>{hin.classList.remove('gooi');void hin.offsetWidth;hin.classList.add('gooi')})}
(async()=>{
  if(tv){tvTO=setTimeout(()=>{tvSlow=true;renderTV()},10000);renderTV();stream();liveFetch();setInterval(()=>{if(KIJK||monLive()||Date.now()%15000<5000)liveFetch()},5000);return}
  if(HOME||SPELEN||CARR){ready=true;render();if(SPELEN)checkSessies();splInit();return}
  if(camOn&&kopCode)camStream();
  if(SPELP){S=DEF();S.kind='spel';try{const o=JSON.parse(localStorage.getItem('dartstruners-spel'));if(o&&o.spel){S.spel=o.spel;if(o.dout!==undefined)S.dout=o.dout;if(o.sound!==undefined)S.sound=o.sound;if(o.voice)S.voice=o.voice}}catch(e){}
    if(TRAIN)spTrain();
    try{const r=await fetch('/api/spel/top',{cache:'no-store'});topTake(await r.json());setNet(true)}catch(e){}
    ready=true;render();stream();splInit();return}
  try{const r=await fetch('/api/info',{cache:'no-store'});const d=await r.json();if(d&&typeof d.versie==='string')versie=d.versie;if(d&&typeof d.publicUrl==='string'&&/^https:\/\//.test(d.publicUrl))publicUrl=d.publicUrl}catch(e){}
  if(pin){await login(pin)}else{await loadState();ready=true;render()}
  stream();if(!tv){splInit();if(!SID){trnFetch(true);wedFetch(true)}}
})();

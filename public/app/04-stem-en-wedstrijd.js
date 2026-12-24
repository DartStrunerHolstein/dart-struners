/* ---------- stem en eigen geluiden ---------- */
let vNL=null,vEN=null,sheet=false;const clipUrl={};
const GOOD=/natural|online|neural|premium|enhanced|verbeterd|siri/i;
function best(vs,re,male){const m=vs.filter(v=>re.test(v.lang));if(!m.length)return null;
  const sc=v=>(GOOD.test(v.name)?4:0)+(male&&/male|daniel|arthur|george|oliver|ryan|thomas|alfie/i.test(v.name)&&!/female/i.test(v.name)?2:0)+(v.localService===false?1:0);
  return m.slice().sort((a,b)=>sc(b)-sc(a))[0]}
function pickVoice(){try{const vs=speechSynthesis.getVoices();
  vNL=best(vs,/^nl[-_]NL/i)||best(vs,/^nl/i);
  vEN=best(vs,/^en[-_]GB/i,true)||best(vs,/^en/i,true)}catch(e){}}
try{pickVoice();speechSynthesis.onvoiceschanged=pickVoice}catch(e){}
// Engels is standaard. Oude sessies bewaarden 'nl' ook als er nooit iets gekozen was; wie nu Nederlands kiest, krijgt 'nederlands'.
const caller=()=>S.voice!=='nederlands';
/* stemmenpakket: map met mp3's (darts-caller-namen: 0-180, gameshot, busted, yr_40, t20 ...), alleen op dit apparaat bewaard */
let pack={},packName='',packMsg='',aq=[],acur=null;
function packDb(){return new Promise((res,rej)=>{try{const r=indexedDB.open('dartstruners-stem',1);r.onupgradeneeded=()=>r.result.createObjectStore('pack');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
const packN=()=>Object.keys(pack).length;
function packClear(){Object.values(pack).forEach(l=>l.forEach(u=>URL.revokeObjectURL(u)));pack={};packName=''}
function packKey(n){const m=/^(.*)\.(mp3|wav|ogg|m4a|aac)$/i.exec(n);if(!m)return null;return m[1].toLowerCase().trim().split('+')[0].replace(/\s+/g,'_')}
async function packLoad(files){
  const fs=[...files].filter(f=>packKey(f.name)&&f.size<5e6);
  if(!fs.length){packMsg='Geen geluidsbestanden gevonden (mp3 of wav)';return}
  const dir=f=>(f.webkitRelativePath||'').split('/').slice(0,-1).join('/');
  const g={};fs.forEach(f=>(g[dir(f)]=g[dir(f)]||[]).push(f));
  const d=Object.keys(g).sort((a,b)=>g[b].length-g[a].length)[0],use=g[d];
  const map={};use.forEach(f=>(map[packKey(f.name)]=map[packKey(f.name)]||[]).push(f));
  packClear();packName=(d.split('/').pop()||'Eigen stem');
  Object.entries(map).forEach(([k,l])=>pack[k]=l.map(f=>URL.createObjectURL(f)));
  packMsg=packN()+' geluiden geladen';
  try{const db=await packDb(),st=db.transaction('pack','readwrite').objectStore('pack');st.clear();
    Object.entries(map).forEach(([k,l])=>st.put(l,k));st.put(packName,'__naam')}catch(e){packMsg+=' (niet bewaard in deze browser)'}}
async function packDel(){packClear();packMsg='Stemmenpakket verwijderd';try{const db=await packDb();db.transaction('pack','readwrite').objectStore('pack').clear()}catch(e){}}
(async()=>{try{const db=await packDb(),st=db.transaction('pack').objectStore('pack'),r=st.openCursor();
  r.onsuccess=()=>{const c=r.result;if(!c){if(packN()){if(tv&&!tvOn)renderTV();else if(sheet)renderOv()}return}
    if(c.key==='__naam')packName=c.value;else if(Array.isArray(c.value))pack[c.key]=c.value.map(b=>URL.createObjectURL(b));c.continue()}}catch(e){}})();
function packUrls(seqs){if(!packN()||!Array.isArray(seqs))return null;
  for(const q of seqs){if(Array.isArray(q)&&q.length&&q.every(k=>pack[k]))return q.map(k=>{const l=pack[k];return l[Math.floor(Math.random()*l.length)]})}return null}
/* ingebouwde omroepers: twee AI-stemmen, elke wedstrijd willekeurig één. De keuze volgt uit het kenmerk van de wedstrijd,
   zodat telefoon en monitor dezelfde stem laten horen. Per stem één bestand, pas opgehaald als er een spel open is. */
const OMR_N=2,OMR_V=2,omr={};
function omrNr(){const o=openId==='X'?[(S.carr&&S.carr.mid)||S.single.mid,S.single.names]:openId?[openId,S.tid,S.comp.players]:S.kind==='spel'?S.spel.order:S.kind==='killer'?[(S.killer||{}).oid]:[(S.countup||{}).oid];
  let h=2166136261;for(const c of JSON.stringify(o)||''){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,2246822507);return((h^h>>>13)>>>0)%OMR_N+1}
// Eerst de inhoudsopgave (klein), dan het hele bestand (5 MB). Zolang dat onderweg is, komt elk geluid los van de server.
async function omrLaad(n){const o=omr[n]=omr[n]||{u:{}};if(o.bezig||o.bin||o.t&&Date.now()-o.t<15000)return;o.bezig=true;
  const haal=async(e,f,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch((e==='namen'?'/stem/namen-'+n+'.json':'/stem/omroeper-'+n+'.'+e)+'?v='+OMR_V,{signal:c.signal});if(!r.ok)throw new Error(r.status);return await r[f]()}finally{clearTimeout(t)}};
  try{if(!o.x)o.x=await haal('json','json',20000);haal('namen','json',20000).then(x=>{o.nx=x},()=>{});o.bin=await omrBin(n,o)}catch(e){}
  o.bezig=false;o.t=Date.now()}
// Het grote bestand komt in één stroom binnen; wat al binnen is, is meteen te gebruiken. Is er nu een los geluid nodig (gHaal),
// dan gaat dat voor: de stroom stopt even en gaat daarna verder waar hij was. Klaar = bewaard op dit toestel, scheelt telkens 5 MB.
let omrNood=0,omrStop=null;
function omrVoorrang(d){omrNood+=d;if(d>0&&omrStop){omrStop.even=true;omrStop.abort()}}
async function omrBin(n,o){const url='/stem/omroeper-'+n+'.bin?v='+OMR_V,kast=typeof caches==='undefined'?null:await caches.open('ds-stem').catch(()=>null);
  if(kast)try{const r=await kast.match(url);if(r)return await r.blob()}catch(e){}
  if(!o.d){o.d=[];o.len=0}
  for(;;){
    while(omrNood>0)await new Promise(r=>setTimeout(r,100));
    const c=new AbortController(),t=setTimeout(()=>c.abort(),300000);omrStop=c;
    try{const r=await fetch(url,{signal:c.signal,headers:o.len?{Range:'bytes='+o.len+'-'}:{}});if(!r.ok)throw new Error(r.status);
      if(!r.body||!r.body.getReader)return await r.blob();
      if(o.len&&r.status!==206){o.d=[];o.len=0}
      const l=r.body.getReader();for(;;){const q=await l.read();if(q.done)break;o.d.push(q.value);o.len+=q.value.length}
      const b=new Blob(o.d);o.d=null;
      if(kast)try{for(const k of await kast.keys())if(!k.url.endsWith('?v='+OMR_V))await kast.delete(k);await kast.put(url,new Response(b))}catch(e){}
      return b}
    catch(e){if(!c.even)throw e}
    finally{clearTimeout(t);if(omrStop===c)omrStop=null}}}
function omrStuk(o,k){const[a,l]=o.x[k];if(o.bin)return o.bin.slice(a,a+l,'audio/mpeg');
  if(!o.d||a+l>o.len)return null;const u=[];let p=0;for(const d of o.d){if(p+d.length>a&&p<a+l)u.push(d.subarray(Math.max(0,a-p),a+l-p));p+=d.length}return new Blob(u,{type:'audio/mpeg'})}
function omrUrls(seqs){if(!caller()||!Array.isArray(seqs))return null;const n=omrNr(),o=omr[n];if(!o||!o.bin)omrLaad(n);if(!o||!o.x)return null;
  const nk=k=>/^[nv]:/.test(k)?naamKey(o.nx,k):k,q=seqs.filter(Array.isArray).map(q=>q.map(nk)).find(q=>q.length&&q.every(k=>k&&(k.startsWith('n_')||Object.hasOwn(o.x,k))));
  return q?q.map(k=>k.startsWith('n_')?'/stem/namen-'+n+'/'+k+'.mp3?v='+OMR_V:omrAdres(n,o,k)):null}
function omrAdres(n,o,k){if(o.u[k])return o.u[k];const b=omrStuk(o,k);return b?o.u[k]=URL.createObjectURL(b):'/stem/omroeper-'+n+'/'+k+'.mp3?v='+OMR_V}
// Namen in een zin: 'n:Naam' = voluit als die er is (game shot), anders de voornaam; 'v:Naam' = liever de voornaam (you require).
// Staat de naam niet in de lijst, dan valt de zin terug op dezelfde zin zonder naam.
function naamKey(x,k){if(!x)return null;const schoon=t=>'n_'+t.replace(/ß/g,'ss').replace(/[øØ]/g,'o').replace(/[łŁ]/g,'l').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,18);
  const t=k.slice(2).replace(/\(.*?\)/g,' ').trim(),h=[schoon(t),schoon(t.split(/\s+/)[0]||'')];if(k[0]==='v')h.reverse();return h.find(q=>Object.hasOwn(x,q))||null}
const spelOpen=()=>!!openId||(S.kind==='spel'||SPELP)&&SP().on||S.kind==='killer'&&KL().on||S.kind==='countup'&&CU().on;
setInterval(()=>{const aan=!!(tv?tvOn&&tvSound:S.sound&&ready)&&spelOpen();gWakker(aan||!!acur);if(aan&&S.carr)pijlLaad();
  if(aan&&caller()){omrLaad(omrNr());namenKlaar()}},1000);
// De namen van deze wedstrijd alvast ophalen, zodat ze zonder haperen klinken
let namenGed='';
function namenKlaar(){if(!gKlaar()||!openId)return;const n=omrNr(),o=omr[n];if(!o||!o.nx)return;let P=[];try{const L=live(openId);P=L.ps.map((_,i)=>sideName(L,i)).concat(KOP(openId)?S.single.team.flat():[])}catch(e){return}
  const g=n+JSON.stringify(P);if(g===namenGed)return;namenGed=g;
  for(const k of new Set(P.flatMap(p=>[naamKey(o.nx,'n:'+p),naamKey(o.nx,'v:'+p)])))if(k)gHaal('/stem/namen-'+n+'/'+k+'.mp3?v='+OMR_V).catch(()=>{})}
// Reserve voor toestellen zonder geluidsmotor: één vast audio-element, dat al eens na een tik speelde
const spk=new Audio();let aTok=0,spkVrij=false,aLaadt=false;
const STIL='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';
document.addEventListener('click',()=>{if(spkVrij||acur)return;spkVrij=true;spk.onended=spk.onerror=null;spk.src=STIL;spk.play().catch(()=>{if(!acur)spkVrij=false})},true);
function stopAudio(){aq=[];aTok++;aLaadt=false;if(acur){try{acur.pause()}catch(e){}acur=null}}
function nextAudio(wacht=true){const u=aq.shift(),t=++aTok;aLaadt=false;if(!u){acur=null;return}
  const go=()=>{if(t===aTok)nextAudio()};
  // Net ingedut (telefoontje, scherm uit)? Dan even wakker laten worden in plaats van meteen de reserve te gebruiken
  if(wacht&&gCtx&&!gKlaar()){acur={pause(){}};aLaadt=true;const weer=()=>{if(t===aTok){aq.unshift(u);nextAudio(false)}};
    try{const p=gCtx.resume();if(p&&p.then)p.then(weer,weer)}catch(e){}setTimeout(weer,600);return}
  if(gKlaar()){acur={pause(){}};aLaadt=true;
    const laat=setTimeout(go,8000); // komt een geluid niet binnen, dan door met het volgende
    if(aq.length)gHaal(aq[0]).catch(()=>{});
    gHaal(u).then(b=>{clearTimeout(laat);if(t!==aTok)return;aLaadt=false;
      const na=Math.max(0,pijlTot-Date.now())/1000;acur=gSpeel(b,gStem,go,na);setTimeout(go,(na+b.duration+1.5)*1000)}).catch(()=>{clearTimeout(laat);go()});
    return}
  acur=spk;spk.onended=go;spk.onerror=go;spk.src=u;spk.play().catch(go)
  // Blijft een geluid hangen (slechte verbinding, telefoontje)? Dan door met het volgende, anders bleef het daarna stil
  let was=-1;const w=setInterval(()=>{if(t!==aTok){clearInterval(w);return}if(spk.currentTime===was){clearInterval(w);go()}else was=spk.currentTime},4000)}
function playUrls(l,cut){if(cut)stopAudio();aq.push(...l);if(!acur)nextAudio()}
const DK=l=>l==='Mis'?[['outside'],['0']]:l==='Bull'?[['bullseye'],['50']]:l==='25'?[['bull'],['25']]:l[0]==='T'?[['t'+l.slice(1)]]:l[0]==='D'?[['d'+l.slice(1)]]:[['s'+l],[l]];
function say(t,cut,seqs,stil){
  if(!tv&&t&&!stil)ev(seqs?{k:'say',t:String(t),cut:!!cut,s:seqs}:{k:'say',t:String(t),cut:!!cut});
  if(tv?!tvSound:!S.sound)return;
  const pu=packUrls(seqs)||omrUrls(seqs);
  if(pu){try{if(speechSynthesis.speaking||speechSynthesis.pending)speechSynthesis.cancel()}catch(e){}
    if(/^(\d+|busted)$/.test(seqs[0][0])){aq=[];if(aLaadt)stopAudio()} // nieuwe score: wat nog wachtte is al oud nieuws. Wat al klinkt, maakt hij altijd af
    playUrls(pu,cut);return}
  if(cut)stopAudio();
  try{if(cut)speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);
    if(caller()){u.lang='en-GB';if(vEN)u.voice=vEN;u.rate=.9;u.pitch=.8}else{u.lang='nl-NL';if(vNL)u.voice=vNL;u.rate=1.05}
    speechSynthesis.speak(u)}catch(e){}
}
const EVENTS=[['180','180'],['ton','100 of meer'],['noscore','Geen score (0)'],['bust','Bust'],['leg','Leg gewonnen'],['match','Wedstrijd gewonnen']];
function play(evk,text,seqs){
  const u=clipUrl[evk];
  if(S.sound&&u){if(text)ev(seqs?{k:'say',t:String(text),cut:true,s:seqs}:{k:'say',t:String(text),cut:true});try{speechSynthesis.cancel()}catch(e){}stopAudio();try{const a=new Audio(u);a.play().catch(()=>say(text))}catch(e){say(text)}return true}
  say(text,false,seqs);return false;
}
const ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth'];
const T={
  dart:l=>caller()?(l==='Mis'?'miss':l==='Bull'?'bullseye':l==='25'?'twenty five':l[0]==='T'?'treble '+l.slice(1):l[0]==='D'?'double '+l.slice(1):l)
    :(l==='Mis'?'mis':l==='Bull'?'bull':l==='25'?'vijfentwintig':l[0]==='T'?'triple '+l.slice(1):l[0]==='D'?'dubbel '+l.slice(1):l),
  score:v=>caller()?(v===180?'One hundred and eighty!':String(v)):(v===180?'Honderdtachtig!':String(v)),
  noscore:()=>caller()?'No score':'Geen score',
  bust:()=>caller()?'No score':'Bust',
  leg:(w,n,x)=>caller()?`Game shot, and the ${ORD[n]||''} leg, ${w}! ${T.start(n+1,x)}`:`Game shot! Leg voor ${w}. ${x} begint.`,
  set:(w,n,x)=>caller()?`Game shot, and the ${ORD[n]||''} set, ${w}! ${T.start(1,x)}`:`Game shot! Set voor ${w}. ${x} begint.`,
  start:(n,x)=>caller()?`${ORD[n]?ORD[n]+' leg, ':''}${x} to throw first. Game on!`:`${x} begint. Daar gaan we!`,
  match:w=>caller()?`Game shot, and the match! ${w}`:`Game shot, en de wedstrijd! ${w} wint`,
  req:(n,r)=>caller()?`${n}, you require ${r}`:`${n}, nog ${r}`
};
function idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open('toernooi-geluid',1);r.onupgradeneeded=()=>r.result.createObjectStore('clips');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function clipPut(k,blob){if(clipUrl[k])URL.revokeObjectURL(clipUrl[k]);clipUrl[k]=URL.createObjectURL(blob);
  try{const d=await idb();d.transaction('clips','readwrite').objectStore('clips').put(blob,k)}catch(e){}}
async function clipDel(k){if(clipUrl[k])URL.revokeObjectURL(clipUrl[k]);delete clipUrl[k];
  try{const d=await idb();d.transaction('clips','readwrite').objectStore('clips').delete(k)}catch(e){}}
(async()=>{try{const d=await idb(),st=d.transaction('clips').objectStore('clips');
  EVENTS.forEach(([k])=>{const r=st.get(k);r.onsuccess=()=>{if(r.result){clipUrl[k]=URL.createObjectURL(r.result);if(sheet)renderOv()}}})}catch(e){}})();
function packHtml(){const n=packN();
  return`<div class="packbox"><p class="hint">${n?`<b>${esc(packName)}</b> · ${n} geluiden. Scores, bust, game shot en uitchecks klinken nu met deze stem.`:'Laad een map met geluidsbestanden van een darts-caller (bijvoorbeeld een Engelse caller van darts-caller). De bestanden blijven alleen op dit apparaat.'}</p>
  <div class="row"><label class="pick">Map kiezen<input type="file" data-pack webkitdirectory multiple hidden></label><label class="pick alt">Losse bestanden<input type="file" data-pack accept="audio/*,.mp3,.wav" multiple hidden></label>${n?`<button class="btn" data-a="packtest">▶ Test</button><button class="btn" data-a="packdel">Verwijder</button>`:''}</div>${packMsg?`<p class="hint">${esc(packMsg)}</p>`:''}</div>`}
function sheetHtml(){
  return`<div class="sheet"><h3>Stem</h3>
  <div class="mode"><button data-voice="nederlands" class="${caller()?'':'on'}">Nederlands</button><button data-voice="caller" class="${caller()?'on':''}">Omroeper (Engels)</button></div>
  <p class="hint">${caller()?'Roept om zoals op tv: het totaal van je beurt, "No score", "You require 40" en "Game shot". Elke wedstrijd hoor je willekeurig een van twee omroepers.':'De stem van je toestel noemt het totaal van je beurt en wat de volgende speler nog moet.'}</p>
  <h3>Eigen geluiden</h3>
  <p class="hint">Kies voor een moment een geluidsbestand van je telefoon, bijvoorbeeld je eigen opname. Dat speelt dan af in plaats van de stem. Geluiden blijven bewaard in deze browser.</p>
  <ul class="clips">${EVENTS.map(([k,l])=>`<li><div><b>${l}</b><small>${clipUrl[k]?'Eigen geluid':'Stem'}</small></div>
   <label class="pick">Kies<input type="file" accept="audio/*" data-clip="${k}" hidden></label>
   <button data-test="${k}"${clipUrl[k]?'':' disabled'} aria-label="Test ${l}">▶</button>
   <button data-rmclip="${k}"${clipUrl[k]?'':' disabled'} aria-label="Verwijder ${l}">×</button></li>`).join('')}</ul>
  <button class="btn pri" data-a="sheet" style="width:100%">Klaar</button></div>`;
}
document.addEventListener('change',e=>{const i=e.target;
  if(i.dataset&&i.dataset.import!==undefined&&i.files&&i.files[0]){importFile(i.files[0]);i.value='';return}
  if(i.dataset&&i.dataset.pack!==undefined&&i.files&&i.files.length){packMsg='Bezig met laden…';(tv?renderTV:renderOv)();packLoad(i.files).then(()=>{i.value='';(tv?renderTV:renderOv)()});return}
  if(!i.dataset||!i.dataset.clip||!i.files||!i.files[0])return;
  const f=i.files[0];if(f.size>5e6){msg='Bestand is te groot (max 5 MB)';renderOv();return}
  clipPut(i.dataset.clip,f).then(renderOv)});
const sideName2=(id,L,s)=>{const k=openId;openId=id;try{return sideName(L,s)}finally{openId=k}};
const sideName=(L,s)=>openId==='X'?S.single.names[s]:(isC(openId)?S.comp.players:S.seeds)[s?L.o.b:L.o.a];
// "Game shot, and the second leg, Patrick! Third leg, Frank to throw first. Game on!" – en korter als een naam niet bekend is
const legZin=(n,w,x)=>[['gs_'+n,'n:'+w,'ln_'+(n+1),'v:'+x,'start'],['gs_'+n,'n:'+w,'leg_'+(n+1)],['gs_'+n,'leg_'+(n+1)],['gs_'+n],['gameshot']];
function submit(v,ds){
  if(carrBlok())return;
  const L=live(openId);if(L.o.win!==null)return;
  if(!(v>=0&&v<=180)){msg='Maximaal 180 per beurt';buf='';renderOv();return}
  const rem=L.rem[L.cur],bust=v>rem||(S.dout&&rem-v===1)||(ds&&v===rem&&S.dout&&!ds[ds.length-1].dbl),out=!bust&&v===rem;
  const tr={leg:L.leg,side:L.cur,score:v,bust,out,d:ds?ds.map(dClean):null};if(KOP(openId))tr.w=thrW(L,L.cur);
  L.t.list.push(tr);darts=[];mod=1;edit=null;
  const who=sideName(L,L.cur);
  if(out){if(Array.isArray(L.r.s)){L.r.s[L.cur]++;L.r.sa=L.r.s[0];L.r.sb=L.r.s[1]}else L.r[L.cur?'sb':'sa']++;S.results[openId]=L.r;msg=`Leg voor ${who}!`
    // Lange majors: van oude legs hoeven we niet te bewaren waar elke pijl zat, dat scheelt veel verkeer op de telefoon
    if(S.carr)for(const x of L.t.list)if(x.leg<L.leg&&Array.isArray(x.d))for(const q of x.d){delete q.x;delete q.y}}
  else msg=bust?(ds&&v===rem?`Bust! Uitgooien moet op een dubbel. ${who} blijft op ${rem}`:`Bust! ${who} blijft op ${rem}`):'';
  buf='';save();render();
  if(out){const L2=live(openId);if(L2.o.win!==null){ev({k:SOLO(openId)?'leg':'match',who});play('match',T.match(who),[['matchshot','n:'+who],['matchshot'],['gameshot']])}else if(L2.o.z){ // sets: legs tellen per set opnieuw
      const z=L2.o.z,n=z.l[0]+z.l[1],set=!n,nx=thrName(L2,L2.cur);ev({k:'leg',who});if(set){msg=`Set voor ${who}!`;renderOv()}
      play('leg',set?T.set(who,z.s[0]+z.s[1],nx):T.leg(who,n,nx),set?[['gameshot','n:'+who,'ln_1','v:'+nx,'start'],['gameshot','leg_1'],['gameshot']]:legZin(n,who,nx))}
    else{ev({k:'leg',who});const n=L.leg+1,nx=thrName(L2,L2.cur);play('leg',T.leg(who,n,nx),legZin(n,who,nx))}}
  else{let clip=false;const sk=[[String(v)]];
    if(bust){ev({k:'bust',who});clip=play('bust',T.bust(),[['busted'],['0']])}
    else if(v===180){ev({k:'180',who});clip=play('180',T.score(v),sk)}else if(v===0)clip=play('noscore',T.noscore(),sk);else if(v>=100){ev({k:'ton',who,v});clip=play('ton',T.score(v),sk)}else say(T.score(v),false,sk);
    const L2=live(openId),nx=L2.cur,r2=L2.rem[nx];if(!clip&&r2<=170&&checkout(r2))say(T.req(thrName(L2,nx),r2),false,[['v:'+thrName(L2,nx),'yr_'+r2],['yr_'+r2],['you_require',String(r2)]])}
}
function dart(n){
  if(carrBlok())return;
  sender=true;
  const L=live(openId);if(L.o.win!==null)return;
  if(n===25&&mod===3){msg='Triple bull bestaat niet';renderOv();return}
  const v=n*mod,lab=n===0?'Mis':n===25?(mod===2?'Bull':'25'):(mod===3?'T':mod===2?'D':'')+n;
  const d={lab,v,dbl:mod===2};if(camXY){d.x=camXY.x;d.y=camXY.y}camXY=null;mod=1;msg='';
  if(edit!==null&&darts[edit]){msg=`Pijl ${edit+1} aangepast: ${darts[edit].lab} → ${lab}`;darts[edit]=d;edit=null}else darts.push(d);
  // per pijl wordt niets meer gezegd; alleen de score van de hele beurt
  evalTurn(L);
}
function evalTurn(L,force){
  const sum=darts.reduce((q,x)=>q+x.v,0),left=L.rem[L.cur]-sum;
  if(force||left<0||(S.dout&&left===1)||left===0||darts.length===3){const m=msg,side=L.cur;submit(sum,darts);if(m&&!msg){msg=m;renderOv()}camTurnDone(side);return}
  renderOv();
}
function undo(){
  if(carrUndo()){renderOv();return}
  if(darts.length){darts.pop();edit=null;msg='';renderOv();return}
  const L=live(openId),x=L.t.list.pop();if(!x)return;
  if(x.out){L.r[x.side?'sb':'sa']=Math.max(0,L.r[x.side?'sb':'sa']-1);S.results[openId]=L.r}
  edit=null;
  if(S.inmode==='pijl'&&x.d&&x.d.length&&typeof x.d[0]==='object'){darts=x.d.map(q=>({...q}));msg='Beurt terug. Tik op de pijl die fout is.'}
  else msg='Laatste beurt teruggedraaid';
  buf='';save();render();
}
let monLocal=false; // dit apparaat toont tijdelijk het monitorscherm (spelen met groot scherm, terug om aan te passen)
function monOpen(){monLocal=true;tvOn=true;tvGot=true;try{if(innerWidth>900&&!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}renderTV()}
function monClose(){monLocal=false;tvFx=null;document.body.classList.remove('tvm');const el=document.getElementById('tv');if(el){el.hidden=true;el.innerHTML=''}renderOv()}
function renderOv(){
  if(tv){renderTV();return}
  carrKlaar();
  if(monLocal){push();if(openId||(S.kind==='spel'||SPELP)&&SP().on||SP().done||S.kind==='killer'&&(KL().on||KL().done)||S.kind==='countup'&&(CU().on||CU().done))renderTV();else monClose();return}
  push();
  const ov=document.getElementById('ov');
  if((admin||SPELP)&&!openId&&(S.kind==='spel'||SPELP)&&SP().on&&!spHidden){ov.hidden=false;document.body.style.overflow='hidden';ov.innerHTML=spOv();return}
  if(admin&&!openId&&S.kind==='killer'&&KL().on&&!klHidden){ov.hidden=false;document.body.style.overflow='hidden';ov.innerHTML=klOv();return}
  if(admin&&!openId&&S.kind==='countup'&&CU().on&&!cuHidden){ov.hidden=false;document.body.style.overflow='hidden';ov.innerHTML=cuOv();return}
  const go=openId&&getO(openId);
  if(!admin||!go||typeof go.a!=='number'||typeof go.b!=='number'){openId=null;ov.hidden=true;ov.innerHTML='';document.body.style.overflow='';return}
  ov.hidden=false;document.body.style.overflow='hidden';
  const L=live(openId),o=L.o,done=o.win!==null,need=o.need,bo=openId==='X'?S.single.bo:isC(openId)?5:openId==='F'?S.boF:S.bo,ps=L.ps;
  const dsum=darts.reduce((q,x)=>q+x.v,0);if(!done)L.rem[L.cur]-=dsum;const dleft=3-darts.length;
  const panel=i=>{const on=!done&&!L.bull&&L.cur===i,ck=on?ckFor(L.rem[i],dleft,thrName(L,i)):'';
    return`<div class="pp${on?' on':''}${done&&o.win===ps[i]?' won':''}"><div class="pn">${pn(ps[i])}</div>${KOP(openId)?`<div class="pkop">${S.single.team[i].map((n,j)=>`<span class="${!done&&!L.bull&&thrW(L,i)===j?'nu':''}">${esc(n)}</span>`).join('')}</div>`:''}
    <div class="lg">${legVak(L,i)}</div>
    <div class="rem">${L.rem[i]}</div><div class="ck">${ck?'Uit: '+ck:'&nbsp;'}</div>
    <div class="av"><span><small>PIJLEN</small>${L.st[i].darts+(on?darts.length:0)}</span><span><small>LAATSTE</small>${L.st[i].last}</span><span><small>GEM.</small>${gemNu(L,i)}</span></div></div>`};
  const hist=L.lt.slice(-6).reverse().map(x=>`<li><span>${turnName(x)?esc(turnName(x)):pn(ps[x.side])}${x.d?` <em>${x.d.map(q=>esc(q.lab||q)).join(' · ')}</em>`:''}</span><b>${x.bust?'Bust':x.score}</b></li>`).join('');
  const remC=L.rem[L.cur];
  const chips=[...(remC<=170&&checkout(remC)?[['Uit '+remC,remC]]:[]),...[26,41,45,60,81,85,100,140,180].map(v=>[v,v])];
  ov.innerHTML=`<div class="ovb">
   <div class="ovh"><span>${SOLO(openId)?'Solo · '+o.need+(o.need>1?' legs':' leg'):openId==='X'?(S.carr?esc(S.carr.titel||'Carrière'):XML[XM()]):isC(openId)?'Competitie · ronde '+cMatches()[+openId.slice(1)].rd:openId==='F'?'Finale':openId}${SOLO(openId)?'':' · '+boTekst(bo)} · ${S.game} · ${S.dout?'dubbel uit':'enkel uit'}</span><span class="ovr"><button class="snd${S.sound?' on':''}" data-a="sound" aria-label="Geluid ${S.sound?'uit':'aan'}zetten" aria-pressed="${S.sound?'true':'false'}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${S.sound?'<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>':'<path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg></button><button class="snd" data-a="monlocal" title="Groot scherm met dartbord">Monitor</button>${camBtn()}<button class="snd" data-a="sheet" aria-label="Geluiden instellen">Stem</button><button class="x" data-a="close" aria-label="Sluiten">×</button></span></div>${camInfo()}${ikHtml()}
   ${sheet?sheetHtml():''}${sheet?'':`<div class="pl${SOLO(openId)?' solo':''}${L.n===3?' n3':''}">${SOLO(openId)?panel(0):ps.map((_,i)=>panel(i)).join('')}</div>
   ${done?`<div class="wonb">${SOLO(openId)?`<small>Solo klaar</small><div class="cn">${o.need} ${o.need>1?'legs':'leg'}</div><p>${L.t.list.reduce((q,x)=>q+(x.d&&x.d.length?x.d.length:3),0)} pijlen · gemiddelde ${gemNu(L,0)}</p>`:`<small>Wedstrijd gewonnen</small><div class="cn">${pn(o.win)}</div><p>${legsTxt(L)} in ${L.o.z?'sets':'legs'}</p>${matchSum(openId)}`}<div class="row">${S.carr?carrKnop():openId==='X'?'<button class="btn pri" data-a="rematch">'+(SOLO(openId)?'Nog een keer':'Nog een wedstrijd')+'</button><button class="btn" data-a="close">Sluiten</button>':'<button class="btn pri" data-a="close">Terug naar '+(isC(openId)?'competitie':'bracket')+'</button>'}<button class="btn" data-a="undo">Laatste beurt terug</button></div></div>`:L.bull?`
   <div class="bullb"><h3>Bullen</h3><p>${L.n===3?'Alle drie gooien':KOP(openId)?'Uit elk koppel gooit één speler':'Beide spelers gooien'} één pijl op de bull. Wie het dichtst bij zit, begint de eerste leg. Daarna wisselt het per leg.</p>
   ${bullCamHtml(L,false)}${camOn||(L.t&&L.t.bd)?'<p class="bdor">Of kies zelf wie begint:</p>':''}
   <div class="bullk">${ps.map((p,i)=>`<button class="btn ${camOn?'':'pri'}" data-bull="${i}">${pn(p)}</button>`).join('')}</div>
   <button class="btn" data-bull="0" data-skip="1">Overslaan, ${pn(ps[0])} begint</button></div>`:`
   <div class="mode"><button data-mode="pijl" class="${S.inmode==='pijl'?'on':''}">Per pijl</button><button data-mode="beurt" class="${S.inmode==='beurt'?'on':''}">Per beurt</button></div>
   ${S.inmode==='pijl'?`
   <div class="disp"><small>${esc(thrName(L,L.cur)||"")} gooit · ${legNr(L)}</small><div class="slots">${[0,1,2].map(i=>darts[i]?`<button data-slot="${i}" class="f${edit===i?' ed':''}" aria-label="Pijl ${i+1} wijzigen">${esc(darts[i].lab)}<small>${edit===i?'kies nieuw':'wijzig'}</small></button>`:`<span>pijl ${i+1}</span>`).join('')}</div><div class="dr"><div class="msg">${edit!==null?`Kies de juiste waarde voor pijl ${edit+1}`:(msg?`<span class="warn">${esc(msg)}</span>`:'Deze beurt '+dsum)}</div>${darts.length&&edit===null?'<button class="done" data-a="commit">Beurt klaar</button>':''}</div></div>
   <div class="mods">${[[1,'Single'],[2,'Dubbel'],[3,'Triple']].map(([m,l])=>`<button data-mod="${m}" class="${mod===m&&m>1?'on':''}">${l}</button>`).join('')}</div>
   <div class="nums">${Array.from({length:20},(_,i)=>`<button data-n="${i+1}">${mod===3?'T':mod===2?'D':''}${i+1}</button>`).join('')}<button data-n="25" class="w2">${mod===2?'Bull 50':'25'}</button><button data-n="0" class="w2">Mis</button><button data-a="undo" class="w1" aria-label="Pijl terug">⌫</button></div>`:`
   <div class="disp"><small>${esc(thrName(L,L.cur)||"")} gooit · ${legNr(L)}${L.lt.length?'':' · begint'}</small><div class="big">${buf||'0'}</div><div class="msg">${esc(msg)}</div></div>
   <div class="chips">${chips.map(([l,v])=>`<button data-q="${v}"${typeof l==='string'?' class="uit"':''}>${l}</button>`).join('')}</div>
   <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-k="${n}">${n}</button>`).join('')}<button data-k="del" aria-label="Wis">⌫</button><button data-k="0">0</button><button data-k="ok" class="ok">OK</button></div>`}
   ${S.inmode==='beurt'?`<div class="row" style="justify-content:space-between"><button class="btn" data-a="undo"${L.t.list.length?'':' disabled'}>Ongedaan maken</button><button class="btn" data-q="0">Niks gegooid</button></div>`:''}`}
   ${hist?`<ul class="hist">${hist}</ul>`:''}
  `}</div>`;
}
document.addEventListener('keydown',e=>{
  if(tv||!openId)return;
  if(e.key==='Escape'){openId=null;render();return}
  if(S.inmode==='pijl')return;
  if(/^[0-9]$/.test(e.key)&&buf.length<3){buf+=e.key;msg='';renderOv()}
  else if(e.key==='Backspace'){buf=buf.slice(0,-1);renderOv()}
  else if(e.key==='Enter'){e.preventDefault();submit(+(buf||0))}
});


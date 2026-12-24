/* ---------- camera's: pijlen van Autodarts via het doorgeefprogramma ---------- */
// De laptop toont een koppelcode (bijv. K7P2); de telefoon luistert met die code mee.
const CAMK='dartstruners-cam'+(SID?'-'+SID:''),KOPK='dartstruners-koppel';
let cam={seq:-1,at:0,st:null,ev:[]},camOn=false,camLast=null,camSkew=0,kopCode='',kopAsk=false,kopErr='',camLoop=false;
try{camOn=localStorage.getItem(CAMK)==='1';kopCode=localStorage.getItem(KOPK)||''}catch(e){}
if(!kopCode)camOn=false;
// Laptop verbonden? Een nieuw doorgeefprogramma meldt zich elke hb ms (dan na 3 gemiste keren rood); een oud elke 10 s (dan na 35 s)
const camLim=()=>cam.st&&+cam.st.hb>=1000?Math.max(10000,+cam.st.hb*3):35000;
const camLive=()=>!!(cam.at&&Date.now()-camSkew-cam.at<camLim());
// Alleen opnieuw tekenen als er iets zichtbaars verandert (niet bij elk teken van leven van de laptop)
const camSig=()=>JSON.stringify([camLive(),cam.st,cam.own,cam.foto&&cam.foto.v,camLast]);
// Eén apparaat per camera telt de pijlen; dit apparaat heeft een vaste eigen id
const DEV=(()=>{try{let d=localStorage.getItem('dartstruners-dev');if(!/^[a-z0-9]{10}$/.test(d||'')){d=Math.random().toString(36).slice(2,12).replace(/[^a-z0-9]/g,'x').padEnd(10,'x');localStorage.setItem('dartstruners-dev',d)}return d}catch(e){return Math.random().toString(36).slice(2,12).padEnd(10,'x')}})();
let camClaim=false,camWasMine=false;
const camMine=()=>cam.own===DEV;
function camTake(c){if(!c||typeof c!=='object'||(c.seq===cam.seq&&c.b===cam.b&&c.own===cam.own))return false;
  const prevB=cam.b,newBoot=!!(prevB&&c.b&&c.b!==prevB);
  const fv=cam.foto&&cam.foto.v;cam={b:c.b||'',seq:+c.seq||0,at:+c.at||0,own:typeof c.own==='string'?c.own:'',st:c.st&&typeof c.st==='object'?c.st:null,ev:Array.isArray(c.ev)?c.ev:[],foto:c.foto&&typeof c.foto==='object'&&+c.foto.v>0?{v:+c.foto.v,n:Math.max(1,Math.min(6,+c.foto.n||1)),p:String(c.foto.p||''),w:!!c.foto.w,z:+c.foto.z>=.9&&+c.foto.z<=2.4?+c.foto.z:1.33,at:+c.foto.at||0}:null};
  if(monLocal&&cam.foto&&(cam.foto.v!==fv||cam.b!==prevB))bordFotoHaal();
  let evs=cam.ev.filter(e=>e&&typeof e.id==='number').sort((a,b)=>a.id-b.id);
  if(camLast===null){camLast=evs.reduce((m,e)=>Math.max(m,e.id),0);return true}
  // De server is opnieuw gestart: de nummers beginnen weer bij 1. Alleen pijlen van de laatste 20 seconden nog meenemen
  if(newBoot){camLast=0;const now=+c.now||0;evs=evs.filter(e=>!now||now-(+e.at||0)<20000)}
  const wasMine=camWasMine,mine=camMine();camWasMine=mine;
  if(newBoot)camAp=0;
  // Net de teller geworden? Dan ook de pijlen tellen die de vorige teller gemist heeft (vanaf 'from')
  const fromId=mine&&!wasMine&&typeof c.from==='number'?c.from:null;
  const nowS=+c.now||0,nw=evs.filter(e=>fromId!==null?e.id>fromId&&e.id>camAp&&(e.id>camLast||!nowS||nowS-(+e.at||0)<30000):e.id>camLast);
  if(nw.length)camLast=Math.max(camLast,...nw.map(e=>e.id));
  if(camOn&&(admin||SPELP)&&!tv&&mine){nw.forEach(camApply);if(nw.length)camAp=Math.max(camAp,...nw.map(e=>e.id))}
  return true}
// Scherm aan laten zolang de camera meetelt of de monitor-weergave open is (anders slaapt de telefoon en mist hij pijlen)
let wakeL=null;
async function wakeSync(){const want=(camOn||monLocal)&&document.visibilityState==='visible';
  try{if(want&&!wakeL&&navigator.wakeLock){wakeL=await navigator.wakeLock.request('screen');wakeL.addEventListener('release',()=>{wakeL=null})}
    else if(!want&&wakeL){const w=wakeL;wakeL=null;await w.release()}}catch(e){wakeL=null}}
document.addEventListener('visibilitychange',()=>{wakeSync();if(document.visibilityState!=='visible')camRelease();camKick();if(document.visibilityState==='visible'&&camOn&&!camLoop)camStream()});
addEventListener('pagehide',camRelease);setInterval(camKick,1500);
// Valt de laptop weg, dan komt er niets meer binnen: daarom zelf elke 2 s kijken of de status omslaat
let camLiveR=null;setInterval(()=>{if(!camOn){camLiveR=null;return}const l=camLive();if(camLiveR!==null&&l!==camLiveR)renderOv();camLiveR=l},2000);
setInterval(wakeSync,5000);
// Alleen een apparaat dat de wedstrijd echt open heeft (en zichtbaar is) mag de pijlen tellen. Een telefoon met de app
// op de startpagina of op de achtergrond meldt zich niet aan, anders telt de laptop niets en raken pijlen kwijt.
const camElig=()=>!!(camOn&&(admin||SPELP)&&!tv&&document.visibilityState==='visible'&&(openId||((S.kind==='spel'||SPELP)&&SP().on)||(!SPELP&&S.kind==='killer'&&KL().on)||(!SPELP&&S.kind==='countup'&&CU().on)));
let camAp=0; // tot welke pijl (id) dit apparaat geteld heeft
let camAC=null,camReqElig=null,camReqMon=null;
function camKick(){if(camAC&&(camReqElig!==camElig()||camReqMon!==monLocal)){try{camAC.abort()}catch(e){}}}
function camRelease(){if(kopCode&&cam.own===DEV)try{fetch('/api/koppel/code/'+encodeURIComponent(kopCode)+'/wait?bv=-1&rel='+DEV+'&ap='+camAp,{cache:'no-store',keepalive:true}).catch(()=>{})}catch(e){}}
async function camStream(){if(camLoop)return;camLoop=true;const code=kopCode;
  while(camOn&&kopCode===code){
    try{const cl=camClaim;camClaim=false;const el=camElig();camReqElig=el;camReqMon=monLocal;camAC=new AbortController();
      const r=await fetch('/api/koppel/code/'+encodeURIComponent(code)+'/wait?bv='+cam.seq+'&bb='+encodeURIComponent(cam.b||'')+'&ow='+encodeURIComponent(cam.own||'')+(el?'&d='+DEV:(cam.own===DEV?'&rel='+DEV:''))+(cam.own===DEV?'&ap='+camAp:'')+(cl&&el?'&claim=1':'')+(monLocal?'&f=1':''),{cache:'no-store',signal:camAC.signal});
      if(r.status===404){kopErr='Deze koppelcode bestaat niet (meer). Kijk op de laptop welke code er staat.';camOn=false;kopAsk=true;try{localStorage.setItem(CAMK,'0')}catch(_){}renderOv();break}
      if(!r.ok)throw new Error(r.status);
      const sk=r.headers.get('date');if(sk){const t=Date.parse(sk);if(t)camSkew=Date.now()-t}
      const s0=camSig();if(camTake(await r.json())&&camSig()!==s0)renderOv();
    }catch(e){if(!(e&&e.name==='AbortError'))await new Promise(r=>setTimeout(r,2000))}
    finally{camAC=null}}
  camLoop=false}
// Hoeveel pijlen Autodarts in zijn huidige beurt al heeft gezien (0–3)
let camRound=0,camResetAt=0;
function camReset(){if(!camOn||!kopCode)return;const now=Date.now();if(now-camResetAt<2500)return;camResetAt=now;camRound=0;
  fetch('/api/koppel/code/'+kopCode+'/reset',{method:'POST'}).catch(()=>{})}
// Beurt is in de app klaar, maar Autodarts wacht nog op pijlen (gemiste pijl met de hand ingevuld, uitgooien of bust)
// Beurt klaar met minder dan 3 pijlen (uitgooien, bust, Mis met de hand)? NIET resetten: een reset terwijl de pijlen nog in het bord
// zitten laat Autodarts 20-50 s op oranje hangen. Autodarts ziet het uittrekken zelf en staat dan binnen een paar seconden weer klaar.
function camTurnDone(side){}
// ---------- bullen met de camera ----------
// Pijlen van het bullen staan in turns[id].bd = {kant: {r, lab, x, y}}; r = afstand tot het midden (1 = buitenrand dubbel = 17 cm)
const bdLab=(n,m)=>n===0?'Mis':n===25?(m>=2?'Bull':'25'):(m===3?'T':m===2?'D':'')+n;
function bdR(e,n,m){if(typeof e.x==='number'&&typeof e.y==='number')return Math.hypot(e.x,e.y);
  return n===0?9:n===25?(m>=2?0.02:0.065):m===3?0.6:m===2?0.98:0.4}
// Welke speler hoort bij welke pijl van Autodarts (pijl 1/2/3). Niet op pijlnummer gokken: haalt iemand zijn pijl
// eruit, dan begint Autodarts weer bij pijl 1. De pijlen gaan daarom in volgorde van binnenkomst naar de spelers.
let bdMap={};
function bullCam(e,n,m){const L=live(openId),ik=ikSide(),N=L.ps.length;
  if(e.k==='takeout'){bdMap={};return}
  if(e.k!=='dart'&&e.k!=='fix')return;
  const bd=L.t.bd=Object.assign({},L.t.bd||{}),i=e.i|0;let side;
  if(ik!==null)side=ik;
  else if(e.k==='fix'){side=bdMap[i];if(side===undefined)return}
  else{side=bdMap[i]!==undefined&&!bd[bdMap[i]]?bdMap[i]:L.ps.findIndex((_,k)=>!bd[k]);if(side<0)return; // al compleet: eerst opnieuw bullen
    bdMap[i]=side}
  if(side<0||side>=N)return;
  bd[side]={r:bdR(e,n,m),lab:bdLab(n,m)};if(typeof e.x==='number'&&typeof e.y==='number'){bd[side].x=e.x;bd[side].y=e.y}
  S.turns[openId]=L.t;sender=true;save();render()}
function bullRes(L){const bd=L.t&&L.t.bd;if(!bd)return null;const N=L.ps.length,got=Object.keys(bd).filter(k=>+k<N).length;
  if(got<N)return{done:false,got};
  const order=L.ps.map((_,i)=>i).sort((a,b)=>bd[a].r-bd[b].r);
  const tie=bd[order[1]].r-bd[order[0]].r<0.006;return{done:true,win:tie?null:order[0],tie}}
const bdCm=r=>r>=1.3?'naast het bord':(r*17).toFixed(1).replace('.',',')+' cm';
function bullCamHtml(L,big){if(!camOn&&!(L.t&&L.t.bd))return'';const bd=(L.t&&L.t.bd)||{},R=bullRes(L);
  const rows=L.ps.map((p,i)=>{const d=bd[i],w=R&&R.done&&R.win===i;return`<li class="${w?'w':''}"><span>${i+1}. ${pn(p)}</span><b>${d?esc(d.lab)+' · '+bdCm(d.r):'<i>wacht op pijl…</i>'}</b></li>`}).join('');
  const act=R&&R.done?(R.tie?`<p class="bdmsg">Gelijk! Gooi nog een keer.</p><div class="${big?'tvact':'bullk'}"><button class="${big?'pri':'btn pri'}" data-a="bullre">Opnieuw bullen</button></div>`
    :`<p class="bdmsg"><b>${pn(L.ps[R.win])}</b> zit het dichtst bij en begint.</p><div class="${big?'tvact':'bullk'}"><button class="${big?'pri':'btn pri'}" data-bull="${R.win}">Start · ${pn(L.ps[R.win])} begint</button><button class="${big?'':'btn'}" data-a="bullre">Opnieuw bullen</button></div>`)
    :`<p class="bdmsg">De camera telt mee. Gooi in deze volgorde: ${L.ps.map(p=>pn(p)).join(', dan ')}.</p>`;
  return`<ul class="bdl">${rows}</ul>${act}`}
function camApply(e){
  const n=e.m===0?0:e.n,m=e.n===25?(e.m>=2?2:1):Math.max(1,e.m);
  if(e.k==='dart')camRound=Math.min(3,(e.i|0)+1);else if(e.k==='takeout')camRound=0;
  // killer
  if(!openId&&!SPELP&&S.kind==='killer'&&KL().on){klXY=typeof e.x==='number'&&typeof e.y==='number'?{x:e.x,y:e.y}:null;klCam(e,n,m);klXY=null;return}
  // count-up
  if(!openId&&!SPELP&&S.kind==='countup'&&CU().on){cuXY=typeof e.x==='number'&&typeof e.y==='number'?{x:e.x,y:e.y}:null;cuCam(e,n,m);cuXY=null;return}
  // checkout-spel
  if(!openId&&(S.kind==='spel'||SPELP)&&SP().on){const p=SP();
    if(e.k==='dart'){spMod=n===0?1:m;spDart(n)}
    else if(e.k==='fix'&&p.darts[e.i]){p.darts.splice(e.i);spMod=n===0?1:m;spDart(n)}
    else if(e.k==='takeout'){let g=0;while(SP().on&&SP().darts.length&&g++<3)spDart(0)}
    return}
  if(!openId)return;const L=live(openId);if(L.o.win!==null)return;
  if(L.bull){bullCam(e,n,m);return}
  const ik=ikSide();if(ik!==null&&L.cur!==ik)return; // niet mijn beurt: dit bord telt nu niet mee
  camXY=typeof e.x==='number'&&typeof e.y==='number'?{x:e.x,y:e.y}:null;
  if(e.k==='dart'){if(S.inmode!=='pijl'){S.inmode='pijl';buf=''}sender=true;edit=null;mod=n===0?1:m;dart(n)}
  else if(e.k==='fix'){if(darts[e.i]){edit=e.i;mod=n===0?1:m;dart(n)}}
  else if(e.k==='takeout'){if(darts.length){edit=null;evalTurn(live(openId),true)}}
  camXY=null;
}
// Samen op afstand: elk apparaat telt met zijn eigen bord alleen in de beurt van 'zijn' speler
const IKK=()=>'dartstruners-ik-'+(SID||'main')+'-'+openId;
function ikSide(){if(CARRW())return 0;try{const v=localStorage.getItem(IKK());return v==='0'?0:v==='1'?1:v==='2'?2:null}catch(e){return null}}
function ikHtml(){if(!camOn||!openId||SOLO(openId)||CARRW())return'';const L=live(openId),ik=ikSide();
  return`<div class="ikben"><span>Mijn camera telt voor:</span>${L.ps.map((p,i)=>`<button data-ik="${i}" class="${ik===i?'on':''}">${pn(p)}</button>`).join('')}<button data-ik="" class="${ik===null?'on':''}">${L.n===3?'Iedereen':'Allebei'}</button></div>`}
function camBtn(){const ok=camLive();
  return`<button class="snd cam${camOn?' on':''}" data-a="cam" aria-pressed="${camOn}" title="${camOn?'Camera telt mee op dit apparaat':'Camera tellen aanzetten'}"><i class="dot ${camOn?(ok?(cam.st&&cam.st.running===false?'warn':'ok'):'bad'):''}"></i>Camera</button>`}
// Je echte bord op de monitor: het rechtgetrokken beeld van Autodarts met je eigen pijlen erin (na elke pijl een nieuw beeld).
// Het beeld wordt eerst helemaal opgehaald en dan pas getoond, zodat het bord niet knippert.
let bordFoto=null;
async function bordFotoHaal(){const f=cam.foto,code=kopCode;if(!f||!f.w||!code)return;
  try{const r=await fetch('/api/koppel/code/'+encodeURIComponent(code)+'/foto/0?v='+f.v+'&b='+encodeURIComponent(cam.b||''));if(!r.ok)return;
    const u=URL.createObjectURL(await r.blob()),im=new Image();im.src=u;try{await im.decode()}catch(e){URL.revokeObjectURL(u);return}
    if(cam.foto!==f&&cam.foto&&cam.foto.v!==f.v||code!==kopCode){URL.revokeObjectURL(u);return}
    const oud=bordFoto;bordFoto={u,z:f.z,at:f.at,code};if(oud)setTimeout(()=>URL.revokeObjectURL(oud.u),3000);renderTV()}catch(e){}}
// Mag het echte bord getoond worden? Alleen als de pijlen die er staan ook van deze camera komen (dus niet bij de computer of een
// tegenstander op afstand), de laptop verbonden is en de beelden bijblijven. Anders tekent de monitor het bord zelf.
function bordEcht(cur){const f=bordFoto;if(!f||!monLocal||!camOn||f.code!==kopCode||!camLive())return null;
  const ev=cam.ev.filter(e=>e&&(e.k==='dart'||e.k==='fix')),nu=Date.now()-camSkew;
  if(ev.some(e=>+e.at>f.at&&nu-e.at>8000))return null;
  const van=d=>ev.slice(-6).some(e=>typeof d.x==='number'&&typeof e.x==='number'?Math.abs(e.x-d.x)<.002&&Math.abs(e.y-d.y)<.002:typeof d.x!=='number'&&e.name===d.lab&&nu-e.at<90000);
  return!(cur||[]).length||cur.some(van)?f:null}
// Melding als Autodarts blijft hangen, niet gekalibreerd is of niet bereikbaar is (kalibreren doe je in Autodarts zelf)
let camWarnX='';
function camWarn(big){if(!camOn||!camLive())return'';const st=cam.st||{},kb='';
  if((!st.gz||st.gz==='ok')&&!kb)return'';if(big&&camWarnX===(st.gz||'')+(st.gm||'')+(st.kb||''))return'';
  const t=st.gz&&st.gz!=='ok'?esc(st.gm||'Autodarts telt niet goed.'):'';
  return`<div class="${big?'tvwarn':'camwarn'}" role="alert"><b>⚠ Autodarts</b><span>${t}${t&&kb?' ':''}${esc(kb)}</span>${st.gz==='weg'||st.gz==='dubbel'?'':`<span class="cwb"><button type="button" class="${big?'':'lnk'}" data-a="camreset">Resetten</button></span>`}${big?'<button type="button" class="tvwx" data-a="camwarnx" aria-label="Melding sluiten">×</button>':''}</div>`}
function camInfo(){
  if(kopAsk)return`<form class="kopf" id="kopf"><b>Camera koppelen</b><span>Start op de laptop bij het bord <em>Start DartStrunersCamera</em> en typ de code die daar staat.</span>
    <div class="row"><input id="kopin" maxlength="4" placeholder="bijv. K7P2" autocomplete="off" autocapitalize="characters" value="${esc(kopCode)}" aria-label="Koppelcode"><button class="btn pri" type="submit">Koppelen</button><button class="btn" type="button" data-a="kopno">Annuleren</button></div>
    ${bordStartHtml()}${kopErr?`<span class="cerr">${esc(kopErr)}</span>`:''}</form>`;
  if(!camOn)return'';const ok=camLive(),st=cam.st;
  if(ok&&!camMine())return`<div class="camwarn"><b>Camera telt op een ander apparaat</b><span>Een andere telefoon of laptop met deze koppelcode telt de pijlen al. Zo telt niets dubbel.</span><span class="cwb"><button type="button" class="lnk" data-a="camclaim">Hier laten tellen</button></span></div>`;
  // Statusbalk: groen = telt mee, oranje = laptop verbonden maar Autodarts telt niet, rood = geen verbinding met de laptop
  const stil=ok&&st&&st.running===false,k=!ok?'bad':stil?'warn':'ok';
  const kop=!ok?'Geen verbinding met de laptop':stil?'Autodarts staat stil':'Camera telt mee';
  const uitleg=!ok?'Code '+esc(kopCode)+'. Staat Start DartStrunersCamera aan en heeft de laptop internet? Tot die tijd vul je zelf in.':stil?'De laptop is verbonden, maar Autodarts telt niet. Zet Autodarts op Start.':'Klopt een pijl niet? Tik op het vakje om hem te verbeteren.';
  return`${camWarn(false)}<div class="caminfo ${k}" role="status"><b><i class="cdot"></i>${kop}</b><span>${uitleg}</span>${ok?'':bordStartHtml()}<span class="cwb">${ok?'<button type="button" class="lnk" data-a="camreset">Autodarts resetten</button> · ':''}<button type="button" class="lnk" data-a="kopnew">Andere code</button></span></div>`}
// Knop 'Programma starten': opent het doorgeefprogramma op deze laptop via de link dartstruners-bord:// (zie bord/LEESMIJ.md).
// Alleen op een Windows-computer; op een telefoon kan het programma niet draaien.
const isWin=()=>/Windows/i.test(navigator.userAgent);
function bordStartHtml(){if(!isWin())return'';
  return`<span class="bstart"><a class="btn pri" href="dartstruners-bord://start">Programma starten</a><small>Alleen op de laptop bij het bord. Gebeurt er niets? <a href="${BORD_ZIP}" download>Download het programma</a>, start daar één keer Start DartStrunersCamera en kies <b>Ja</b> bij de vraag over starten vanaf de website.</small></span>`}
const BORD_ZIP='/api/bord/DartStruners-Bord.zip';
// Vast blok op de pagina Spelen: het doorgeefprogramma starten of (de eerste keer) downloaden
function bordBlok(){
  return`<section class="bblok"><h2>Camera's koppelen</h2>${isWin()?`<p class="stat">Voor de laptop bij het bord. Start eerst zelf Autodarts.</p>
   <h3>Eerste keer op deze laptop</h3>
   <ol><li><b>Download</b> het programma, klik met rechts op het zipbestand en kies <b>Alles uitpakken</b>.<div class="row"><a class="btn" href="${BORD_ZIP}" download>Downloaden</a></div></li>
   <li><b>Start het programma:</b> dubbelklik in die map op <b>Start DartStrunersCamera</b>. Er opent een scherm dat je stap voor stap helpt. Kies <b>Ja</b> als het vraagt of het vanaf de website mag starten.</li>
   <li><b>Goed bezig!</b> Vanaf nu start je het hier, met de knop hieronder.</li></ol>
   <h3>Daarna</h3>
   <div class="row"><a class="btn pri" href="dartstruners-bord://start">Start koppelprogramma</a></div>
   <p class="stat">Typ de koppelcode van het scherm één keer in onder <b>Camera</b> in je spel. Bijwerken gaat vanzelf.</p>
   <details><summary>Werkt het niet?</summary><ul><li>Waarschuwt Windows bij het starten? Kies <b>Meer info</b> en dan <b>Toch uitvoeren</b>.</li><li>Zegt Windows dat het bestand niet gevonden is, of gebeurt er niets? Dubbelklik dan nog een keer zelf op <b>Start DartStrunersCamera</b> (op oudere laptops heet het START-BORD). Daarna werkt de knop weer.</li><li>Laat de uitgepakte map staan: de knop start het programma vanuit die map.</li></ul></details>`
   :'<p class="stat">Automatisch tellen met Autodarts? Open deze pagina op de Windows-laptop bij het bord. Daar kun je het koppelprogramma downloaden en starten.</p>'}</section>`}
async function kopTry(code){code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(code.length!==4){kopErr='De code heeft 4 tekens.';renderOv();return}
  try{const r=await fetch('/api/koppel/code/'+code+'/wait',{cache:'no-store'});
    if(r.status===404){kopErr='Deze code bestaat niet. Kijk goed op de laptop.';renderOv();return}
    if(!r.ok)throw new Error();
    kopCode=code;kopAsk=false;kopErr='';camOn=true;camLast=null;cam={seq:-1,at:0,st:null,ev:[]};
    try{localStorage.setItem(KOPK,code);localStorage.setItem(CAMK,'1')}catch(_){}
    camTake(await r.json());msg='Camera gekoppeld';renderOv();camStream()}
  catch(e){kopErr='Geen verbinding. Probeer het opnieuw.';renderOv()}}
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='kopf'){e.preventDefault();kopTry((document.getElementById('kopin')||{}).value)}});

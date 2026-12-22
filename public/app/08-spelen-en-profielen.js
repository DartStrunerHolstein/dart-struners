/* ---------- startpagina en spelen ---------- */
const SESSK='dartstruners-sessies';
function mySess(){try{const l=JSON.parse(localStorage.getItem(SESSK));return Array.isArray(l)?l.filter(x=>x&&/^[a-z0-9]{6}$/.test(x.id)).slice(0,10):[]}catch(e){return[]}}
function addSess(id){try{const l=mySess().filter(x=>x.id!==id);l.unshift({id,t:Date.now()});localStorage.setItem(SESSK,JSON.stringify(l.slice(0,10)))}catch(e){}}
const ICO={car:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 3 1.5 5 4.5 5M17 6h4c0 3-1.5 5-4.5 5M12 14v4M8 21h8M9.5 18h5"/>',st:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',mon:'<path d="M3 5h18v11H3zM8 20h8M12 16v4"/>',kijk:'<circle cx="12" cy="12" r="3"/><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/>',spel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',vr:'<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.2c3 0 6 1.8 6 5.8"/>',sl:'<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'};
const ico=k=>`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
const hcard=(href,k,t,d,attr)=>`<a class="hc" href="${href}"${attr||''}><span class="hi">${ico(k)}</span><span class="ht"><b>${t}</b><small>${d}</small></span><span class="ha" aria-hidden="true">›</span></a>`;
function vHome(){
  // Onder de knoppen: als wie je bent ingelogd. Rechts (op de telefoon: daaronder) wie er online is
  return`<div class="hsplit"><div><a class="hplay" href="/spelen"><b>Spelen</b><small>Potje met vrienden, checkout-spel, Killer of Count-up</small></a>
  <nav class="hklein" aria-label="Meer">${[['/carriere','car','Carrière'],['/kijk','kijk','Live kijken'],['/kijk?tab=statistieken','st','Statistieken'],['/monitor','mon','Monitor']].map(([h,k,t])=>`<a href="${h}">${ico(k)}<b>${t}</b></a>`).join('')}</nav>
  ${vProfiel(1)}${vInstall()}<p class="hfoot"><a href="/beheer">${ico('sl')}<span>Beheer (met code)</span></a></p></div>
  <aside class="hon" aria-label="Online spelers">${window.OL?OL.spelenHtml():''}</aside></div>`}
// ---------- installeerbare app ----------
let instEv=null,iosTip=false;
const isApp=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;if(HOME)render()});
window.addEventListener('appinstalled',()=>{instEv=null;if(HOME)render()});
function vInstall(){if(isApp())return'';
  if(instEv)return`<div class="inst"><img src="/icons/icon-192.png?v=2" alt=""><span><b>Zet De Dart Struners als app op je scherm</b><small>Opent zonder adresbalk, met het roze icoon</small></span><button class="btn pri" data-a="install">Installeren</button></div>`;
  if(isIOS())return`<div class="inst"><img src="/icons/icon-192.png?v=2" alt=""><span><b>Als app op je beginscherm?</b><small>${iosTip?'Tik in Safari onderaan op <b>Deel</b> (vierkantje met pijl omhoog) en kies <b>Zet op beginscherm</b>.':'Opent zonder adresbalk, met het roze icoon'}</small></span>${iosTip?'':'<button class="btn" data-a="iostip">Hoe?</button>'}</div>`;
  return''}
// ---------- spelersprofielen (naam + pincode, dit apparaat onthoudt je) ----------
const PRK='dartstruners-profielen';
let SPL={v:-1,list:[]},prf={mode:'',err:'',busy:false},pd=null,splEd=null,splErr='';
const nk=n=>String(n||'').trim().toLowerCase();
const prList=()=>{try{const a=JSON.parse(localStorage.getItem(PRK)||'[]');return Array.isArray(a)?a.filter(x=>x&&/^[0-9a-f]{10}$/.test(x.id)&&typeof x.t==='string'&&typeof x.n==='string'):[]}catch(e){return[]}};
const prSet=a=>{try{localStorage.setItem(PRK,JSON.stringify(a.slice(0,20)))}catch(e){}};
// Als wie ben je ingelogd? Eén hoofdspeler per apparaat: van hem zijn Carrière en Online. Anderen kunnen erbij ingelogd zijn om samen
// op dit apparaat te spelen; dat verandert de hoofdspeler niet. Nog nooit gekozen (oudere versie): wie je daar had gekozen, anders de eerste.
const PRIK='dartstruners-ik';
function prIk(){try{const L=prList();let k=localStorage.getItem(PRIK);
  if(k===null){if(!L.length)return null;const o=['dartstruners-carriere-ik','dartstruners-online-ik'].map(x=>localStorage.getItem(x)).find(x=>L.some(y=>y.id===x));k=o||L[0].id;localStorage.setItem(PRIK,k)}
  return L.find(x=>x.id===k)||null}catch(e){return prList()[0]||null}}
const prIkZet=id=>{try{localStorage.setItem(PRIK,id)}catch(e){}if(window.OL&&OL.wissel)OL.wissel()};
const prUit=id=>{const p=prIk();prSet(prList().filter(x=>x.id!==id));if(p&&p.id===id)prIkZet('')};
prIk();
const prAdd=(x,zelf)=>{prSet([{id:x.id,n:x.n,t:x.t}].concat(prList().filter(y=>y.id!==x.id)));if(!prIk()&&zelf)prIkZet(x.id)}; // zelf: via Inloggen of Profiel aanmaken, niet via een pincodevraag bij een potje
const splFind=n=>{const k=nk(n);return k?SPL.list.find(x=>nk(x.n)===k||(x.a||[]).some(a=>nk(a)===k))||null:null};
const prOf=n=>{const p=splFind(n),L=prList();return p?L.find(x=>x.id===p.id)||null:L.find(x=>nk(x.n)===nk(n))||null};
const fixName=n=>{const p=splFind(n);return p?p.n:n};
function splDl(){let d=document.getElementById('spl-dl');if(!d){d=document.createElement('datalist');d.id='spl-dl';document.body.appendChild(d)}
  const L=prList(),seen=new Set(L.map(x=>x.id));d.innerHTML=L.map(x=>`<option value="${esc(x.n)}"></option>`).join('')+SPL.list.filter(x=>!seen.has(x.id)).map(x=>`<option value="${esc(x.n)}"></option>`).join('')}
async function splLoad(){try{const r=await fetch('/api/spelers',{cache:'no-store'});const d=await r.json();if(d&&Array.isArray(d.list))SPL={v:+d.v||0,list:d.list.filter(x=>x&&typeof x.id==='string'&&typeof x.n==='string')}}catch(e){}splDl()}
async function prCheck(){const L=prList();if(!L.length)return;try{const r=await fetch('/api/spelers/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({list:L})});if(!r.ok)return;const d=await r.json();if(d&&Array.isArray(d.list))prSet(d.list)}catch(e){}}
async function splInit(){ddFetch(true);await Promise.all([splLoad(),prCheck()]);splDl();if(!tv&&!openId)render()}
async function prPost(url,body){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Dat lukte niet');return d}
// Snel invullen: profielen van dit apparaat als knopjes onder de naamvelden
function prChips(ids){const L=prList(),eigen=new Set(L.map(x=>nk(x.n)));
  // ook de spelers die in de lobby zitten (Online), zodat de host ze niet hoeft te typen
  const N=L.map(x=>x.n).concat((window.OL?OL.namen():[]).filter(n=>!eigen.has(nk(n))));if(!N.length)return'';
  return`<div class="prq"><small>Snel kiezen:</small>${N.map(n=>`<button type="button" data-prfill="${esc(n)}" data-prt="${ids}">${esc(n)}</button>`).join('')}</div>`}
// Wie een profielnaam gebruikt, moet (één keer per apparaat) de pincode geven
function gate(names,cont){const need=[];
  // (niet nodig voor wie via Online in deze lobby zit: die heeft de uitnodiging zelf geaccepteerd)
  for(const n of names){const p=splFind(n);if(p&&!prList().some(x=>x.id===p.id)&&!(window.OL&&OL.inLobby(p.id))&&!need.some(q=>q.id===p.id))need.push(p)}
  const go=()=>cont(names.map(fixName));
  if(!need.length){go();return}
  pd={q:need,i:0,err:'',busy:false,go};pdRender()}
function pdRender(){let el=document.getElementById('pdlg');
  if(!pd){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='pdlg';document.body.appendChild(el);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-pd]');if(!b)return;if(b.dataset.pd==='ok')pdOk();else{pd=null;pdRender()}});
    el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();pdOk()}else if(e.key==='Escape'){pd=null;pdRender()}})}
  const p=pd.q[pd.i];
  el.innerHTML=`<div class="pdw" role="dialog" aria-modal="true" aria-labelledby="pdh"><div class="pdin"><h2 id="pdh">Pincode van ${esc(p.n)}</h2><p>${esc(p.n)} heeft een profiel. Vul de pincode in. Dit apparaat onthoudt het daarna, dan hoeft het niet meer.</p>
   <input id="pdpin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="••••" aria-label="Pincode van ${esc(p.n)}">
   <div class="err">${esc(pd.err)}</div>
   <div class="row"><button class="btn pri" data-pd="ok"${pd.busy?' disabled':''}>${pd.busy?'Even kijken…':'Inloggen'}</button><button class="btn" data-pd="no">Andere naam kiezen</button></div>
   <p class="pdh">Niet ${esc(p.n)}? Kies "Andere naam kiezen" en speel met een andere naam als gast.</p></div></div>`;
  setTimeout(()=>{const i=document.getElementById('pdpin');if(i)i.focus()},30)}
async function pdOk(){if(!pd||pd.busy)return;const i=document.getElementById('pdpin'),pin=i?i.value.trim():'';
  if(!/^\d{4}$/.test(pin)){pd.err='Vul 4 cijfers in';pdRender();return}
  pd.busy=true;pd.err='';pdRender();
  try{const d=await prPost('/api/spelers/login',{id:pd.q[pd.i].id,pin});prAdd(d);splDl();pd.busy=false;pd.i++;
    if(pd.i>=pd.q.length){const go=pd.go;pd=null;pdRender();go();return}pdRender()}
  catch(e){pd.busy=false;pd.err=e.message||'Geen verbinding';pdRender()}}
// kort (startpagina en Carrière): alleen als wie je bent ingelogd, zonder de anderen op dit apparaat
function vProfiel(kort){const ik=prIk(),L=prList().filter(x=>!ik||x.id!==ik.id),f=prf;
  if(kort&&ik)return`<section class="prf prf-k"><span class="hi">${ico('vr')}</span><span>Ingelogd als <b>${esc(ik.n)}</b></span><button class="btn" data-prout="${ik.id}">Uitloggen</button></section>`;
  const form=f.mode==='nieuw'?`<form id="fprn" class="prf-f"><input type="text" id="prn" maxlength="20" placeholder="Je naam" autocomplete="nickname" aria-label="Je naam"><input type="password" id="prp" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Pincode (4 cijfers)" autocomplete="new-password" aria-label="Pincode"><input type="password" id="prp2" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Pincode nog een keer" autocomplete="new-password" aria-label="Pincode herhalen"><div class="row"><button class="btn pri"${f.busy?' disabled':''}>Profiel aanmaken</button><button type="button" class="btn" data-a="prno">Annuleren</button></div><small class="stat">Onthoud je pincode goed. Vergeten? Dan kan de beheerder hem resetten.</small></form>`
   :f.mode==='login'?`<form id="fprl" class="prf-f"><input type="text" id="prln" maxlength="20" list="spl-dl" placeholder="Je naam" autocomplete="off" aria-label="Je naam"><input type="password" id="prlp" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Pincode" autocomplete="current-password" aria-label="Pincode"><div class="row"><button class="btn pri"${f.busy?' disabled':''}>Inloggen</button><button type="button" class="btn" data-a="prno">Annuleren</button></div></form>`:'';
  return`<section class="prf"><div class="prf-h"><span class="hi">${ico('vr')}</span><div><b>${ik?'Ingelogd als '+esc(ik.n):'Je spelersprofiel'}</b><small>${ik?'Je scores, statistieken en carrière worden bewaard onder dit profiel.':'Speel je vaker mee? Met een profiel (naam + pincode) worden je scores en statistieken bewaard en kan niemand onder jouw naam spelen. Zonder profiel speel je gewoon als gast.'}</small></div></div>
   ${ik?`<div class="row"><button class="btn" data-prout="${ik.id}">Uitloggen</button></div>`:''}
   ${L.length&&!kort?`<small class="stat">Spelen ook op dit apparaat:</small><div class="prl">${L.map(x=>`<span class="pch"><b>${esc(x.n)}</b><button data-prout="${x.id}" aria-label="${esc(x.n)} afmelden op dit apparaat" title="Afmelden">×</button></span>`).join('')}</div>`:''}
   ${form||`<div class="row">${ik?`<button class="btn" data-a="prlogin">+ Nog iemand inloggen</button><button class="btn" data-a="prnew">+ Nieuw profiel</button>`:`<button class="btn pri" data-a="prnew">Profiel aanmaken</button><button class="btn" data-a="prlogin">Ik heb al een profiel</button>`}</div>`}
   <div class="err">${esc(f.err)}</div></section>`}
function prBind(){
  const fn=document.getElementById('fprn');if(fn){fn.addEventListener('submit',async e=>{e.preventDefault();const n=document.getElementById('prn').value.trim(),a=document.getElementById('prp').value.trim(),b=document.getElementById('prp2').value.trim();
    if(n.length<2){prf.err='Vul je naam in';render();return}if(!/^\d{4}$/.test(a)){prf.err='Kies een pincode van 4 cijfers';render();return}if(a!==b){prf.err='De twee pincodes zijn niet hetzelfde';render();return}
    prf.busy=true;prf.err='';try{const d=await prPost('/api/spelers/nieuw',{naam:n,pin:a});prAdd(d,true);prf={mode:'',err:'',busy:false};await splLoad()}catch(x){prf.busy=false;prf.err=x.message}render()});
    if(!prf.err)setTimeout(()=>{const i=document.getElementById('prn');if(i)i.focus()},30)}
  const fl=document.getElementById('fprl');if(fl){fl.addEventListener('submit',async e=>{e.preventDefault();const n=document.getElementById('prln').value.trim(),a=document.getElementById('prlp').value.trim();
    if(!n){prf.err='Vul je naam in';render();return}if(!/^\d{4}$/.test(a)){prf.err='Vul je pincode van 4 cijfers in';render();return}
    const p=splFind(n);prf.busy=true;prf.err='';try{const d=await prPost('/api/spelers/login',p?{id:p.id,pin:a}:{naam:n,pin:a});prAdd(d,true);prf={mode:'',err:'',busy:false};splDl()}catch(x){prf.busy=false;prf.err=x.message}render()});
    if(!prf.err)setTimeout(()=>{const i=document.getElementById('prln');if(i)i.focus()},30)}}
// Beheer: profielen hernoemen, pincode resetten, samenvoegen, verwijderen
async function splAdmin(body){splErr='';try{const r=await fetch('/api/spelers/beheer',{method:'POST',headers:{'Content-Type':'application/json','X-Pin':pin},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)splErr=d.error||'Dat lukte niet';else splEd=null}catch(e){splErr='Geen verbinding'}
  await splLoad();try{const r=await fetch('/api/spel/top',{cache:'no-store'});topTake(await r.json())}catch(e){}render()}
function vSplBeheer(){const L=SPL.list,e=splEd;
  const row=x=>{const ed=e&&e.id===x.id?e.mode:'';
    const extra=ed==='naam'?`<div class="spe"><input type="text" id="spe-n" maxlength="20" value="${esc(x.n)}" aria-label="Nieuwe naam"><button class="btn pri" data-spl="naam-ok">Opslaan</button><button class="btn" data-spl="dicht">Annuleren</button></div>`
     :ed==='pin'?`<div class="spe"><input type="text" id="spe-p" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Nieuwe pincode" aria-label="Nieuwe pincode"><button class="btn pri" data-spl="pin-ok">Opslaan</button><button class="btn" data-spl="dicht">Annuleren</button><small>Daarna moet ${esc(x.n)} op elk apparaat opnieuw inloggen.</small></div>`
     :ed==='samen'?`<div class="spe"><select id="spe-s" aria-label="Samenvoegen met">${L.filter(y=>y.id!==x.id).map(y=>`<option value="${y.id}">${esc(y.n)}</option>`).join('')}</select><button class="btn pri" data-spl="samen-ok">Samenvoegen</button><button class="btn" data-spl="dicht">Annuleren</button><small>${esc(x.n)} verdwijnt; de naam en scores gaan naar het gekozen profiel.</small></div>`
     :ed==='weg'?`<div class="spe"><span>Profiel ${esc(x.n)} verwijderen? Een checkout-score blijft als gast staan.</span><button class="btn pri" data-spl="weg-ok">Ja, verwijderen</button><button class="btn" data-spl="dicht">Annuleren</button></div>`:'';
    return`<li><div class="spr"><span class="n">${esc(x.n)}${x.a&&x.a.length?`<small>ook: ${x.a.map(esc).join(', ')}</small>`:''}</span><span class="spb"><button data-spl="naam" data-id="${x.id}">Naam</button><button data-spl="pin" data-id="${x.id}">Pincode</button>${L.length>1?`<button data-spl="samen" data-id="${x.id}">Samenvoegen</button>`:''}<button data-spl="weg" data-id="${x.id}" aria-label="Verwijder ${esc(x.n)}">×</button></span></div>${extra}</li>`};
  return`<h2 style="margin-top:28px">Spelersprofielen</h2><p class="stat">Spelers maken zelf een profiel aan via Spelen (naam + pincode). Een competitiespeler met dezelfde naam hoort automatisch bij dat profiel.</p>
   ${L.length?`<ul class="list spl">${L.map(row).join('')}</ul>`:'<p class="empty">Nog geen profielen.</p>'}<div class="err">${esc(splErr)}</div>
   <h2 style="margin-top:28px">Toernooi-archief</h2><p class="stat">Afgelopen toernooien uit vriendensessies. Ze staan bij Live kijken → Spelers.</p>
   ${TRN.list.length?`<ul class="list spl">${TRN.list.map(x=>`<li><div class="spr"><span class="n">${esc(trnTitle(x))}<small>${dDate(x.at)} · ${x.players.length} spelers · kampioen ${esc(x.p1)}</small></span><span class="spb">${trDel===x.k?`<button data-trdel="${esc(x.k)}">Ja, verwijderen</button><button data-trno="1">Nee</button>`:`<button data-trask="${esc(x.k)}" aria-label="Verwijder ${esc(trnTitle(x))}">×</button>`}</span></div></li>`).join('')}</ul>`:'<p class="empty">Nog geen afgelopen toernooien.</p>'}
   <h2 style="margin-top:28px">Enkele wedstrijden</h2><p class="stat">${WED.list.length} bewaarde wedstrijden (1 tegen 1, met z'n drieën, 2 tegen 2). Ze tellen mee bij Statistieken → Enkele wedstrijden. Hieronder de laatste 15.</p>
   ${WED.list.length?`<ul class="list spl">${WED.list.slice(-15).reverse().map(x=>{const P=x.players,sides=[];P.forEach((p,i)=>{const t=typeof p.t==='number'?p.t:i;(sides[t]=sides[t]||[]).push(p.n)});const lg=Array.isArray(x.legs)?x.legs.join(' – '):P[0].s.lW+' – '+P[1].s.lW;return`<li><div class="spr"><span class="n">${sides.map(a=>esc(a.join(' & '))).join(' – ')}<small>${dDate(x.at)} · ${XML[x.soort||'1v1']||''} · ${x.game} · ${lg} · winnaar ${esc((sides[x.win]||[]).join(' & '))}</small></span><span class="spb">${trDel===x.k?`<button data-wdel="${esc(x.k)}">Ja, verwijderen</button><button data-trno="1">Nee</button>`:`<button data-trask="${esc(x.k)}" aria-label="Verwijder wedstrijd">×</button>`}</span></div></li>`}).join('')}</ul>`:'<p class="empty">Nog geen wedstrijden.</p>'}`}
let trDel='';
let joinErr='';
const MIJNK='dartstruners-mijn';let newConf=false;
const mijnSess=()=>{try{const x=localStorage.getItem(MIJNK)||'';return /^[a-z0-9]{6}$/.test(x)?x:''}catch(e){return''}};
function dropSess(id){try{localStorage.setItem(SESSK,JSON.stringify(mySess().filter(x=>x.id!==id)));if(localStorage.getItem(MIJNK)===id)localStorage.removeItem(MIJNK)}catch(e){}}
async function checkSessies(){let ch=false;for(const x of mySess()){try{const r=await fetch('/api/s/'+x.id+'/state',{cache:'no-store'});if(r.status===404){dropSess(x.id);ch=true}}catch(e){}}if(ch)render()}
function vSpelenPage(){const mine=mijnSess(),L=mySess().filter(x=>x.id!==mine);
  return`<p class="stat" style="margin-top:8px"><a href="/">← Startpagina</a></p>
  <h2>Spelen</h2>
  ${vProfiel()}
  ${window.OL?OL.spelenHtml():''}
  <div class="hgrid">${mine?hcard('/s/'+mine,'vr','Verder met je sessie','Sessie '+mine+' · ga verder waar je gebleven was'):''}
  <button class="hc pri" data-a="newsess"><span class="hi">${ico('vr')}</span><span class="ht"><b>Nieuwe sessie met vrienden</b><small>Toernooi, 1 tegen 1, solo, checkout-spel, Killer of Count-up. Je krijgt een eigen link en code</small></span><span class="ha" aria-hidden="true">›</span></button></div>
  ${newConf?`<div class="conf" style="max-width:760px;margin-top:10px"><p style="margin:0 0 10px">Je vorige sessie (${esc(mine)}) wordt dan verwijderd, met alles wat erin stond. Doorgaan?</p><div class="row"><button class="btn pri" data-a="newsess">Ja, nieuwe sessie</button><button class="btn" data-a="newno">Annuleren</button></div></div>`:''}
  <div class="err">${esc(newErr)}</div>
  <h2 style="margin-top:28px">Sessie van een vriend openen</h2>
  <form id="fjoin" class="row" style="max-width:560px"><input type="text" id="jid" placeholder="Link of sessienaam, bijv. f3gtvh" autocomplete="off" autocapitalize="none" aria-label="Link of sessienaam"><button class="btn pri">Openen</button></form>
  <div class="err">${esc(joinErr)}</div>
  ${bordBlok()}
  ${L.length?`<h2 style="margin-top:28px">Sessies die je hebt geopend</h2><ul class="list">${L.map(x=>`<li><span class="n"><a href="/s/${x.id}">Sessie ${x.id}</a></span><small style="color:var(--mut);padding-right:12px">${new Date(x.t).toLocaleDateString('nl-NL',{day:'numeric',month:'short'})}</small></li>`).join('')}</ul>`:''}`}

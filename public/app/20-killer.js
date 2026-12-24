/* ---------- Killer: iedereen een eigen getal, 5 punten = killer, schiet de anderen eruit ---------- */
// Spelregels (afgesproken december 2026, zie BESLISSINGEN.md):
// 1. Getal: iedereen gooit één pijl met de andere hand; dat getal (1-20) is van hem. Bezet, mis of bull = opnieuw.
// 2. Iedereen begint op 0 punten. Enkel = 1, dubbel = 2, triple = 3.
// 3. Geen killer (minder dan 5): op je eigen getal gooien geeft punten erbij, tot maximaal 5. Bij 5 ben je killer.
// 4. Killer (precies 5): op het getal van een ander gooien haalt bij die ander punten af.
//    Op je eigen getal gooien kost je zelf punten (en dan ben je geen killer meer).
// 5. Onder de 5 ben je geen killer meer: eerst weer bijgooien tot 5.
// 6. Zak je door een treffer onder de 0, dan lig je eruit. Wie als laatste overblijft, wint.
const KL_MAX=5,KL_SPELERS=8;
const KL=()=>{let k=S.killer;if(!k||typeof k!=='object')k=S.killer={};
  if(!Array.isArray(k.names))k.names=[];for(const f of ['nums','pts','uit','darts','hist','log'])if(!Array.isArray(k[f]))k[f]=[];
  if(typeof k.on!=='boolean')k.on=false;if(typeof k.done!=='boolean')k.done=false;if(k.fase!=='spel')k.fase='getal';if(!Number.isInteger(k.cur))k.cur=0;return k};
const klN=i=>{const n=String(KL().names[i]||'').trim();return n||'Speler '+(i+1)};
let klMod=1,klHidden=false,klXY=null,klStopConf=false;
const klLab=(n,m)=>n===0||!m?'Mis':n===25?(m>=2?'Bull':'25'):(m===3?'T':m===2?'D':'')+n;
const klKiller=(k,i)=>!k.uit[i]&&k.pts[i]===KL_MAX;
const klLevend=k=>k.names.map((_,i)=>i).filter(i=>!k.uit[i]);

// De spelregels voor één pijl. Past k aan en geeft de melding terug. Gebruikt verder niets van de app (los te testen).
function klRegel(k,n,m,naam){
  if(!(n>=1&&n<=20))m=0;
  if(k.fase==='getal'){
    if(!m)return'Geen getal. '+naam(k.cur)+', gooi nog een keer.';
    const van=k.nums.findIndex((x,i)=>x===n&&i!==k.cur);
    if(van>=0)return n+' is al van '+naam(van)+'. '+naam(k.cur)+', gooi nog een keer.';
    k.nums[k.cur]=n;const wie=naam(k.cur),volgende=k.names.findIndex((_,i)=>!k.nums[i]);
    if(volgende<0){k.fase='spel';k.cur=0;k.darts=[];return wie+' krijgt '+n+'. Alle getallen zijn verdeeld: '+naam(0)+' begint!'}
    k.cur=volgende;return wie+' krijgt '+n+'. Nu '+naam(volgende)+'.'}
  k.darts.push(klLab(n,m));k.laatst=0;
  let t='';
  if(m){const o=k.nums.indexOf(n),wie=naam(k.cur);
    if(o===k.cur){
      if(k.pts[o]<KL_MAX){k.pts[o]=Math.min(KL_MAX,k.pts[o]+m);t=k.pts[o]===KL_MAX?wie+' is KILLER!':wie+' +'+m+' → '+k.pts[o]}
      else{k.pts[o]-=m;t=wie+' raakt zichzelf: −'+m+' → '+k.pts[o]+'. Geen killer meer.'}}
    else if(o>=0&&!k.uit[o]){
      if(klKiller(k,k.cur)){k.pts[o]-=m;
        if(k.pts[o]<0){k.uit[o]=true;k.pts[o]=0;t=naam(o)+' ligt eruit!'}
        else t=wie+' raakt '+naam(o)+': −'+m+' → '+k.pts[o]+(k.pts[o]===KL_MAX-m?'. '+naam(o)+' is geen killer meer.':'')}
      else t=n+' is van '+naam(o)+'. Eerst zelf killer worden.'}
    else if(o>=0)t=naam(o)+' ligt er al uit.'}
  const lv=klLevend(k);
  if(lv.length<=1){k.win=lv.length?lv[0]:k.cur;k.on=false;k.done=true;k.darts=[];return naam(k.win)+' wint Killer!'}
  if(k.darts.length>=3){klVolgende(k);k.laatst=3}
  return t}
function klVolgende(k){k.darts=[];const N=k.names.length;for(let s=1;s<=N;s++){const i=(k.cur+s)%N;if(!k.uit[i]){k.cur=i;return}}}

// ---------- spelen ----------
const klSnap=k=>JSON.stringify({fase:k.fase,cur:k.cur,nums:k.nums,pts:k.pts,uit:k.uit,darts:k.darts,laatst:k.laatst||0,log:k.log,on:k.on,done:k.done,win:k.win});
function klBewaar(k){k.hist.push(klSnap(k));if(k.hist.length>60)k.hist=k.hist.slice(-60)}
function klDart(n,m){const k=KL();if(!k.on)return;if(m===undefined){m=klMod}klMod=1;
  klBewaar(k);
  const xy=klXY;klXY=null;const voor=k.darts.length,wasKiller=k.names.map((_,i)=>klKiller(k,i)),uitVoor=k.uit.slice();
  msg=klRegel(k,n,m,klN);
  if(msg){k.log.unshift(msg);k.log=k.log.slice(0,6)}
  // geluid: killer geworden, iemand eruit, winnaar
  const nieuwKiller=k.names.findIndex((_,i)=>klKiller(k,i)&&!wasKiller[i]),eruit=k.names.findIndex((_,i)=>k.uit[i]&&!uitVoor[i]);
  if(k.done){ev({k:'co',who:klN(k.win)+' wint Killer'});say(caller()?klN(k.win)+' wins!':klN(k.win)+' wint!',true,[['n:'+klN(k.win),'wint'],['winnaar']])}
  else if(eruit>=0){ev({k:'kuit',who:klN(eruit)});say(caller()?klN(eruit)+' is out!':klN(eruit)+' ligt eruit!',true,[['n:'+klN(eruit),'is_eruit'],['eruit']])}
  else if(nieuwKiller>=0){ev({k:'kil',who:klN(nieuwKiller)});say(caller()?klN(nieuwKiller)+' is a killer!':klN(nieuwKiller)+' is killer!',true,[['n:'+klN(nieuwKiller),'is_killer'],['killer']])}
  if(xy&&k.on&&k.fase==='spel'&&k.darts.length>voor)(k.xy=k.xy||{})[k.darts.length-1]=xy;
  if(!k.on||k.darts.length===0)k.xy={};
  klSave();if(k.done){klHidden=false;render();window.scrollTo(0,0)}else renderOv()}
function klUndo(){const k=KL();const s=k.hist.pop();if(!s)return;try{Object.assign(k,JSON.parse(s))}catch(e){}k.xy={};msg='Pijl teruggezet';klSave();renderOv()}
function klBeurtKlaar(){const k=KL();if(!k.on||k.fase!=='spel'||!k.darts.length)return;klBewaar(k);klVolgende(k);k.xy={};msg='Beurt van '+klN(k.cur);klSave();renderOv()}
function klStart(){const k=KL();k.names=k.names.map(n=>String(n||'').trim()).filter(Boolean).slice(0,KL_SPELERS);
  if(k.names.length<2){msg='Voeg minstens 2 spelers toe';render();return}
  gate(k.names,names=>{k.names=names;Object.assign(k,{oid:Math.random().toString(36).slice(2,10),on:true,done:false,fase:'getal',cur:0,nums:[],pts:k.names.map(()=>0),uit:k.names.map(()=>false),darts:[],hist:[],log:[],win:null,xy:{}});
    klMod=1;klHidden=false;klStopConf=false;msg=klN(0)+', gooi met je andere hand voor je getal';klSave();render()})}
const klSave=()=>save();
// Camera (Autodarts): pijlen tellen vanzelf mee; pijlen eruit = beurt klaar
function klCam(e,n,m){const k=KL();
  if(e.k==='dart'){klDart(n,n===0?0:m);return}
  if(e.k==='fix'){if(k.fase!=='spel')return;
    // terug naar vlak voor die pijl en de verbeterde pijl opnieuw invoeren (ook als de beurt na pijl 3 al doorging)
    const aantal=k.darts.length||k.laatst||0,i=e.i|0;if(i>=aantal)return;
    for(let j=0;j<aantal-i;j++){const s=k.hist.pop();if(s)try{Object.assign(k,JSON.parse(s))}catch(_){}}
    klDart(n,n===0?0:m);return}
  if(e.k==='takeout'){if(k.fase==='spel'&&k.darts.length&&k.darts.length<3)klBeurtKlaar()}}

// ---------- schermen ----------
const klPips=p=>Array.from({length:KL_MAX},(_,i)=>`<i class="${i<p?'f':''}"></i>`).join('');
function klTabel(dark){const k=KL();
  return`<table class="tbl sptbl kltbl${dark?' dk':''}"><thead><tr><th class="tn">Speler</th><th>Getal</th><th>Punten</th><th></th></tr></thead><tbody>${k.names.map((_,i)=>`<tr class="${k.on&&k.fase==='spel'&&k.cur===i?'on':''}${k.uit[i]?' uit':''}"><td class="tn">${esc(klN(i))}</td><td class="pt">${k.nums[i]||'–'}</td><td><span class="klpip">${klPips(k.pts[i]||0)}</span></td><td>${k.uit[i]?'eruit':klKiller(k,i)?'<b class="klk">KILLER</b>':''}</td></tr>`).join('')}</tbody></table>`}
function vKiller(){const k=KL();
  if(k.on)return`<h2>Killer</h2><p class="stat">Bezig: ${k.names.map((_,i)=>esc(klN(i))).join(', ')}</p><div class="row"><button class="btn pri big" data-kla="open">Verder spelen</button></div>`;
  if(k.done)return`<h2>Uitslag Killer</h2><p class="stat" style="color:var(--pinkt);font-size:20px"><b>${esc(klN(k.win))}</b> wint!</p>${klTabel()}
    <div class="row" style="margin:12px 0 0"><button class="btn pri" data-kla="start">Opnieuw met dezelfde spelers</button><button class="btn" data-kla="nieuw">Nieuw spel</button></div>`;
  return`<h2>Killer</h2><p class="stat">Iedereen gooit eerst met de andere hand een eigen getal. Gooi op je eigen getal tot je 5 punten hebt (enkel 1, dubbel 2, triple 3): dan ben je <b>killer</b>. Een killer haalt punten af bij de anderen door op hun getal te gooien. Onder de 0 lig je eruit; onder de 5 ben je geen killer meer. Raakt een killer zijn eigen getal, dan kost dat punten. Wie overblijft, wint.</p>
  <form id="klf" class="row" style="max-width:560px"><input type="text" id="klnm" maxlength="24" list="spl-dl" placeholder="Naam speler" autocomplete="off" aria-label="Naam speler"><button class="btn pri">Toevoegen</button></form>${prChips('klnm')}
  ${k.names.length?`<ul class="list">${k.names.map((n,i)=>`<li><span class="sd">${i+1}</span><span class="n">${esc(n)}</span><button class="x" data-kldel="${i}" aria-label="Verwijder ${esc(n)}">×</button></li>`).join('')}</ul>`:'<p class="empty">Nog geen spelers. Voeg er minstens 2 toe.</p>'}
  ${msg?`<p class="stat" style="color:var(--pinkt)">${esc(msg)}</p>`:''}
  <div class="row"><button class="btn pri big" data-kla="start"${k.names.length<2?' disabled':''}>Start Killer</button></div>`}
function klKop(k){
  if(k.fase==='getal')return`<small>Getal kiezen · gooi met je andere hand</small><div class="kln">${esc(klN(k.cur))}</div><small>${k.names.filter((_,i)=>k.nums[i]).length} van ${k.names.length} getallen verdeeld</small>`;
  const i=k.cur,p=k.pts[i]||0;
  return`<small>Aan de beurt · getal ${k.nums[i]}</small><div class="kln">${esc(klN(i))}</div><small>${klKiller(k,i)?'KILLER · gooi op een ander':'nog '+(KL_MAX-p)+' tot killer · gooi op '+k.nums[i]}</small>`}
function klOv(){const k=KL(),getal=k.fase==='getal',eig=new Map(k.nums.map((x,i)=>[x,i]));
  return`<div class="ovb klov">
   <div class="ovh"><span>Killer · ${getal?'getallen gooien':KL_MAX+' punten = killer'}</span><span class="ovr"><button class="btn" data-a="monlocal">Monitor</button>${camBtn()}<button class="btn" data-a="sound">${S.sound?'Geluid aan':'Geluid uit'}</button><button class="btn" data-kla="close">Menu</button></span></div>
   ${camInfo()}<div class="spt klt">${klKop(k)}</div>
   ${getal?'':`<div class="slots sp2">${[0,1,2].map(i=>k.darts[i]?`<button disabled>${esc(k.darts[i])}</button>`:`<span>Pijl ${i+1}</span>`).join('')}</div>`}
   <div class="msg">${esc(msg)}</div>
   ${getal?'':`<div class="mods">${[[1,'Single'],[2,'Dubbel'],[3,'Triple']].map(([m,l])=>`<button data-klm="${m}" class="${klMod===m&&m>1?'on':''}">${l}</button>`).join('')}</div>`}
   <div class="nums klnums">${Array.from({length:20},(_,i)=>{const n=i+1,o=eig.get(n);return`<button data-kln="${n}" class="${o!==undefined?(k.uit[o]?'kluit':o===k.cur?'kleig':'klbez'):''}">${getal?'':klMod===3?'T':klMod===2?'D':''}${n}${o!==undefined?`<small>${esc(klN(o))}</small>`:''}</button>`}).join('')}<button data-kln="0" class="w2">Mis</button><button data-kla="undo" class="w1" aria-label="Pijl terug">⌫</button>${getal?'':`<button data-kla="beurt" class="w2">Beurt klaar</button>`}</div>
   ${klTabel(true)}
   <div class="row">${klStopConf?`<span class="stat" style="margin:0">Spel stoppen zonder winnaar?</span><button class="btn pri" data-kla="stopja">Ja, stoppen</button><button class="btn" data-kla="stopnee">Doorspelen</button>`:'<button class="btn" data-kla="stop">Stoppen</button>'}</div></div>`}
// Monitor-weergave
function tvKiller(){const k=KL(),ctx='Killer · '+KL_MAX+' punten = killer';
  const bord=`<div class="kltv">${k.names.map((_,i)=>`<div class="klp${k.on&&k.fase==='spel'&&k.cur===i?' on':''}${k.uit[i]?' uit':''}${klKiller(k,i)?' kil':''}"><span class="klg">${k.nums[i]||'?'}</span><b>${esc(klN(i))}</b><span class="klpip">${klPips(k.pts[i]||0)}</span><small>${k.uit[i]?'eruit':klKiller(k,i)?'KILLER':''}</small></div>`).join('')}</div>`;
  if(!k.on)return{ctx,html:`<div class="tvgm"><div class="tvspm"><small>Uitslag</small><div class="tvspw">${esc(k.done?klN(k.win)+' wint!':'Killer')}</div>${monLocal?`<div class="tvact"><button class="pri" data-kla="start">Opnieuw</button><button data-a="monklaar">Klaar</button></div>`:''}</div><div class="tvspr">${bord}</div></div>`};
  const xy=k.xy||{},cur=k.darts.map((l,i)=>Object.assign({lab:l},xy[i]||{}));
  return{ctx,html:`<div class="tvgm"><div class="tvspm">${klKop(k)}
    ${k.fase==='spel'?`<div class="tvsl">${[0,1,2].map(i=>`<span class="${k.darts[i]?'f':''}">${k.darts[i]?esc(k.darts[i]):''}</span>`).join('')}</div>`:''}
    <div class="tvsprt">${k.log.slice(0,3).map(t=>`<span>${esc(t)}</span>`).join('')}</div></div>
    <div class="tvspr">${bord}${monLocal?`<div class="tvbw tvspbd">${boardSvg(cur,false,'kl'+k.hist.length+':',true)}<p class="tvtap">Tik op het bord waar je pijl zit</p><div class="tvact"><button data-kln="0">Mis</button><button data-kla="undo">⌫ Pijl terug</button></div></div>`:''}</div></div>`}}
// Live kijken: korte samenvatting
function klLiveSum(){const k=KL();return{t:'Killer',a:klLevend(k).map(i=>klN(i)).join(' · '),b:'',sc:k.names.length-klLevend(k).length+' eruit'}}

// ---------- knoppen ----------
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-kla],[data-kln],[data-klm],[data-kldel]');if(!t)return;
  const k=KL();
  if(t.dataset.kln!==undefined){const n=+t.dataset.kln;klDart(n,n===0?0:klMod);return}
  if(t.dataset.klm){const m=+t.dataset.klm;klMod=klMod===m?1:m;renderOv();return}
  if(t.dataset.kldel!==undefined){k.names.splice(+t.dataset.kldel,1);msg='';save();render();return}
  const a=t.dataset.kla;
  if(a==='start'){klStart();return}
  if(a==='nieuw'){k.on=false;k.done=false;msg='';save();render();return}
  if(a==='open'){klHidden=false;render();return}
  if(a==='close'){klHidden=true;render();return}
  if(a==='undo'){klUndo();return}
  if(a==='beurt'){klBeurtKlaar();return}
  if(a==='stop'){klStopConf=true;renderOv();return}
  if(a==='stopnee'){klStopConf=false;renderOv();return}
  if(a==='stopja'){klStopConf=false;k.on=false;k.done=false;msg='Killer gestopt';klHidden=false;save();render();return}});
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='klf')return;e.preventDefault();
  const el=document.getElementById('klnm'),k=KL(),n=String(el&&el.value||'').trim().slice(0,24);
  if(!n)return;if(k.names.some(x=>nk(x)===nk(n))){msg=n+' staat er al in';render();return}
  if(k.names.length>=KL_SPELERS){msg='Maximaal '+KL_SPELERS+' spelers';render();return}
  k.names.push(n);msg='';save();render();setTimeout(()=>{const i=document.getElementById('klnm');if(i)i.focus()},30)});

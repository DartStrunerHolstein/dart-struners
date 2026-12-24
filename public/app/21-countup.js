/* ---------- Count-up: 8 beurten van 3 pijlen, hoogste totaal wint ---------- */
// Spelregels (afgesproken december 2026, zie BESLISSINGEN.md):
// 1. 1 tot 8 spelers gooien om de beurt 3 pijlen; iedereen krijgt 8 beurten. Alles telt gewoon op.
// 2. Wie na 8 beurten het hoogste totaal heeft, wint.
// 3. Staan er spelers gelijk bovenaan, dan gaan zij bullen: ieder één pijl, wie het dichtst bij de bull zit wint.
//
// Alle pijlen staan achter elkaar in k.p. Elke beurt heeft precies 3 pijlen (niet gegooid = Mis), dus wie er aan de beurt is
// en alle totalen volgen vanzelf uit die lijst. Pijl terug = laatste pijl eraf.
const CU_BEURTEN=8,CU_SPELERS=8;
const CU=()=>{let k=S.countup;if(!k||typeof k!=='object')k=S.countup={};
  if(!Array.isArray(k.names))k.names=[];if(!Array.isArray(k.p))k.p=[];
  if(typeof k.on!=='boolean')k.on=false;if(typeof k.done!=='boolean')k.done=false;
  if(!k.bull||typeof k.bull!=='object'||!Array.isArray(k.bull.ps))k.bull=null;else if(!k.bull.d)k.bull.d={};return k};
const cuN=i=>{const n=String(CU().names[i]||'').trim();return n||'Speler '+(i+1)};
let cuMod=1,cuHidden=false,cuXY=null,cuStopConf=false,cuBi={};
const cuLab=(n,m)=>n===0||!m?'Mis':n===25?(m>=2?'Bull':'25'):(m===3?'T':m===2?'D':'')+n;
const cuVal=(n,m)=>n===0||!m?0:n===25?(m>=2?50:25):n*m;
const cuPijl=(n,m,xy)=>Object.assign({lab:cuLab(n,m),v:cuVal(n,m)},xy||{});

// De stand uit de lijst met pijlen (los te testen). Beurten per speler, totaal, wie er gooit en welke beurt het is.
function cuStand(k){const N=Math.max(1,k.names.length),b=k.names.map(()=>[]),t=k.names.map(()=>0),n=k.names.map(()=>0);
  k.p.forEach((d,i)=>{const w=Math.floor(i/3)%N;if(i%3===0)b[w].push(0);b[w][b[w].length-1]+=d.v;t[w]+=d.v;n[w]++});
  const q=Math.floor(k.p.length/3),klaar=k.p.length>=N*CU_BEURTEN*3;
  return{b,t,n,klaar,cur:q%N,beurt:Math.min(CU_BEURTEN,Math.floor(q/N)+1),darts:klaar?[]:k.p.slice(q*3)}}
// Na elke wijziging: is het spel klaar, en wie heeft er gewonnen (of moet er gebuld worden)?
function cuEinde(k){const st=cuStand(k);k.bull=null;k.win=null;k.done=false;k.on=true;
  if(!st.klaar)return;
  const max=Math.max(...st.t),top=st.t.map((_,i)=>i).filter(i=>st.t[i]===max);
  if(top.length>1){k.bull={ps:top,d:{}};return}
  k.win=top[0];k.on=false;k.done=true}
// Uitslag van het bullen: r = afstand tot het midden (zoals bij het bullen in een wedstrijd)
function cuBull(b){const nog=b.ps.find(i=>!b.d[i]);if(nog!==undefined)return{done:false,nog};
  const min=Math.min(...b.ps.map(i=>b.d[i].r)),top=b.ps.filter(i=>b.d[i].r-min<0.006);
  return{done:true,win:top.length===1?top[0]:null,top}}

// ---------- spelen ----------
const cuSave=()=>save();
function cuKlaar(k){const w=cuN(k.win);cuHidden=false;
  if(k.names.length>1){ev({k:'cuw',who:w});say(caller()?w+' wins!':w+' wint!',false,[['n:'+w,'wint'],['winnaar'],['gameshot']])}
  msg='';cuSave();render();window.scrollTo(0,0)}
function cuDart(n,m){const k=CU();if(!k.on)return;if(m===undefined)m=cuMod;cuMod=1;
  const xy=cuXY;cuXY=null;
  if(n===25&&m===3){msg='Triple bull bestaat niet';renderOv();return}
  if(k.bull){const R=cuBull(k.bull);if(!R.done)cuBullPijl(k,R.nog,n,m,xy);return}
  const voor=cuStand(k);k.p.push(cuPijl(n,m,xy));msg='';
  if(voor.darts.length===2)cuBeurtUit(k,voor.cur);
  else{cuSave();renderOv()}}
// Beurt van 3 pijlen is klaar: score omroepen, plekken van oude pijlen weggooien, kijken of het spel uit is
function cuBeurtUit(k,wie){const laatst=k.p.slice(-3),v=laatst.reduce((q,x)=>q+x.v,0),w=cuN(wie);
  for(let i=0;i<k.p.length-3;i++){delete k.p[i].x;delete k.p[i].y}
  msg=w+': '+v;cuEinde(k);cuBi={};
  if(v===180){ev({k:'180',who:w});play('180',T.score(v),[['180']])}else if(v>=100){ev({k:'ton',who:w,v});play('ton',T.score(v),[[String(v)]])}
  else if(v===0)play('noscore',T.noscore(),[['0']]);else say(T.score(v),false,[[String(v)]]);
  if(k.done){cuKlaar(k);return}
  if(k.bull)msg='Gelijk! '+k.bull.ps.map(cuN).join(' en ')+' gaan bullen.';
  cuSave();renderOv()}
function cuBeurtKlaar(){const k=CU(),st=cuStand(k);if(!k.on||k.bull||!st.darts.length)return;
  for(let i=st.darts.length;i<3;i++)k.p.push(cuPijl(0,0));cuBeurtUit(k,st.cur)}
function cuBullPijl(k,wie,n,m,xy){k.bull.d[wie]=Object.assign({r:bdR(xy||{},n,m),lab:cuLab(n,m)},xy||{});msg='';cuSave();renderOv()}
function cuUndo(){const k=CU();cuBi={};
  if(k.done&&k.bull){k.done=false;k.on=true;k.win=null;cuHidden=false;msg='Kies opnieuw wie het bullen wint';cuSave();render();return}
  if(k.bull){const g=k.bull.ps.filter(i=>k.bull.d[i]);if(g.length){delete k.bull.d[g[g.length-1]];msg='Pijl teruggezet';cuSave();renderOv();return}}
  if(!k.p.length)return;k.p.pop();cuEinde(k);msg='Pijl teruggezet';cuHidden=false;cuSave();render()}
function cuStart(){const k=CU();k.names=k.names.map(n=>String(n||'').trim()).filter(Boolean).slice(0,CU_SPELERS);
  if(!k.names.length){msg='Voeg minstens 1 speler toe';render();return}
  gate(k.names,names=>{Object.assign(k,{oid:Math.random().toString(36).slice(2,10),names,on:true,done:false,p:[],bull:null,win:null});cuMod=1;cuHidden=false;cuStopConf=false;cuBi={};msg='';cuSave();render()})}
function cuBullWin(i){const k=CU();if(!k.on||!k.bull||!k.bull.ps.includes(i))return;k.win=i;k.on=false;k.done=true;cuKlaar(k)}
// Opnieuw bullen: staan er een paar precies even dichtbij, dan alleen die
function cuBullWeer(){const k=CU();if(!k.on||!k.bull)return;const R=cuBull(k.bull);k.bull={ps:R.done&&R.win===null?R.top:k.bull.ps,d:{}};cuBi={};msg='';cuSave();renderOv()}
// Camera (Autodarts): pijlen tellen vanzelf mee; pijlen eruit = beurt klaar
function cuCam(e,n,m){const k=CU(),i=e.i|0;
  if(e.k==='takeout'){cuBi={};if(!k.bull)cuBeurtKlaar();return}
  if(k.bull){const b=k.bull,g=b.ps.some(x=>b.d[x]);
    if(e.k==='dart'){const R=cuBull(b);if(R.done)return;cuBi[i]=R.nog;cuDart(n,m);return}
    if(e.k==='fix'&&cuBi[i]!==undefined){const xy=cuXY;cuXY=null;cuBullPijl(k,cuBi[i],n,m,xy);return}
    if(g)return}
  if(e.k==='dart'){cuDart(n,m);return}
  if(e.k!=='fix')return;
  // pijl verbeteren: in de beurt die nu loopt, of (als die nog leeg is) in de beurt die net klaar is
  const st=cuStand(k),lang=st.darts.length||3,j=k.p.length-lang+i;
  if(i>=lang||j<0||!k.p[j])return;
  k.p[j]=cuPijl(n,m,cuXY);cuXY=null;msg='Pijl '+(i+1)+' verbeterd: '+k.p[j].lab;cuEinde(k);
  if(k.done){cuKlaar(k);return}
  cuSave();renderOv()}

// ---------- schermen ----------
const cuGem=(st,i)=>st.n[i]?(st.t[i]/st.n[i]*3).toFixed(1).replace('.',','):'–';
// Volgorde van de ranglijst: hoogste totaal eerst; de winnaar van het bullen staat bovenaan
function cuRang(k,st){return k.names.map((_,i)=>i).sort((a,b)=>st.t[b]-st.t[a]||(b===k.win)-(a===k.win)||a-b)}
function cuTabel(dark){const k=CU(),st=cuStand(k),ix=k.done?cuRang(k,st):k.names.map((_,i)=>i);
  return`<table class="tbl sptbl${dark?' dk':''} cutbl"><thead><tr><th class="tn">Speler</th><th>Beste</th><th>Gem.</th><th>Totaal</th></tr></thead><tbody>${ix.map(i=>`<tr class="${k.on&&(k.bull?k.bull.ps.includes(i):st.cur===i)?'on':''}"><td class="tn">${esc(cuN(i))}</td><td>${st.b[i].length?Math.max(...st.b[i]):'–'}</td><td>${cuGem(st,i)}</td><td class="pt">${st.t[i]}</td></tr>`).join('')}</tbody></table>`}
// Alle beurten onder elkaar (uitslag)
function cuBeurten(){const k=CU(),st=cuStand(k),ix=cuRang(k,st);
  return`<div class="cusc"><table class="tbl sptbl cutbl"><thead><tr><th class="tn">Beurt</th>${Array.from({length:CU_BEURTEN},(_,i)=>`<th>${i+1}</th>`).join('')}</tr></thead><tbody>${ix.map(i=>`<tr><td class="tn">${esc(cuN(i))}</td>${Array.from({length:CU_BEURTEN},(_,b)=>`<td>${st.b[i][b]===undefined?'–':st.b[i][b]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
const cuUitslag=k=>{const st=cuStand(k);return k.names.length===1?st.t[0]+' punten':cuN(k.win)+' wint!'};
function vCountup(){const k=CU();
  if(k.on)return`<h2>Count-up</h2><p class="stat">Bezig: ${k.names.map((_,i)=>esc(cuN(i))).join(', ')}</p><div class="row"><button class="btn pri big" data-cua="open">Verder spelen</button></div>`;
  if(k.done)return`<h2>Uitslag Count-up</h2><p class="stat" style="color:var(--pinkt);font-size:20px"><b>${esc(cuUitslag(k))}</b>${k.bull?' Na bullen.':''}</p>${cuTabel()}${cuBeurten()}
    <div class="row" style="margin:12px 0 0"><button class="btn pri" data-cua="start">Opnieuw met dezelfde spelers</button><button class="btn" data-cua="nieuw">Nieuw spel</button><button class="btn" data-cua="undo">Laatste pijl terug</button></div>`;
  return`<h2>Count-up</h2><p class="stat">Gooi om de beurt 3 pijlen, ${CU_BEURTEN} beurten lang. Alle punten tellen op: wie het hoogste totaal gooit, wint. Gelijk bovenaan? Dan beslist één pijl op de bull. Voor 1 tot ${CU_SPELERS} spelers.</p>
  <form id="cuf" class="row" style="max-width:560px"><input type="text" id="cunm" maxlength="24" list="spl-dl" placeholder="Naam speler" autocomplete="off" aria-label="Naam speler"><button class="btn pri">Toevoegen</button></form>${prChips('cunm')}
  ${k.names.length?`<ul class="list">${k.names.map((n,i)=>`<li><span class="sd">${i+1}</span><span class="n">${esc(n)}</span><button class="x" data-cudel="${i}" aria-label="Verwijder ${esc(n)}">×</button></li>`).join('')}</ul>`:'<p class="empty">Nog geen spelers. Voeg er minstens 1 toe.</p>'}
  ${msg?`<p class="stat" style="color:var(--pinkt)">${esc(msg)}</p>`:''}
  <div class="row"><button class="btn pri big" data-cua="start"${k.names.length?'':' disabled'}>Start Count-up</button></div>`}
// Bullen bij gelijkspel: camera, tik op het bord of zelf de winnaar aanwijzen
function cuBullHtml(k,big){const b=k.bull,R=cuBull(b),kl=big?'tvact':'bullk',pri=big?'pri':'btn pri',sec=big?'':'btn';
  const rij=b.ps.map((i,x)=>{const d=b.d[i];return`<li class="${R.done&&R.win===i?'w':''}"><span>${x+1}. ${esc(cuN(i))}</span><b>${d?esc(d.lab)+' · '+bdCm(d.r):'<i>nog gooien</i>'}</b></li>`}).join('');
  const kies=`<p class="${big?'bdmsg':'bdor'}">${camOn||big?'Of kies zelf wie het dichtst bij zit:':'Wie zit het dichtst bij de bull?'}</p><div class="${kl}">${b.ps.map(i=>`<button class="${camOn||big?sec:pri}" data-cuwin="${i}">${esc(cuN(i))}</button>`).join('')}</div>`;
  return`${camOn||big||Object.keys(b.d).length?`<ul class="bdl">${rij}</ul>`:''}${!R.done?(big&&!monLocal?'':kies)
    :R.win===null?`<p class="bdmsg">Even dichtbij! ${R.top.map(i=>esc(cuN(i))).join(' en ')} gooien nog een keer.</p>${big&&!monLocal?'':`<div class="${kl}"><button class="${pri}" data-cua="bullre">Opnieuw bullen</button></div>`}`
    :`<p class="bdmsg"><b>${esc(cuN(R.win))}</b> zit het dichtst bij.</p>${big&&!monLocal?'':`<div class="${kl}"><button class="${pri}" data-cuwin="${R.win}">${esc(cuN(R.win))} wint</button><button class="${sec}" data-cua="bullre">Opnieuw bullen</button></div>`}`}`}
function cuKop(k,st){return`<small>Beurt ${st.beurt} van ${CU_BEURTEN} · aan de beurt</small><div class="kln">${esc(cuN(st.cur))}</div>`}
function cuOv(){const k=CU(),st=cuStand(k),som=st.darts.reduce((q,x)=>q+x.v,0);
  const stop=`<div class="row">${cuStopConf?`<span class="stat" style="margin:0">Spel stoppen zonder winnaar?</span><button class="btn pri" data-cua="stopja">Ja, stoppen</button><button class="btn" data-cua="stopnee">Doorspelen</button>`:'<button class="btn" data-cua="stop">Stoppen</button>'}</div>`;
  return`<div class="ovb klov">
   <div class="ovh"><span>Count-up · ${CU_BEURTEN} beurten</span><span class="ovr"><button class="btn" data-a="monlocal">Monitor</button>${camBtn()}<button class="btn" data-a="sound">${S.sound?'Geluid aan':'Geluid uit'}</button><button class="btn" data-cua="close">Menu</button></span></div>
   ${camInfo()}${k.bull?`<div class="bullb"><h3>Bullen</h3><p>${k.bull.ps.map(i=>esc(cuN(i))).join(' en ')} staan gelijk op ${st.t[k.bull.ps[0]]}. Ieder gooit één pijl op de bull; wie het dichtst bij zit, wint.</p>${cuBullHtml(k,false)}</div>
   <div class="row"><button class="btn" data-cua="undo">Pijl terug</button></div>`
   :`<div class="spt klt">${cuKop(k,st)}<small>Totaal ${st.t[st.cur]}${st.darts.length?' · deze beurt '+som:''}</small></div>
   <div class="slots sp2">${[0,1,2].map(i=>st.darts[i]?`<button disabled>${esc(st.darts[i].lab)}</button>`:`<span>Pijl ${i+1}</span>`).join('')}</div>
   <div class="msg">${esc(msg)}</div>
   <div class="mods">${[[1,'Single'],[2,'Dubbel'],[3,'Triple']].map(([m,l])=>`<button data-cum="${m}" class="${cuMod===m&&m>1?'on':''}">${l}</button>`).join('')}</div>
   <div class="nums">${Array.from({length:20},(_,i)=>`<button data-cun="${i+1}">${cuMod===3?'T':cuMod===2?'D':''}${i+1}</button>`).join('')}<button data-cun="25" class="w2">${cuMod===2?'Bull 50':'25'}</button><button data-cun="0" class="w2">Mis</button><button data-cua="undo" class="w1" aria-label="Pijl terug">⌫</button></div>`}
   ${cuTabel(true)}
   ${stop}</div>`}
// Monitor-weergave
function tvCountup(){const k=CU(),st=cuStand(k),ctx='Count-up · '+CU_BEURTEN+' beurten',max=Math.max(0,...st.t);
  const ix=k.done?cuRang(k,st):k.names.map((_,i)=>i);
  const bord=`<div class="tvspb cutv${ix.length>4?' veel':''}">${ix.map(i=>`<div class="tvspp${(k.on&&(k.bull?k.bull.ps.includes(i):st.cur===i))||(k.done&&k.win===i&&k.names.length>1)?' on':''}"><b>${esc(cuN(i))}</b><span class="${max&&st.t[i]===max?'cumax':''}">${st.t[i]}</span><small>gem. ${cuGem(st,i)}${st.b[i].length?' · beste '+Math.max(...st.b[i]):''}</small></div>`).join('')}</div>`;
  if(!k.on)return{ctx,html:`<div class="tvgm"><div class="tvspm"><small>Uitslag${k.done&&k.bull?' · na bullen':''}</small><div class="tvspw">${esc(k.done?cuUitslag(k):'Count-up')}</div>${monLocal?`<div class="tvact"><button class="pri" data-cua="start">Opnieuw</button><button data-cua="undo">Laatste pijl terug</button><button data-a="monklaar">Klaar</button></div>`:''}</div><div class="tvspr">${bord}</div></div>`};
  const tik=(cur,key)=>monLocal?`<div class="tvbw tvspbd">${boardSvg(cur,false,key,true)}<p class="tvtap">Tik op het bord waar je pijl zit</p><div class="tvact"><button data-cun="0">Mis</button><button data-cua="undo">⌫ Pijl terug</button></div></div>`:'';
  if(k.bull)return{ctx,html:`<div class="tvgm"><div class="tvspm"><small>Gelijkspel op ${max}</small><div class="kln">Bullen</div>${cuBullHtml(k,true)}</div><div class="tvspr">${bord}${tik(k.bull.ps.filter(i=>k.bull.d[i]).map(i=>k.bull.d[i]),'cub'+k.p.length+':')}</div></div>`};
  return{ctx,html:`<div class="tvgm"><div class="tvspm">${cuKop(k,st)}<div class="tvspn">${st.t[st.cur]}</div>
    <div class="tvsl">${[0,1,2].map(i=>`<span class="${st.darts[i]?'f':''}">${st.darts[i]?esc(st.darts[i].lab):''}</span>`).join('')}</div></div>
    <div class="tvspr">${bord}${tik(st.darts,'cu'+(k.p.length-st.darts.length)+':')}</div></div>`}}
// Live kijken: korte samenvatting
function cuLiveSum(){const k=CU(),st=cuStand(k);return{t:'Count-up',a:k.names.map((_,i)=>cuN(i)).join(' · '),b:'',sc:k.bull?'bullen':'beurt '+st.beurt+' van '+CU_BEURTEN}}

// ---------- knoppen ----------
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-cua],[data-cun],[data-cum],[data-cudel],[data-cuwin]');if(!t)return;
  const k=CU();
  if(t.dataset.cun!==undefined){const n=+t.dataset.cun;cuDart(n,n===0?0:cuMod);return}
  if(t.dataset.cum){const m=+t.dataset.cum;cuMod=cuMod===m?1:m;renderOv();return}
  if(t.dataset.cuwin!==undefined){cuBullWin(+t.dataset.cuwin);return}
  if(t.dataset.cudel!==undefined){k.names.splice(+t.dataset.cudel,1);msg='';save();render();return}
  const a=t.dataset.cua;
  if(a==='start'){cuStart();return}
  if(a==='nieuw'){k.on=false;k.done=false;msg='';save();render();return}
  if(a==='open'){cuHidden=false;render();return}
  if(a==='close'){cuHidden=true;render();return}
  if(a==='undo'){cuUndo();return}
  if(a==='bullre'){cuBullWeer();return}
  if(a==='stop'){cuStopConf=true;renderOv();return}
  if(a==='stopnee'){cuStopConf=false;renderOv();return}
  if(a==='stopja'){cuStopConf=false;k.on=false;k.done=false;msg='Count-up gestopt';cuHidden=false;save();render();return}});
document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='cuf')return;e.preventDefault();
  const el=document.getElementById('cunm'),k=CU(),n=String(el&&el.value||'').trim().slice(0,24);
  if(!n)return;if(k.names.some(x=>nk(x)===nk(n))){msg=n+' staat er al in';render();return}
  if(k.names.length>=CU_SPELERS){msg='Maximaal '+CU_SPELERS+' spelers';render();return}
  k.names.push(n);msg='';save();render();setTimeout(()=>{const i=document.getElementById('cunm');if(i)i.focus()},30)});

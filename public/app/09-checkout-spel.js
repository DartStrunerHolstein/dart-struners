/* ---------- checkout-spel: 20 getallen uitgooien ---------- */
// Twee soorten (p.px = pijlen per getal, zie BESLISSINGEN.md):
//   3 pijlen: alle getallen van 41 t/m 60.
//   6 pijlen: 20 verschillende getallen uit 61 t/m 141, in 2 beurten van 3 (p.bt = beurt 0/1); met 2 spelers om en om per 3.
//             p.r1 = pijlen uit de eerste beurt per speler, p.af = speler is klaar met dit getal. Bust = getal meteen voorbij.
const SEGS=(()=>{const a=[];for(let i=1;i<=20;i++){a.push({l:String(i),v:i,d:0,t:0},{l:'D'+i,v:2*i,d:1,t:2},{l:'T'+i,v:3*i,d:0,t:1})}a.push({l:'25',v:25,d:0,t:1.5},{l:'Bull',v:50,d:1,t:3});return a})();
const FPREF=['D20','D16','D10','D8','D18','D12','D4','D14','D6','D2','D19','D17','D15','D13','D11','D9','D7','D5','D3','D1','Bull'];
function routes(t,left,name){
  const o=S.dout?ddOrder(name):null,PREF=o?[...o.map(n=>'D'+n),'Bull']:FPREF;
  const fin=SEGS.filter(x=>S.dout?x.d:1),fp=l=>{const i=PREF.indexOf(l);return i<0?30:i},out=[];
  fin.filter(f=>f.v===t).forEach(f=>out.push({r:[f.l],k:fp(f.l)-100}));
  if(left>1)SEGS.filter(a=>!(a.t>0&&a.t<3&&a.v<=20)).forEach(a=>fin.forEach(f=>{if(a.v+f.v===t)out.push({r:[a.l,f.l],k:a.t*25+fp(f.l)})}));
  const seen=new Set(),sl=l=>/^\d+$/.test(l)&&l!=='25'?'S'+l:l;return out.sort((x,y)=>x.k-y.k).filter(x=>{const k=x.r.join(' ');if(seen.has(k))return false;seen.add(k);return true}).map(x=>x.r.map(sl))}
const SP=()=>{if(!S.spel||typeof S.spel!=='object')S.spel=DEF().spel;const p=S.spel,d=DEF().spel;for(const k in d)if(!(k in p))p[k]=d[k];if(!Array.isArray(p.darts))p.darts=[];if(!Array.isArray(p.hist))p.hist=[];if(!Array.isArray(p.hits))p.hits=[0,0];if(!Array.isArray(p.tries))p.tries=[0,0];if(!Array.isArray(p.names))p.names=['',''];
  if(p.px!==6)p.px=3;if(!Array.isArray(p.r1)||p.r1.length<2)p.r1=[[],[]];if(!Array.isArray(p.af))p.af=[false,false];return p};
const spSoort=px=>px===6?{van:61,tot:141,t:'61–141'}:{van:41,tot:60,t:'41–60'};
const spSom=l=>l.reduce((q,x)=>q+x.v,0);
const spRem=p=>p.target-spSom(p.px===6?p.r1[p.cur]||[]:[])-spSom(p.darts);
const spOver=p=>(p.px===6&&p.bt===0?6:3)-p.darts.length;
// Mogelijke routes; boven de 60 is er meestal een derde pijl nodig, dan staat het gewone uitgooi-voorstel voorop
function spRoutes(p){const rem=spRem(p),left=spOver(p),nm=spN(p.cur),rs=routes(rem,left,nm);
  if(p.px!==6||left<3)return rs;
  const c=ckFor(rem,3,nm);if(!c)return rs;
  const r=c.replace(' ★','').split(' ').map(l=>/^\d+$/.test(l)&&l!=='25'?'S'+l:l),k=r.join(' ');
  return r.length<3?rs:[r,...rs.filter(x=>x.join(' ')!==k)]}
// Vanuit Training in de carrière (/spel?training=<save>): je speelt alleen, onder je eigen profiel, en een hele ronde wordt bij je training bewaard
const TRAIN=SPELP?Math.min(3,+(new URLSearchParams(location.search).get('training'))||0):0;
function spTrain(){document.documentElement.classList.add('cdonker');const p=SP(),ik=prIk();if(!ik){location.replace('/carriere');return}
  if(p.on)return; // er loopt nog een spel: eerst verder spelen
  p.px=new URLSearchParams(location.search).get('px')==='6'?6:3;p.n=1;p.names=[ik.n,''];p.done=false;p.tr=TRAIN;spSave()}
async function spTrainKlaar(p){const ik=prIk();if(!p.tr||p.n!==1||!ik)return'';
  if(p.idx<p.order.length)return'Gestopt: alleen een hele ronde van 20 getallen komt bij je training.';
  try{const r=await fetch('/api/carriere/training',{method:'POST',headers:{'Content-Type':'application/json','X-Speler-Id':ik.id,'X-Speler-Token':ik.t,'X-Save':String(p.tr)},body:JSON.stringify({px:p.px,score:p.hits[0]})});if(r.ok)return'Bewaard bij je training.'}catch(e){}
  return'Je training kon niet bewaard worden.'}
const spN=i=>{const p=SP(),n=String(p.names[i]||'').trim();return n||(p.n===2?'Speler '+(i+1):'Jij')};
let spMod=1,spHidden=false,spConf=false;
function spSay(){const p=SP();if(!p.on)return;const rem=spRem(p);
  say(caller()?(p.n===2?spN(p.cur)+', you require '+rem:'You require '+rem):(p.n===2?spN(p.cur)+', gooi '+rem+' uit':'Gooi '+rem+' uit'),false,[...(p.n===2?[['v:'+spN(p.cur),'yr_'+rem]]:[]),['yr_'+rem],['you_require',String(rem)]])}
function spDart(n){const p=SP();if(!p.on)return;
  if(n===25&&spMod===3){msg='Triple bull bestaat niet';renderOv();return}
  const lab=n===0?'Mis':n===25?(spMod===2?'Bull':'25'):(spMod===3?'T':spMod===2?'D':'')+n,d={lab,v:n*spMod,dbl:spMod===2&&n>0};spMod=1;if(spXY){d.x=spXY.x;d.y=spXY.y}spXY=null;
  p.darts.push(d);
  const rem=spRem(p),who=spN(p.cur),alle=(p.px===6?p.r1[p.cur]:[]).concat(p.darts).map(x=>x.lab);
  const ok=rem===0&&(!S.dout||d.dbl),bust=!ok&&(rem<=0||(S.dout&&rem===1)),fail=bust||(!ok&&spOver(p)<=0);
  if(ok){p.hits[p.cur]++;p.tries[p.cur]++;p.hist.unshift({w:p.cur,t:p.target,r:alle,ok:1});p.hist=p.hist.slice(0,40);
    msg=`Uitgegooid! ${p.n===2?who+': ':''}${p.target} via ${alle.join(' · ')}`;ev({k:'co',who:(p.n===2?who+' gooit ':'')+p.target+' uit'});
    say('Game shot!',false,[['gameshot']]);
    p.af[p.cur]=true;spNext();return}
  if(fail){p.tries[p.cur]++;p.hist.unshift({w:p.cur,t:p.target,r:alle,ok:0});p.hist=p.hist.slice(0,40);
    p.af[p.cur]=true;
    msg=bust?`Bust! ${p.n===2?who+' ':''}${p.target} niet uitgegooid`:`${p.n===2?who+': ':''}${p.target} niet uitgegooid`;spNext();return}
  if(p.darts.length>=3){p.r1[p.cur]=p.darts;msg=`${p.n===2?who+': ':''}nog ${rem} over`;spNext();return} // 6 pijlen: eerste beurt klaar
  msg='';spSave();renderOv()}
function spShuffle(px){const s=spSoort(px),a=Array.from({length:s.tot-s.van+1},(_,i)=>s.van+i);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,20)}
function spNul(p){p.bt=0;p.r1=[[],[]];p.af=[false,false]}
function spStart(){const p=SP();if(!TRAIN)p.tr=0;p.on=true;p.done=false;p.cur=0;p.darts=[];p.hits=[0,0];p.tries=[0,0];p.hist=[];p.order=spShuffle(p.px);spNul(p);p.idx=0;p.target=p.order[0];msg='';spMod=1;spSave();render();spSay()}
function spNext(){const p=SP();p.darts=[];camTurnDone(null);
  if(p.px===6){let k=p.bt*p.n+p.cur+1;while(k<2*p.n&&p.af[k%p.n])k++;
    if(k<2*p.n){p.bt=Math.floor(k/p.n);p.cur=k%p.n;spSave();renderOv();spSay();return}}
  else if(p.n===2&&p.cur===0){p.cur=1;spSave();renderOv();spSay();return}
  p.cur=0;p.idx++;spNul(p);
  if(p.idx>=p.order.length){spFinish();return}
  p.target=p.order[p.idx];spSave();renderOv();spSay()}
const topKey=n=>String(n||'').trim().toLowerCase();
let top={v:-1,list:[],list6:[]};
function topTake(t){if(!t||!Array.isArray(t.list)||t.v===top.v)return false;const rij=L=>(Array.isArray(L)?L:[]).filter(x=>x&&typeof x.n==='string').map(x=>({k:String(x.k||''),n:x.n.slice(0,24),s:+x.s||0,d:+x.d||0}));top={v:+t.v||0,list:rij(t.list),list6:rij(t.list6)};return true}
function topRefresh(){[3,6].forEach(px=>{const el=document.getElementById('sptop'+px);if(el)el.innerHTML=spTopHtml(false,0,px)})}
async function spFinish(){const p=SP();p.on=false;p.done=true;p.darts=[];spHidden=false;msg='Score opslaan…';spSave();render();window.scrollTo(0,0);
  const rec=[],noTop=[],todo=(p.n===2?[0,1]:[0]).filter(i=>String(p.names[i]||'').trim());
  for(const i of todo){const nm=String(p.names[i]).trim();
    const pr=prOf(nm),det=p.hist.filter(h=>h.w===i).reverse().map(h=>({t:h.t,ok:h.ok?1:0,d:h.r.length,f:h.ok?String(h.r[h.r.length-1]||''):'',r:h.r.slice(0,3)}));
    try{const r=await fetch('/api/spel/score',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({name:nm,score:p.hits[i],spel:String(p.px)},pr?{pid:pr.id,t:pr.t}:{},pr&&p.px===3?{det}:{}))});const d=await r.json().catch(()=>({}));
      if(r.ok&&d.record&&p.hits[i]>0)rec.push(nm);
      if(r.status===403){if(pr)prSet(prList().filter(x=>x.id!==pr.id));noTop.push(nm)}}catch(e){}}
  msg=rec.length?'Nieuw record voor '+rec.join(' en ')+'!':todo.length?'':'Zonder naam komt je score niet op het leaderboard.';
  if(noTop.length)msg=(msg?msg+' ':'')+noTop.join(' en ')+(noTop.length>1?' hebben':' heeft')+' een profiel: log in met de pincode, dan telt de score mee.';
  if(rec.length)ev({k:'co',who:'Nieuw record: '+rec.join(' en ')});
  if(p.tr){const t=await spTrainKlaar(p);if(t)msg=(msg?msg+' ':'')+t}
  try{const r=await fetch('/api/spel/top',{cache:'no-store'});topTake(await r.json())}catch(e){}
  spSave();render()}
const spSave=()=>{if(SPELP){try{localStorage.setItem('dartstruners-spel',JSON.stringify({spel:S.spel,dout:S.dout,sound:S.sound,voice:S.voice}))}catch(e){}}else save()};
const spTop=px=>px===6?top.list6:top.list;
function spTopHtml(dark,max,px){const L=spTop(px).slice(0,max||50);
  if(!L.length)return`<p class="${dark?'kempty':'empty'}">Nog geen scores. Vul je naam in en speel een spel om op het leaderboard te komen.</p>`;
  const del=!dark&&admin&&ADM()&&!SID&&!SPELP;
  return`<table class="tbl sptbl${dark?' dk':''}"><thead><tr><th>#</th><th class="tn">Speler</th><th>Punten</th>${del?'<th></th>':''}</tr></thead><tbody>${L.map((x,i)=>`<tr><td><span class="rk${i===0?' one':''}">${i+1}</span></td><td class="tn">${esc(x.n)}</td><td class="pt">${x.s}</td>${del?`<td><button class="x" data-topdel="${esc(x.k)}" data-px="${px===6?6:3}" aria-label="Verwijder ${esc(x.n)}">×</button></td>`:''}</tr>`).join('')}</tbody></table>`}
const pct=(h,t)=>t?Math.round(h/t*100)+'%':'–';
function spTable(dark){const p=SP(),ix=p.n===2?[0,1]:[0];
  return`<table class="tbl sptbl${dark?' dk':''}"><thead><tr><th class="tn">Speler</th><th>Punten</th><th>Gespeeld</th><th>%</th></tr></thead><tbody>${ix.map(i=>`<tr><td class="tn">${esc(spN(i))}</td><td class="pt">${p.hits[i]}</td><td>${p.tries[i]} / 20</td><td>${pct(p.hits[i],p.tries[i])}</td></tr>`).join('')}</tbody></table>`}
function spTopBlok(px){const so=spSoort(px),mag=spTop(px).length&&admin&&ADM()&&!SID&&!SPELP;
  return`<h2 style="margin-top:28px">${SPELP||SID?'Leaderboard':'Checkout-leaderboard'} ${so.t}</h2><p class="stat">${px===6?'6':'3'} pijlen per getal. Voor iedereen samen: per speler de hoogste score (max. 20 punten).${SPELP?'':` Iedereen kan meespelen via <a href="/spel">${esc(location.origin)}/spel</a>.`}</p><div id="sptop${px}">${spTopHtml(false,0,px)}</div>${!mag?'':spConf===px?`<div class="conf"><p style="margin:0 0 10px">Het hele leaderboard ${so.t} wordt gewist.</p><div class="row"><button class="btn pri" data-a="sptopclear">Ja, wissen</button><button class="btn" data-a="sptopno">Annuleren</button></div></div>`:`<div class="row" style="margin-top:10px"><button class="btn" data-a="sptopask" data-px="${px}">Leaderboard ${so.t} wissen</button></div>`}`}
// Ranglijsten op Live kijken en de monitor: 41–60 en (zodra er scores zijn) 61–141
function spTopKijk(){return`<div class="kscroll"><h2 class="tvh2">Checkout-top</h2><p class="kempty" style="margin:0 0 12px">Hoogste score per speler, max. 20 punten. Zelf spelen? Ga naar ${esc(location.origin)}/spel</p>${[3,6].filter(px=>spTop(px).length).map(px=>`<h3 class="kh">${spSoort(px).t} · ${px} pijlen</h3>${spTopHtml(true,0,px)}`).join('')}</div>`}
const spTopIets=()=>top.list.length+top.list6.length>0;
function vSpel(){const p=SP();
  if(p.on)return`<h2>Checkout-spel</h2><p class="stat">Bezig: ${esc(spN(0))}${p.n===2?' tegen '+esc(spN(1)):''}${TRAIN&&!p.tr?'. Dit is een gewoon spel; maak het eerst af, daarna kun je trainen.':''}</p><div class="row"><button class="btn pri big" data-a="spopen">Verder spelen</button></div>`;
  const top=spTopBlok(p.px);
  if(p.done)return`<h2>Uitslag</h2>${msg?`<p class="stat" style="color:var(--pinkt)">${esc(msg)}</p>`:''}${p.n===2?`<p class="stat">${p.hits[0]===p.hits[1]?'Gelijkspel!':esc(spN(p.hits[0]>p.hits[1]?0:1))+' wint met '+Math.max(...p.hits)+' – '+Math.min(...p.hits)+' punten'}</p>`:`<p class="stat">${p.hits[0]} van de 20 punten</p>`}${spTable()}
   <div class="row" style="margin:12px 0 0"><button class="btn pri" data-a="spstart">${TRAIN?'Nog een keer':'Opnieuw met dezelfde spelers'}</button>${TRAIN?'<a class="btn" href="/carriere#training">Terug naar Training</a>':'<button class="btn" data-a="spnew">Nieuw spel</button>'}</div>${(()=>{const L=(p.n===2?[0,1]:[0]).map(i=>String(p.names[i]||'').trim()).filter(n=>n&&prOf(n));if(p.px===6)return'';return L.length?`<p class="stat" style="margin-top:12px">${L.map(n=>`<a href="/kijk?dis=co&speler=${encodeURIComponent(fixName(n))}">Statistieken van ${esc(fixName(n))} ›</a>`).join(' · ')}</p>`:`<p class="stat" style="margin-top:12px">Met een profiel worden je statistieken per getal bewaard.</p>`})()}${top}`;
  return`<h2>Checkout-spel</h2><div class="mode"><button data-spx="3" class="${p.px===3?'on':''}">41–60 · 3 pijlen</button><button data-spx="6" class="${p.px===6?'on':''}">61–141 · 6 pijlen</button></div>
  <p class="stat">${p.px===6?`Je krijgt 20 verschillende getallen tussen 61 en 141, elk spel andere. Je hebt 6 pijlen per getal, in 2 beurten van 3${p.n===2?' (om en om)':''}. Gooi je jezelf kapot, dan is dat getal meteen voorbij. Uitgegooid = 1 punt, dus maximaal 20 punten.`:'Alle 20 getallen van 41 tot en met 60 komen één keer langs, in willekeurige volgorde. Je hebt 3 pijlen per getal. Uitgegooid = 1 punt, dus maximaal 20 punten.'}</p>
  ${TRAIN?`<p>Je traint als <b>${esc(spN(0))}</b>.</p><div class="row"><button class="btn pri big" data-a="spstart">Start training</button></div>${top}`:`<div class="mode"><button data-spn="1" class="${p.n===1?'on':''}">1 speler</button><button data-spn="2" class="${p.n===2?'on':''}">2 spelers</button></div>
  <div style="max-width:560px;display:grid;gap:8px;margin:12px 0"><input type="text" id="sp1" maxlength="24" list="spl-dl" autocomplete="off" placeholder="${p.n===2?'Speler 1':'Je naam'}" value="${esc(p.names[0])}" aria-label="Speler 1">${p.n===2?`<input type="text" id="sp2" maxlength="24" list="spl-dl" autocomplete="off" placeholder="Speler 2" value="${esc(p.names[1])}" aria-label="Speler 2">`:''}${prChips(p.n===2?'sp1,sp2':'sp1')}</div>
  <div class="set"><label>Uitgooien<select id="dout"><option value="1"${S.dout?' selected':''}>Dubbel uit</option><option value="0"${S.dout?'':' selected'}>Enkel uit</option></select></label></div>
  <p class="stat" style="margin:4px 0 12px">Vul een naam in om op het leaderboard te komen.</p>
  <div class="row"><button class="btn pri big" data-a="spstart">Start spel</button></div>${top}`}`}
function spOv(){const p=SP(),rem=spRem(p),left=spOver(p),rs=spRoutes(p),b1=p.px===6&&p.bt===1;
  return`<div class="ovb">
   <div class="ovh"><span>Checkout-spel · ${S.dout?'dubbel uit':'enkel uit'} · ${p.px} pijlen</span><span class="ovr"><button class="btn" data-a="monlocal">Monitor</button>${camBtn()}<button class="btn" data-a="sound">${S.sound?'Geluid aan':'Geluid uit'}</button><button class="btn" data-a="spclose">Menu</button></span></div>
   ${camInfo()}<div class="spt"><small>Getal ${Math.min(p.idx+1,20)} van 20 · ${p.n===2?esc(spN(p.cur))+' gooit uit':'gooi uit'}${p.px===6?' · beurt '+(p.bt+1)+' van 2':''}</small><div class="spn">${rem}</div><small>${p.darts.length||b1?'van '+p.target+' · nog '+left+(left>1?' pijlen':' pijl'):p.px+' pijlen'}</small></div>
   <div class="slots sp2">${[0,1,2].map(i=>p.darts[i]?`<button disabled>${esc(p.darts[i].lab)}</button>`:`<span>Pijl ${i+1}</span>`).join('')}</div>
   <div class="msg">${esc(msg)}</div>
   <div class="sprt"><small>${rs.length?'Mogelijke routes':left===1?'Met 1 pijl niet uit te gooien':'Niet meer uit te gooien'}</small><div>${rs.slice(0,8).map(r=>`<span>${r.map(esc).join(' · ')}</span>`).join('')}${rs.length>8?`<span class="more">+${rs.length-8} meer</span>`:''}</div></div>
   <div class="mods">${[[1,'Single'],[2,'Dubbel'],[3,'Triple']].map(([m,l])=>`<button data-smod="${m}" class="${spMod===m&&m>1?'on':''}">${l}</button>`).join('')}</div>
   <div class="nums">${Array.from({length:20},(_,i)=>`<button data-sn="${i+1}">${spMod===3?'T':spMod===2?'D':''}${i+1}</button>`).join('')}<button data-sn="25" class="w2">${spMod===2?'Bull 50':'25'}</button><button data-sn="0" class="w2">Mis</button><button data-a="spundo" class="w1" aria-label="Pijl terug">⌫</button></div>
   ${spTable(true)}
   <div class="row"><button class="btn" data-a="spstop">Stoppen</button></div></div>`}
function tvSpel(){const p=SP(),rem=spRem(p),rs=p.on?spRoutes(p):[],ix=p.n===2?[0,1]:[0];
  const ctx=`Checkout-spel · ${S.dout?'dubbel uit':'enkel uit'} · ${p.px} pijlen`;
  const board=`<div class="tvspb">${ix.map(i=>`<div class="tvspp${p.on&&p.cur===i&&p.n===2?' on':''}"><b>${esc(spN(i))}</b><span>${p.hits[i]}</span><small>${p.hits[i]===1?'punt':'punten'} · ${p.tries[i]} van 20 gespeeld</small></div>`).join('')}</div>`;
  if(!p.on){const w=p.n===2&&p.hits[0]!==p.hits[1]?spN(p.hits[0]>p.hits[1]?0:1)+' wint!':p.n===2?'Gelijkspel!':'Klaar!';
    return{ctx,html:`<div class="tvgm"><div class="tvspm"><small>Uitslag</small><div class="tvspw">${esc(w)}</div>${monLocal?`<div class="tvact"><button class="pri" data-a="spstart">Opnieuw</button><button data-a="monklaar">Klaar</button></div>`:''}</div><div class="tvspr">${board}<h3 class="kh">Leaderboard</h3>${spTopHtml(true,8,p.px)}</div></div>`}}
  const hist=p.hist.slice(0,6).map(h=>`<li class="${h.ok?'ok':''}"><span>${p.n===2?esc(spN(h.w))+' · ':''}${h.t}</span><b>${h.ok?'✓ ':''}${h.r.map(esc).join(' · ')}</b></li>`).join('');
  return{ctx,html:`<div class="tvgm"><div class="tvspm"><small>Getal ${Math.min(p.idx+1,20)} van 20 · ${p.n===2?esc(spN(p.cur))+' gooit uit':'gooi uit'}${p.px===6?' · nog '+spOver(p)+(spOver(p)>1?' pijlen':' pijl'):''}</small><div class="tvspn">${rem}</div>
    <div class="tvsl">${[0,1,2].map(i=>`<span class="${p.darts[i]?'f':''}">${p.darts[i]?esc(p.darts[i].lab):''}</span>`).join('')}</div>
    <div class="tvsprt">${rs.slice(0,6).map(r=>`<span>${r.map(esc).join(' · ')}</span>`).join('')||'<span>Niet meer uit te gooien</span>'}</div></div>
    <div class="tvspr">${board}${monLocal?`<div class="tvbw tvspbd">${boardSvg(p.darts,false,'sp'+p.idx+'.'+p.bt+'.'+p.cur+':',p.darts.length<3)}<p class="tvtap">Tik op het bord waar je pijl zit</p><div class="tvact"><button data-sn="0">Mis</button><button data-a="spundo">⌫ Pijl terug</button></div></div>`:`${hist?`<ul class="tvh">${hist}</ul>`:''}${spTop(p.px).length?`<h3 class="kh">Leaderboard</h3>${spTopHtml(true,5,p.px)}`:''}`}</div></div>`}}

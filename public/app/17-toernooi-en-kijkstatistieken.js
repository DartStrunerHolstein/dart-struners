// ---------- toernooi-statistieken ----------
function tourStats(){if(!B||!R)return[];const out=S.seeds.map(n=>Object.assign(stBlank(),{name:n}));
  for(const id of Object.keys(B.M)){const o=R[id];if(!o||typeof o.a!=='number'||typeof o.b!=='number'||!out[o.a]||!out[o.b])continue;
    const t=S.turns[id];if(t&&t.a===o.a&&t.b===o.b){stTurns(out[o.a],t,0,S.game,S.dout);stTurns(out[o.b],t,1,S.game,S.dout)}
    out[o.a].lW+=o.sa||0;out[o.a].lL+=o.sb||0;out[o.b].lW+=o.sb||0;out[o.b].lL+=o.sa||0;
    if(o.win!==null&&typeof o.win==='number'){const l=o.win===o.a?o.b:o.a;out[o.win].mW++;out[l].mL++}}
  return out}
function tourPlaces(){if(!R||!R.F||R.F.win===null)return null;const lf=B.L.length?R[B.L[B.L.length-1][0]]:null;
  return{p1:S.seeds[R.F.win],p2:S.seeds[R.F.los],p3:lf&&typeof lf.los==='number'?S.seeds[lf.los]:null}}
const rkBox=(t,rows,fmt)=>`<div class="krk"><h3>${t}</h3>${rows.length?`<ol>${rows.slice(0,3).map(s=>`<li><span>${esc(s.name)}</span><b>${fmt(s)}</b></li>`).join('')}</ol>`:'<p class="empty">Nog niets</p>'}</div>`;
function vTourStats(){const A=tourStats(),pl=tourPlaces(),by=(f,v,asc)=>A.filter(f).sort((a,b)=>asc?v(a)-v(b):v(b)-v(a));
  const rows=A.slice().sort((a,b)=>b.mW-a.mW||stAvg(b)-stAvg(a));
  return`<h2>Statistieken</h2><p class="stat">${pl?'Toernooi afgelopen · kampioen '+esc(pl.p1)+'. Deze statistieken blijven bewaard bij Live kijken → Spelers.':'Wordt bijgewerkt tijdens het toernooi. Alleen wedstrijden die met darts gescoord zijn tellen mee voor gemiddelde en 180\'s.'}</p>
   <div class="lt"><div class="krks">${rkBox('Hoogste gemiddelde',by(s=>s.darts>=9,stAvg),s=>f1(stAvg(s)))}${rkBox("Meeste 180's",by(s=>s.t180>0,s=>s.t180),s=>s.t180)}${rkBox('Hoogste uitgooi',by(s=>s.hco>0,s=>s.hco),s=>s.hco)}${rkBox('Beste leg',by(s=>s.best>0,s=>s.best,1),s=>s.best+' pijlen')}</div></div>
   <div class="tscroll"><table class="tbl tst"><thead><tr><th class="tn">Speler</th><th>W–V</th><th>Legs</th><th>Gem.</th><th>180</th><th>100+</th><th>Hoogste uit</th><th>Beste leg</th><th>Uit-%</th></tr></thead><tbody>${rows.map(s=>`<tr><td class="tn">${esc(s.name)}${pl&&s.name===pl.p1?' 🏆':''}</td><td>${s.mW}–${s.mL}</td><td>${s.lW}–${s.lL}</td><td>${s.n?f1(stAvg(s)):'–'}</td><td>${s.t180}</td><td>${s.t100+s.t140+s.t180}</td><td>${s.hco||'–'}</td><td>${s.best||'–'}</td><td>${s.dAtt?Math.round(s.dHit/s.dAtt*100)+'%':'–'}</td></tr>`).join('')}</tbody></table></div>`}
const newMid=()=>Math.random().toString(36).slice(2,10).replace(/[^a-z0-9]/g,'x').padEnd(8,'x');
// Afgelopen 1 tegen 1-wedstrijd (geen solo) bewaren voor de statistieken
let mSent='',mT=0;
function matchArchive(){if(!SID||!admin||tv||S.kind!=='single'||S.single.solo||S.carr)return;const o=getO('X');if(!o||o.win===null)return;
  if(!S.single.mid){S.single.mid=newMid();save()}
  const m=XM(),t=S.turns.X,ok=t&&t.a===0&&t.b===1,KEYS=['n','darts','sum','f9s','f9d','t180','t140','t100','hi','hco','dAtt','dHit','best','wDarts','wLegs','lW','lL'];
  const legs=m==='3'?o.s:[o.sa,o.sb],tot=legs.reduce((a,b)=>a+b,0);
  const one=(n,side,w)=>{const st=stBlank();if(ok)stTurns(st,t,side,S.game,S.dout,w);st.lW=legs[side];st.lL=tot-legs[side];const pr=splFind(n),q={dd:st.dd};for(const k of KEYS)q[k]=st[k];return{n,pid:pr?pr.id:null,t:side,s:q}};
  const players=m==='2v2'&&Array.isArray(S.single.team)?[one(S.single.team[0][0],0,0),one(S.single.team[0][1],0,1),one(S.single.team[1][0],1,0),one(S.single.team[1][1],1,1)]
    :(m==='3'?[0,1,2]:[0,1]).map(i=>one(S.single.names[i]||(i?'Uit':'Thuis'),i));
  const body={mid:S.single.mid,soort:m,game:S.game,win:o.win,legs,players};
  const sig=JSON.stringify(body);if(sig===mSent)return;
  clearTimeout(mT);mT=setTimeout(()=>{fetch(API+'/wedstrijd',{method:'POST',headers:{'Content-Type':'application/json','X-Pin':pin},body:sig}).then(r=>{if(r.ok)mSent=sig}).catch(()=>{})},1200)}
// Afgelopen toernooi bewaren op de server (ook na het verlopen van de sessie)
let trSent='',trT=0;
function tourArchive(){if(!SID||!admin||tv||S.kind!=='toernooi'||!S.started)return;const pl=tourPlaces();if(!pl)return;
  if(!S.tid){S.tid=Math.random().toString(36).slice(2,10).replace(/[^a-z0-9]/g,'x').padEnd(8,'x');save()}
  const A=tourStats(),body={tid:S.tid,naam:S.name||'',game:S.game,p1:pl.p1,p2:pl.p2,p3:pl.p3,players:A.map(s=>{const pr=splFind(s.name),o={dd:s.dd};for(const k of ['n','darts','sum','f9s','f9d','t180','t140','t100','hi','hco','dAtt','dHit','best','wDarts','wLegs','mW','mL','lW','lL'])o[k]=s[k];return{n:s.name,pid:pr?pr.id:null,s:o}})};
  const sig=JSON.stringify(body);if(sig===trSent)return;
  clearTimeout(trT);trT=setTimeout(()=>{fetch(API+'/toernooi',{method:'POST',headers:{'Content-Type':'application/json','X-Pin':pin},body:sig}).then(r=>{if(r.ok)trSent=sig}).catch(()=>{})},1500)}
// Archief op de kijkpagina
let TRN={v:-1,list:[]},trnAt=0,kTour=null;
function trnFetch(force){if(!force&&Date.now()-trnAt<20000)return;trnAt=Date.now();
  fetch('/api/toernooien',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d&&Array.isArray(d.list)&&d.v!==TRN.v){TRN={v:+d.v||0,list:d.list};if(tv)renderTV();else if(admin&&!SID&&!openId)render()}}).catch(()=>{if(TRN.v<0){TRN.v=-2;if(tv)renderTV()}})}
const dDate=t=>{try{return new Date(t).toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:'numeric'})}catch(e){return''}};
const trnTitle=x=>x.naam||('Toernooi van '+dDate(x.at));
const place=(x,n)=>nk(n)===nk(x.p1)?'Kampioen':nk(n)===nk(x.p2)?'2e plaats':x.p3&&nk(n)===nk(x.p3)?'3e plaats':'';
function kTourDetail(x){const A=x.players.map(p=>Object.assign({name:p.n},p.s)),rows=A.slice().sort((a,b)=>b.mW-a.mW||stAvg(b)-stAvg(a));
  return`<button class="kback" data-ktour="">← Terug</button><h2 class="tvh2">${esc(trnTitle(x))}</h2><p class="kempty" style="margin:-4px 0 14px">${dDate(x.at)} · ${x.game} · ${x.players.length} spelers</p>
   <div class="kpod">${[['🏆',x.p1],['2',x.p2],['3',x.p3]].filter(q=>q[1]).map(([k,n])=>`<button data-ksp="${esc(n)}"><span>${k}</span><b>${esc(n)}</b></button>`).join('')}</div>
   <div class="tscroll"><table class="tbl sptbl tst dk"><thead><tr><th class="tn">Speler</th><th>W–V</th><th>Gem.</th><th>180</th><th>100+</th><th>Hoogste uit</th><th>Beste leg</th></tr></thead><tbody>${rows.map(s=>`<tr><td class="tn">${esc(s.name)}</td><td>${s.mW}–${s.mL}</td><td>${s.n?f1(stAvg(s)):'–'}</td><td>${s.t180}</td><td>${s.t100+s.t140+s.t180}</td><td>${s.hco||'–'}</td><td>${s.best||'–'}</td></tr>`).join('')}</tbody></table></div>`}
function kSpTour(L){
  return`<p class="kempty" style="margin:0 0 12px">${L.length} ${L.length===1?'toernooi':'toernooien'} · ${L.filter(q=>place(q.x,q.p.n)==='Kampioen').length}× kampioen</p>
   <div class="ktrl">${L.map(({x,p})=>{const s=p.s,pl=place(x,p.n);return`<button data-ktour="${esc(x.k)}"><div><b>${esc(trnTitle(x))}</b><small>${dDate(x.at)}${pl?' · <em>'+pl+'</em>':''}</small></div><span>${s.mW}–${s.mL} · gem. ${s.n?f1(stAvg(s)):'–'}${s.t180?' · '+s.t180+'×180':''}${s.hco?' · uit '+s.hco:''}</span><i>›</i></button>`}).join('')}</div>`}
let SST={v:-1,list:{}},sstAt=0,kSpTab='';
function sstFetch(force){if(!force&&Date.now()-sstAt<20000)return;sstAt=Date.now();
  fetch('/api/spel/stats',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d&&d.list&&typeof d.list==='object'&&d.v!==SST.v){SST={v:+d.v||0,list:d.list};if(tv)renderTV()}}).catch(()=>{if(SST.v===-1){SST.v=-2;if(tv)renderTV()}});
  if(SPL.v<0)splLoad().then(()=>{if(tv)renderTV()})}
const coAvg=x=>x.full?x.sumFull/x.full:0;
const coTot=x=>{let t=0,h=0,d=0;for(const n of Object.values(x.nums||{})){t+=n[0];h+=n[1];d+=n[2]}return{t,h,d}};
// Alle spelers: competitiespelers + spelers met checkout-statistieken (via hun profiel)
// 1 tegen 1: alle bewaarde wedstrijden per speler bij elkaar
let WED={v:-1,list:[]},wedAt=0,kDis='';
function wedFetch(force){if(!force&&Date.now()-wedAt<20000)return;wedAt=Date.now();
  fetch('/api/wedstrijden',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d&&Array.isArray(d.list)&&d.v!==WED.v){WED={v:+d.v||0,list:d.list};if(tv)renderTV();else if(admin&&!SID&&!openId)render()}}).catch(()=>{if(WED.v<0){WED.v=-2;if(tv)renderTV()}})}
const pKey=p=>{const pr=p.pid?{id:p.pid}:splFind(p.n);return pr?'p:'+pr.id:'n:'+nk(p.n)};
function wedStats(){const map=new Map();
  for(const x of WED.list){const P=x.players||[],so=x.soort||'1v1';if(P.length<2)continue;
    P.forEach((p,i)=>{const k=pKey(p);let s=map.get(k);if(!s){s=Object.assign(stBlank(),{name:p.n,kind:{}});map.set(k,s)}s.name=p.n;
      const q=p.s||{};for(const f of ['n','darts','sum','f9s','f9d','t180','t140','t100','dAtt','dHit','wDarts','wLegs','lW','lL'])s[f]+=+q[f]||0;
      s.hi=Math.max(s.hi,+q.hi||0);s.hco=Math.max(s.hco,+q.hco||0);if(q.best&&(!s.best||q.best<s.best))s.best=+q.best;
      const side=typeof p.t==='number'?p.t:i,won=x.win===side,kd=s.kind[so]=s.kind[so]||{w:0,l:0};
      if(won){s.mW++;kd.w++}else{s.mL++;kd.l++}s.form.push(won?'W':'V');
      if(so==='1v1'&&P.length===2){const o=P[1-i].n,h=s.h2h[o]=s.h2h[o]||{w:0,l:0};if(won)h.w++;else h.l++}})}
  return[...map.values()]}
const DIS=[['comp','Competitie','Stand, gemiddelden en onderling in de competitie'],['1v1','Enkele wedstrijden',"1 tegen 1, met z'n drieën en 2 tegen 2 (geen solo)"],['co','Checkout-spel','41 tot 60 uitgooien, per getal'],['tr','Toernooien','Afgelopen toernooien en wie er won']];
function kStatsData(){const comp=S.kind==='comp'&&S.comp.started;
  return{comp:comp?compStats():[],'1v1':wedStats(),co:Object.entries(SST.list).map(([id,x])=>Object.assign({name:x.n,id},x)),tr:TRN.list}}
const lstR=(t,rows,fmt,nameOf)=>`<div class="krk"><h3>${t}</h3>${rows.length?`<ol>${rows.slice(0,3).map(e=>`<li><button data-ksp="${esc(nameOf?nameOf(e):e.name)}">${esc(nameOf?nameOf(e):e.name)}</button><b>${fmt(e)}</b></li>`).join('')}</ol>`:'<p class="kempty">Nog niets</p>'}</div>`;
function rankX01(A){const by=(f,v,asc)=>A.filter(f).sort((a,b)=>asc?v(a)-v(b):v(b)-v(a));
  return`<div class="krks">${lstR('Hoogste gemiddelde',by(s=>s.darts>=9,stAvg),s=>f1(stAvg(s)))}${lstR("Meeste 180's",by(s=>s.t180>0,s=>s.t180),s=>s.t180)}${lstR('Hoogste uitgooi',by(s=>s.hco>0,s=>s.hco),s=>s.hco)}${lstR('Beste leg',by(s=>s.best>0,s=>s.best,1),s=>s.best+' pijlen')}${lstR('Uitgooi-%',by(s=>s.dAtt>=5,s=>s.dHit/s.dAtt),s=>Math.round(s.dHit/s.dAtt*100)+'%')}${lstR('Meeste gewonnen',by(s=>s.mW>0,s=>s.mW),s=>s.mW+' – '+s.mL)}</div>`}
const plist=(L,sub)=>`<h2 class="tvh2" style="margin-top:22px">Spelers</h2><p class="kempty" style="margin:-4px 0 12px">Tik op een speler voor de scores</p>
  <div class="kspl">${L.slice().sort((a,b)=>a.name.localeCompare(b.name,'nl')).map(e=>`<button data-ksp="${esc(e.name)}"><b>${esc(e.name)}</b><span>${sub(e)}</span><em>›</em></button>`).join('')}</div>`;
function kSpelers(){
  if(KIJK){cTFetch(mainD&&typeof mainD.v==='number'?mainD.v:ver);sstFetch();trnFetch();wedFetch();ddFetch()}
  if(kTour){const x=TRN.list.find(q=>q.k===kTour);if(x)return kTourDetail(x);kTour=null}
  const D=kStatsData(),loading=KIJK&&(TRN.v===-1||SST.v===-1||WED.v===-1);
  const dis=DIS.filter(([k])=>k!=='comp'||(S.kind==='comp'&&S.comp.started));
  if(kDis&&!dis.some(d=>d[0]===kDis))kDis='';
  if(!kDis){const nn=(n,a,b)=>n+' '+(n===1?a:b),cnt={comp:nn(D.comp.length,'speler','spelers'),"1v1":nn(WED.list.length,'wedstrijd','wedstrijden'),co:nn(D.co.length,'speler','spelers'),tr:nn(TRN.list.length,'toernooi','toernooien')};
    return`<h2 class="tvh2">Statistieken</h2><p class="kempty" style="margin:-4px 0 12px">Kies een onderdeel</p><div class="kdis">${dis.map(([k,l,sm])=>`<button data-kdis="${k}"><b>${l}</b><small>${sm}</small><span>${loading&&k!=='comp'?'…':cnt[k]}</span><em>›</em></button>`).join('')}</div>`}
  const back=`<button class="kback" data-kdis="">← Statistieken</button>`,title=DIS.find(d=>d[0]===kDis)[1];
  if(kSp!==null){const det=kSpDis(kDis,D,kSp);if(det)return`<button class="kback" data-ksp="">← ${title}</button>`+det;if(loading)return back+'<p class="kempty">Statistieken laden…</p>';kSp=null}
  if(kDis==='comp'){const A=D.comp;return`${back}<h2 class="tvh2">Competitie</h2><p class="kempty" style="margin:-4px 0 12px">Alleen wedstrijden die met darts gescoord zijn tellen mee</p>${rankX01(A)}${plist(A,s=>s.n?'gem. '+f1(stAvg(s))+' · '+s.mW+'–'+s.mL:'nog geen beurten')}`}
  if(kDis==='1v1'){const A=D['1v1'];return`${back}<h2 class="tvh2">Enkele wedstrijden</h2><p class="kempty" style="margin:-4px 0 12px">1 tegen 1, met z'n drieën en 2 tegen 2 uit vriendensessies · solo telt niet mee</p>${A.length?rankX01(A)+plist(A,s=>(s.mW+s.mL)+' wedstrijden · '+s.mW+'–'+s.mL+(s.n?' · gem. '+f1(stAvg(s)):'')):`<p class="kempty">${loading?'Laden…':'Nog geen afgelopen wedstrijden. Speel er een in een vriendensessie, dan verschijnt hij hier.'}</p>`}`}
  if(kDis==='co'){const O=D.co,byo=(f,v)=>O.filter(f).sort((a,b)=>v(b)-v(a));
    return`${back}<h2 class="tvh2">Checkout-spel</h2><p class="kempty" style="margin:-4px 0 12px">Spelers met een profiel · uitgooi-% over alle getallen van 41 tot 60</p>${O.length?`<div class="krks">${lstR('Gemiddelde score',byo(x=>x.full>0,coAvg),x=>f1(coAvg(x))+' / 20')}${lstR('Uitgooi-%',byo(x=>coTot(x).t>=20,x=>{const q=coTot(x);return q.h/q.t}),x=>{const q=coTot(x);return Math.round(q.h/q.t*100)+'%'})}${lstR('Beste score',byo(x=>x.best>0,x=>x.best),x=>x.best+' / 20')}${lstR('Meeste spellen',byo(x=>x.g>0,x=>x.g),x=>x.g)}</div>`+plist(O,x=>x.g+' gespeeld · beste '+x.best+' / 20'):`<p class="kempty">${loading?'Laden…':'Nog geen statistieken. Speel het checkout-spel met een profiel.'}</p>`}`}
  // toernooien
  const T=new Map();for(const x of TRN.list)for(const p of x.players){const k=pKey(p);let e=T.get(k);if(!e){e={name:p.n,tr:[]};T.set(k,e)}e.name=p.n;e.tr.push({x,p})}
  const TL=[...T.values()],titles=e=>e.tr.filter(q=>place(q.x,q.p.n)==='Kampioen').length;
  return`${back}<h2 class="tvh2">Toernooien</h2>${TRN.list.length?`<div class="ktrl">${TRN.list.slice(0,12).map(x=>`<button data-ktour="${esc(x.k)}"><div><b>${esc(trnTitle(x))}</b><small>${dDate(x.at)} · ${x.players.length} spelers</small></div><span>🏆 ${esc(x.p1)}</span><i>›</i></button>`).join('')}</div>
   <div class="krks" style="margin-top:16px">${lstR('Meeste titels',TL.filter(e=>titles(e)>0).sort((a,b)=>titles(b)-titles(a)),e=>titles(e)+'×')}${lstR('Meeste toernooien',TL.slice().sort((a,b)=>b.tr.length-a.tr.length),e=>e.tr.length)}</div>`+plist(TL,e=>e.tr.length+(e.tr.length===1?' toernooi':' toernooien')+(titles(e)?' · '+titles(e)+'× kampioen':'')):`<p class="kempty">${loading?'Laden…':'Nog geen afgelopen toernooien.'}</p>`}`}
// Dubbels van een speler (alle onderdelen samen)
function ddHtml(name){const dd=ddFor(name);if(!dd)return'';const {a,h}=ddTot(dd);if(!a)return'';
  const L=Object.entries(dd).filter(([,v])=>v[0]>=1).sort((x,y)=>((y[1][1]+1)/(y[1][0]+3))-((x[1][1]+1)/(x[1][0]+3))),best=ddKnown(name).slice(0,3);
  return`<h3 class="kh">Dubbels</h3><p class="kempty" style="margin:-4px 0 10px">${h} van ${a} pijlen op een dubbel raak (${Math.round(h/a*100)}%) · alle onderdelen samen${a<20?' · vanaf 20 pijlen op dubbels stelt de app uitgooiroutes voor die op jouw beste dubbels eindigen':best.length?' · uitgooiroutes eindigen bij voorkeur op <b>'+best.map(n=>'D'+n).join(', ')+'</b> (★ in de wedstrijd)':''}</p>
   <div class="kdd">${L.map(([k,v])=>{const r=v[1]/v[0];return`<span style="--p:${Math.round(r*100)}%" class="${v[0]>=6?'':'few'}"><b>${k}</b><em>${Math.round(r*100)}%</em><small>${v[1]}/${v[0]}</small></span>`}).join('')}</div>`}
const tile=(l,v,sm)=>`<div class="kst"><small>${l}</small><b>${v}</b>${sm?`<span>${sm}</span>`:''}</div>`;
// Spelerspagina binnen één onderdeel, met links naar zijn andere onderdelen
function kSpDis(dis,D,name){const f=L=>L.find(x=>nk(x.name)===nk(name));let body='',nm=name;
  if(dis==='comp'){const s=f(D.comp);if(!s)return'';nm=s.name;body=kSpComp(s,'comp')}
  else if(dis==='1v1'){const s=f(D['1v1']);if(!s)return'';nm=s.name;body=kSpComp(s,'1v1')}
  else if(dis==='co'){const x=f(D.co);if(!x)return'';nm=x.name;body=kSpCo(x)}
  else{const L=[];for(const x of TRN.list)for(const p of x.players)if(nk(p.n)===nk(name))L.push({x,p});if(!L.length)return'';nm=L[0].p.n;body=kSpTour(L)}
  const pr=splFind(nm),also=DIS.filter(([k])=>k!==dis&&(k==='tr'?TRN.list.some(x=>x.players.some(p=>nk(p.n)===nk(nm))):f(D[k]||[]))).map(([k,l])=>`<button data-kdis="${k}" data-kspk="${esc(nm)}">${l} ›</button>`).join('');
  return`<h2 class="tvh2">${esc(nm)}</h2><p class="kempty" style="margin:-4px 0 12px">${pr?'Spelersprofiel':'Gast'}</p>${body}${ddHtml(nm)}${also?`<h3 class="kh">Ook van ${esc(nm)}</h3><div class="kalso">${also}</div>`:''}`}
function kSpComp(s,ctx){const pct=s.dAtt?Math.round(s.dHit/s.dAtt*100)+'%':'–',dbl=Object.entries(s.dbl).sort((a,b)=>b[1]-a[1])[0];
  const pos=ctx==='1v1'?0:cStand().findIndex(x=>x.n===s.name)+1,h2h=Object.entries(s.h2h).sort((a,b)=>a[0].localeCompare(b[0]));
  return`<p class="kempty" style="margin:0 0 12px">${ctx==='1v1'?'Enkele wedstrijden · '+(s.mW+s.mL)+' gespeeld':'Competitie'+(pos?' · '+pos+'e in de stand':'')}</p>
   <div class="ksts">${tile('Gemiddelde',f1(stAvg(s)),'per beurt van 3 pijlen')}${tile('Eerste 9',f1(s.f9d?s.f9s/s.f9d*3:0),'gem. eerste 3 beurten')}${tile('180',s.t180)}${tile('140+',s.t140)}${tile('100+',s.t100)}${tile('Hoogste beurt',s.hi||'–')}${tile('Hoogste uitgooi',s.hco||'–')}${tile('Uitgooi-%',pct,s.dAtt?s.dHit+' van '+s.dAtt+' pijlen op een dubbel':'')}${tile('Beste leg',s.best?s.best:'–',s.best?'pijlen':'')}${tile('Pijlen per leg',s.wLegs?f1(s.wDarts/s.wLegs):'–','gemiddeld, gewonnen legs')}${ctx==='1v1'&&s.kind?['1v1','3','2v2'].filter(k=>s.kind[k]).map(k=>tile(XML[k],s.kind[k].w+' – '+s.kind[k].l,'gewonnen – verloren')).join(''):tile('Wedstrijden',s.mW+' – '+s.mL,'gewonnen – verloren')}${tile('Legs',s.lW+' – '+s.lL,'voor – tegen')}${ctx==='1v1'?'':tile('Favoriete dubbel',dbl?esc(dbl[0]):'–',dbl?dbl[1]+'× uitgegooid':'')}${tile('Beurten',s.n,s.bust?s.bust+'× bust':'')}</div>
   <h3 class="kh">Vorm</h3>${s.form.length?`<div class="kform">${s.form.slice(-5).map(x=>`<span class="${x==='W'?'w':'v'}">${x}</span>`).join('')}</div>`:'<p class="kempty">Nog geen wedstrijden gespeeld</p>'}
   <h3 class="kh">Onderling</h3>${h2h.length?`<ul class="kh2h">${h2h.map(([n,r])=>`<li><span>${esc(n)}</span><b>${r.w} – ${r.l}</b><em>${r.w>r.l?'voor':r.w<r.l?'achter':'gelijk'}</em></li>`).join('')}</ul>`:'<p class="kempty">Nog niet tegen iemand gespeeld</p>'}`}
function kSpCo(x){const q=coTot(x),fin=Object.entries(x.fin||{}).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const cells=Array.from({length:20},(_,i)=>{const n=(x.nums||{})[41+i]||[0,0,0],r=n[0]?n[1]/n[0]:-1;
    const bg=r<0?'rgba(255,255,255,.05)':`hsl(${Math.round(r*130)} 70% ${r<0?20:32}%)`;
    return`<div class="kco" style="background:${bg}"><b>${41+i}</b><span>${n[0]?Math.round(r*100)+'%':'–'}</span><small>${n[0]?n[1]+'/'+n[0]:''}</small></div>`}).join('');
  return`<p class="kempty" style="margin:0 0 12px">Checkout-spel · 41 tot en met 60 · 3 pijlen per getal</p>
   <div class="ksts">${tile('Gespeeld',x.g,x.full!==x.g?x.full+' helemaal uitgespeeld':'spellen')}${tile('Beste score',x.best+' / 20')}${tile('Gemiddelde score',x.full?f1(coAvg(x)):'–','per volledig spel')}${tile('Uitgooi-%',q.t?Math.round(q.h/q.t*100)+'%':'–',q.h+' van '+q.t+' getallen')}${tile('Pijlen per uitgooi',q.h?f1(q.d/q.h):'–','gemiddeld')}${tile('Laatste pijl',fin.length?esc(fin[0][0]):'–',fin.length?fin.map(([k,v])=>esc(k)+' '+v+'×').join(' · '):'')}</div>
   <h3 class="kh">Per getal</h3><p class="kempty" style="margin:-4px 0 10px">Groen = vaak uit, rood = lastig</p><div class="kcos">${cells}</div>
   ${x.last&&x.last.length?`<h3 class="kh">Laatste spellen</h3><div class="klast">${x.last.slice().reverse().map(l=>`<span>${l.s}<small>/${l.n}</small></span>`).join('')}</div>`:''}`}
const KMAIN=()=>KIJK&&!SID;
function withMain(fn){
  if(!(KMAIN()&&watch&&mainS))return fn();
  const kS=S,kO=openId;S=mainS;openId=mainD&&mainD.live&&typeof mainD.live.openId==='string'?mainD.live.openId:null;try{refresh()}catch(e){}
  try{return fn()}finally{S=kS;openId=kO;try{refresh()}catch(e){}}}
async function watchStream(sid){
  const gen=++watchGen;let v=-1;
  for(;;){if(gen!==watchGen)return;
    try{watchCtl=new AbortController();
      const r=await fetch('/api/s/'+sid+'/wait?v='+v,{cache:'no-store',signal:watchCtl.signal});
      if(gen!==watchGen)return;
      if(r.status===404){watch=null;renderTV();return}
      if(!r.ok)throw new Error(r.status);
      const d=await r.json();if(gen!==watchGen)return;
      const ch=d.v!==v;v=d.v;if(ch||!tvGot){applyRemote(d);renderTV()}
    }catch(e){if(gen!==watchGen)return;await new Promise(r=>setTimeout(r,2000))}}}
function setWatch(x){
  watchGen++;try{watchCtl&&watchCtl.abort()}catch(e){}
  watch=x;tvGot=false;tvEv=0;tvFx=null;S=DEF();openId=null;darts=[];msg='';
  if(x)watchStream(x);
  else if(mainD){applyRemote(mainD)}
  kijkTab='live';renderTV();try{document.getElementById('tv').scrollTop=0}catch(e){}}
function liveSum(){
  if(openId){const L=live(openId),o=L.o;if(!o)return null;
    const t=openId==='X'?(S.carr?'Carrière':XML[XM()]):isC(openId)?'Competitie':'Toernooi';
    if(L.n===3)return{t,a:S.single.names.slice(0,3).join(' · '),b:'',sc:legsTxt(L).replace(/ /g,'')};
    return{t,a:String(sideName(L,0)||''),b:SOLO(openId)?'':String(sideName(L,1)||''),sc:SOLO(openId)?String(L.rem[0])+' over':L.r.sa+'–'+L.r.sb}}
  if(S.kind==='spel'&&S.spel&&S.spel.on){const p=SP();return{t:'Checkout-spel',a:spN(0),b:p.n===2?spN(1):'',sc:p.hits[0]+(p.n===2?'–'+p.hits[1]:'')+' pnt'}}
  if(S.kind==='killer'&&S.killer&&S.killer.on)return klLiveSum();
  if(S.kind==='countup'&&S.countup&&S.countup.on)return cuLiveSum();
  return null}
async function liveFetch(){try{const r=await fetch('/api/live',{cache:'no-store'});const d=await r.json();
  const L=Array.isArray(d.list)?d.list.filter(x=>x&&typeof x.sid==='string'&&/^([a-z0-9]{6})?$/.test(x.sid)):[];
  const ch=JSON.stringify(L)!==JSON.stringify(liveList);liveList=L;monFollow();if(ch)renderTV()}catch(e){}}
const liveLbl=x=>`<b>${esc(x.t||'Wedstrijd')}</b><span>${esc(x.a)}${x.b?' – '+esc(x.b):''}${x.sc?' · '+esc(x.sc):''}</span>`;
function lswHtml(){
  const cur=liveList.some(x=>x.sid===TSID);
  if(liveList.length<2&&(cur||!liveList.length))return'';
  return`<div class="lsw"><small>Nu live</small>${liveList.map(x=>`<button data-live="${x.sid}" class="${x.sid===TSID?'on':''}">${liveLbl(x)}</button>`).join('')}${!cur&&TSID?'':''}</div>`}
function tvSwitch(sid){if(sid===TSID){lswOpen=false;renderTV();return}
  TSID=sid;API=sid?'/api/s/'+sid:'/api';
  try{history.replaceState(null,'',(sid?'/s/'+sid:'')+(KIJK?'/kijk':'/monitor'))}catch(e){}
  streamGen++;try{streamCtl&&streamCtl.abort()}catch(e){}
  tvGot=false;tvEv=0;S=DEF();openId=null;darts=[];msg='';kijkTab='live';lswOpen=false;tvFx=null;
  renderTV();stream()}


/* ---------- monitor- en meekijkweergave ---------- */
const TVLOGO='<use href="#ball" transform="translate(300 180) scale(1.12)"/><use href="#dart" transform="translate(246 156) rotate(25) scale(1.3)"/>';
function tvTable(T){
  return`<table class="tbl tvtb"><thead><tr><th>#</th><th class="tn">Speler</th><th>G</th><th>W</th><th>V</th><th>Legs</th><th>+/−</th><th>Pnt</th></tr></thead><tbody>${T.map((r,i)=>{const d=r.lf-r.la;return`<tr><td><span class="rk${i===0&&r.pt>0?' one':''}">${i+1}</span></td><td class="tn">${esc(r.n)}</td><td>${r.g}</td><td>${r.w}</td><td>${r.l}</td><td>${r.lf}–${r.la}</td><td>${d>0?'+'+d:d}</td><td class="pt">${r.pt}</td></tr>`}).join('')}</tbody></table>`;
}
function tvMatch(){
  const L=live(openId),o=L.o,done=o.win!==null,ps=L.ps,bo=openId==='X'?S.single.bo:isC(openId)?5:openId==='F'?S.boF:S.bo;
  const dsum=darts.reduce((q,x)=>q+x.v,0),rem=L.rem.slice();if(!done)rem[L.cur]-=dsum;
  let nmR=openId;
  if(SOLO(openId))nmR='Solo';else if(openId==='X')nmR=S.carr?esc(S.carr.titel||'Carrière'):XML[XM()];else if(isC(openId)){const m=cMatches()[+openId.slice(1)];nmR='Competitie · ronde '+(m?m.rd:'')}
  else if(openId==='F')nmR='Finale';else if(B&&B.M[openId]){const m=B.M[openId];nmR=roundName(m.br,m.r,(m.br==='W'?B.W:B.L).length)}
  const ctx=`${nmR} · ${SOLO(openId)?bo+(bo>1?' legs':' leg'):boTekst(bo).replace('B','b')} · ${S.game} · ${S.dout?'dubbel uit':'enkel uit'}`;
  const side=i=>{const on=!done&&!L.bull&&L.cur===i,won=done&&o.win===ps[i],ck=on?ckFor(rem[i],3-darts.length,thrName(L,i)):'';
    return`<div class="tvp${on?' on':''}${won?' won':''}"><div class="tvn">${pn(ps[i])}</div>${KOP(openId)?`<div class="tvkop">${S.single.team[i].map((n,j)=>`<span class="${!done&&!L.bull&&thrW(L,i)===j?'nu':''}">${esc(n)}</span>`).join('')}</div>`:''}<div class="tvl">${legVak(L,i).replace(/Legs/,'LEGS').replace(/Sets/,'SETS')}</div><div class="tvr">${rem[i]}</div><div class="tvck">${won?(SOLO(openId)?'KLAAR':'WINNAAR'):ck?'UIT: '+ck:on?'AAN DE BEURT':'&nbsp;'}</div><div class="tvst"><span><small>PIJLEN</small>${L.st[i].darts+(on?darts.length:0)}</span><span><small>LAATSTE</small>${L.st[i].last}</span><span><small>GEM.</small>${gemNu(L,i)}</span></div></div>`};
  const nx=monLocal&&done?nextMatch():null;
  const turn=done?`<div class="tvd"><b>${SOLO(openId)?pn(0)+' is klaar · gemiddelde '+gemNu(L,0):pn(o.win)+' wint met '+(L.n===3?legsTxt(L):o.z?Math.max(...o.z.s)+' – '+Math.min(...o.z.s)+' in sets':Math.max(L.r.sa,L.r.sb)+' – '+Math.min(L.r.sa,L.r.sb))}</b>${monLocal?`<div class="tvact">${S.carr?carrKnop().replace('btn pri','btn pri tvcar'):openId==='X'?`<button class="pri" data-a="rematch">${SOLO(openId)?'Nog een keer':'Nog een wedstrijd'}</button>`:nx?`<button class="pri" data-a="monnext" data-id="${nx}">Volgende wedstrijd</button>`:''}<button data-a="undo">Laatste beurt terug</button><button data-a="monklaar">Klaar</button></div>`:''}</div>`
    :L.bull?`<div class="tvd tvbull"><small>Eerst bullen</small><b>Wie gooit het dichtst bij de bull?</b>${bullCamHtml(L,true)}${monLocal&&!(bullRes(L)||{}).done?`<div class="tvact">${ps.map((p,i)=>`<button class="pri" data-bull="${i}">${pn(p)}</button>`).join('')}<button data-bull="0" data-skip="1">Overslaan</button></div>`:''}</div>`
    :`<div class="tvd"><small>${esc(thrName(L,L.cur)||'')} gooit · ${legNr(L)}</small>${S.inmode==='pijl'?`<div class="tvsl">${[0,1,2].map(i=>monLocal?`<button data-a="monedit" data-i="${i}" class="${darts[i]?'f':''}">${darts[i]?esc(darts[i].lab):''}</button>`:`<span class="${darts[i]?'f':''}">${darts[i]?esc(darts[i].lab):''}</span>`).join('')}</div><b>${dsum?'Deze beurt '+dsum:''}</b>`:''}</div>`;
  const hist=L.lt.slice(-8).reverse().map(x=>`<li><span>${turnName(x)?esc(turnName(x)):pn(ps[x.side])}</span><b>${x.bust?'BUST':x.score}</b></li>`).join('');
  // dartbord: de pijlen van deze beurt. Is de beurt net klaar, dan blijft hij nog even helder staan
  // (zodat de laatste pijl netjes invliegt) en vervaagt daarna tot de volgende speler gooit.
  const nT=L.t.list.length,lastT=nT?L.t.list[nT-1]:null;
  let bd=darts,bk=openId+':T'+nT+':',fade=false;
  if(L.bull){bd=Object.values(L.t.bd||{}).map(q=>({lab:q.lab,v:0,x:q.x,y:q.y}));bk=openId+':B:'}
  else if(!darts.length&&lastT&&Array.isArray(lastT.d)){bd=lastT.d;bk=openId+':T'+(nT-1)+':';
    if(!boardDone[bk])boardDone[bk]=Date.now();const age=Date.now()-boardDone[bk];
    if(age<2600){clearTimeout(boardT);boardT=setTimeout(renderTV,2650-age)}else fade=true}
  const tap=monLocal&&!done&&!L.bull&&S.inmode==='pijl'&&(darts.length<3||edit!==null);
  const board=`<div class="tvbw">${boardSvg(bd,fade,bk,tap)}${monLocal&&!done&&!L.bull?(S.inmode==='pijl'?`<p class="tvtap">${edit!==null?'Tik op het bord voor de juiste waarde van pijl '+(edit+1):'Tik op het bord waar je pijl zit'}</p><div class="tvact"><button data-n="0"${tap?'':' disabled'}>Mis</button><button data-a="undo">⌫ Pijl terug</button></div>`:`<p class="tvtap">Invoer staat op Per beurt</p><div class="tvact"><button class="pri" data-mode="pijl">Tikken op het bord</button></div>`):''}</div>`;
  const warn=monLocal?camWarn(true):'';
  const main=warn+(L.n===3?`<div class="tvm2 n3 wb">${side(0)}${side(1)}${side(2)}${board}${turn}</div>`:`<div class="tvm2${SOLO(openId)?' solo':''}${board?' wb':''}">${side(0)}${board}${SOLO(openId)?'':side(1)}${turn}</div>${hist?`<ul class="tvh">${hist}</ul>`:''}`);
  if(!isC(openId)||!S.comp.started)return{ctx,html:main};
  const T=cStand();
  return{ctx,html:`<div class="tvsp"><div class="tvmn">${main}</div><aside class="tvsd"><h3>Live stand</h3><table class="tvmini"><thead><tr><th>#</th><th class="tn">SPELER</th><th>W</th><th>+/−</th><th>PNT</th></tr></thead><tbody>${T.map((r,i)=>{const d=r.lf-r.la;return`<tr class="${ps.includes(r.i)?'me':''}"><td>${i+1}</td><td class="tn">${esc(r.n)}</td><td>${r.w}</td><td>${d>0?'+'+d:d}</td><td class="pt">${r.pt}</td></tr>`}).join('')}</tbody></table><p class="tvsdn"><i></i>speelt nu</p></aside></div>`};
}
function tvOverview(){
  if(S.kind==='comp'&&S.comp.started){
    const M=cMatches(),T=cStand(),done=M.filter((m,k)=>getO('C'+k).win!==null).length;
    const nx=M.map((m,k)=>({m,k})).filter(x=>getO('C'+x.k).win===null).slice(0,3);
    const right=nx.length?`<h2>Volgende wedstrijden</h2><ul class="tvnx">${nx.map(x=>`<li><small>Ronde ${x.m.rd}</small><span>${esc(S.comp.players[x.m.h])}</span><em>–</em><span>${esc(S.comp.players[x.m.u])}</span></li>`).join('')}</ul>${KIJK?'<p class="kempty" style="margin-top:10px">Alle wedstrijden staan onder <b>Wedstrijden</b>.</p>':''}`
      :`<div class="tvch"><small>Kampioen</small><div>${esc(T[0].n)}</div></div>`;
    return{ctx:`Competitie · ${done} van ${M.length} wedstrijden gespeeld · winst = 2 punten`,html:`<div class="tvo"><div><h2>Stand</h2>${tvTable(T)}</div><div>${right}</div></div>`};
  }
  if(S.kind==='toernooi'&&S.started&&B&&R){
    const all=Object.keys(B.M).filter(id=>!R[id].bye),ready=all.filter(id=>R[id].ready),done=all.filter(id=>R[id].win!==null).length;
    if(R.F.win!==null)return{ctx:'Toernooi afgelopen',html:`<div class="tvch"><small>Kampioen</small><div>${nm(R.F.win)}</div></div>`};
    return{ctx:`Toernooi · ${done} van ${all.length} wedstrijden gespeeld`,html:`<h2 class="tvh2">Nu te spelen</h2>${ready.length?`<div class="tvg">${ready.map(id=>{const o=R[id],m=B.M[id];return`<div class="tvc2"><small>${id==='F'?'Finale':roundName(m.br,m.r,(m.br==='W'?B.W:B.L).length)}</small><div><span>${nm(o.a)}</span><b>${o.sa} – ${o.sb}</b><span>${nm(o.b)}</span></div></div>`}).join('')}</div>`:'<p class="tvempty">Even wachten op de volgende ronde.</p>'}`};
  }
  return{ctx:'',html:`<div class="tvch"><small>Wachten op de volgende wedstrijd</small><div class="tvwait">Er is op dit moment geen wedstrijd bezig</div></div>`};
}
function fxHtml(){
  const d=tvFx,w=esc(d.who);
  const big=d.k==='180'?'180':d.k==='ton'?esc(String(d.v)):d.k==='bust'?'BUST':d.k==='bull'?'BULL':d.k==='kil'?'KILLER':d.k==='kuit'?'ERUIT':d.k==='cuw'?'WINNAAR':'GAME SHOT';
  const sub=d.k==='co'?w:d.k==='bull'?w+' begint':d.k==='leg'?'Leg voor '+w:d.k==='match'?w+' wint de wedstrijd!':d.k==='kil'?w+' is killer':d.k==='kuit'?w+' ligt eruit':d.k==='cuw'?w+' wint Count-up':w;
  // Wordt het scherm intussen opnieuw getekend (pijl, camera), dan loopt het invliegen door in plaats van opnieuw te beginnen (flikkeren)
  if(!d.t0)d.t0=Date.now();
  return`<div class="tvfx k-${d.k}" style="animation-delay:${d.t0-Date.now()}ms"><div>${big}</div><small>${sub}</small></div>`;
}
function kRow(id,small,h,u,o,isNow){
  const done=o&&o.win!==null,hw=done&&o.win===o.a;
  const mid=o&&(done||o.sa||o.sb)?`<b>${o.sa} – ${o.sb}</b>`:'–';
  return`<li class="${done?'done':''}${isNow?' now':''}"><small>${esc(small)}${isNow?' · nu bezig':''}</small><span class="${done?(hw?'w':'l'):''}">${h}</span><em>${mid}</em><span class="${done?(hw?'l':'w'):''}">${u}</span></li>`;
}
function kStand(){
  if(S.kind==='comp'&&S.comp.started){const M=cMatches(),done=M.filter((m,k)=>getO('C'+k).win!==null).length;
    return`<h2 class="tvh2">Stand</h2><p class="kempty" style="margin:-4px 0 12px">${done} van ${M.length} wedstrijden gespeeld · winst = 2 punten</p>${tvTable(cStand())}<p class="kempty" style="margin-top:8px">G = gespeeld · W = gewonnen · V = verloren</p>`}
  return'<p class="kempty">Er loopt op dit moment geen competitie.</p>';
}
function kMatches(){
  if(S.kind==='comp'&&S.comp.started){
    const M=cMatches(),P=S.comp.players,rounds={};M.forEach((m,k)=>{(rounds[m.rd]=rounds[m.rd]||[]).push(k)});
    const next=Object.keys(rounds).find(r=>rounds[r].some(k=>getO('C'+k).win===null));
    return Object.keys(rounds).map(r=>`<h3 class="kh">Ronde ${r}${r===next?' · aan de beurt':''}</h3><ul class="tvnx">${rounds[r].map(k=>kRow('C'+k,'thuis – uit',esc(P[M[k].h]),esc(P[M[k].u]),getO('C'+k),openId==='C'+k)).join('')}</ul>`).join('');
  }
  if(S.kind==='toernooi'&&S.started&&B&&R){
    const lab=s=>typeof s==='number'?nm(s):'<i style="font-weight:400;opacity:.6">nog onbekend</i>';
    const sec=(rounds,br)=>rounds.map((ids,ri)=>{const vis=ids.filter(id=>!R[id].bye);if(!vis.length)return'';
      return`<h3 class="kh">${roundName(br,ri+1,rounds.length)}</h3><ul class="tvnx">${vis.map(id=>{const o=R[id];return kRow(id,'Best of '+S.bo,lab(o.a),lab(o.b),o,openId===id)}).join('')}</ul>`}).join('');
    const f=R.F;
    return sec(B.W,'W')+(B.L.length?sec(B.L,'L'):'')+`<h3 class="kh">Finale</h3><ul class="tvnx">${kRow('F','Best of '+S.boF,lab(f.a),lab(f.b),f,openId==='F')}</ul>`;
  }
  return'<p class="kempty">Er loopt op dit moment geen toernooi of competitie.</p>';
}
function renderTV(){
  const el=document.getElementById('tv');if(!el||(!tv&&!monLocal))return;
  document.body.classList.add('tvm');el.hidden=false;document.getElementById('ov').hidden=true;
  const con=netOk===false||tvSlow?'<span class="dot bad"></span>Geen verbinding':tvGot?'<span class="dot ok"></span>Verbonden':'<span class="dot"></span>Verbinden…';
  if(!tvOn){el.innerHTML=`<div class="tvs"><svg class="tvlogo" viewBox="0 0 460 320" aria-hidden="true">${TVLOGO}</svg><h1>De Dart <span>Struners</span></h1><p>Monitor-weergave. Wat op de telefoon wordt ingevuld, verschijnt hier live.</p>${SID?'':`<div class="monm"><small>Wat moet de monitor laten zien?</small><div class="mode"><button data-mon="comp" class="${monMode==='comp'?'on':''}">Competitie<em>met de stand ernaast</em></button><button data-mon="live" class="${monMode==='live'?'on':''}">Live wedstrijden<em>alles wat nu gespeeld wordt</em></button></div></div>`}<div class="row" style="justify-content:center"><button class="btn pri" data-a="tvgo">Start met geluid</button><button class="btn" data-a="tvgo0">Start zonder geluid</button></div><p class="tvc">${con}</p><p class="tvnav"><a href="/">← Startpagina</a>${SID?` · <a href="${BP}">Naar de sessie</a>`:` · <a href="/kijk">Live kijken</a> · <a href="/spelen">Spelen</a>`}</p></div>`;return}
  let c;
  try{
    if(KMAIN()&&mainD&&kijkTab!=='live'){
      if(kijkTab==='top')c={ctx:'',html:spTopKijk()};
      else if(kijkTab==='spelers')c={ctx:'',html:withMain(()=>`<div class="kscroll">${kSpelers()}</div>`)};
      else c={ctx:'',html:withMain(()=>`<div class="kscroll">${kStand()}${(S.kind==='comp'&&S.comp.started)||S.started?`<h2 class="tvh2" style="margin-top:22px">Wedstrijden</h2>${kMatches()}`:''}</div>`)};
    }
    else if(KMAIN()&&watch===null)c={ctx:'',html:`<div class="kscroll"><h2 class="tvh2">Nu live</h2>${liveList.length?`<div class="klive">${liveList.map(x=>`<button data-watch="${x.sid||'main'}">${liveLbl(x)}<em>Kijken ›</em></button>`).join('')}</div>`:`<p class="kempty">Er is nu geen wedstrijd bezig. Zodra er gegooid wordt, verschijnt hij hier vanzelf.</p>`}</div>`};
    else if(KMAIN()&&tvGot&&!((openId&&getO(openId))||(S.kind==='spel'&&S.spel&&(S.spel.on||S.spel.done))||(S.kind==='killer'&&S.killer&&(S.killer.on||S.killer.done))||(S.kind==='countup'&&S.countup&&(S.countup.on||S.countup.done))))c={ctx:'',html:`<div class="tvch"><small>Afgelopen</small><div class="tvwait">Deze wedstrijd is niet meer bezig.</div></div>`};
    else if(monLive()&&(!liveList.length||(tvGot&&!monHasGame())))c={ctx:'Live wedstrijden',html:`<div class="tvch"><small>Live wedstrijden</small><div class="tvwait">Nu geen wedstrijd bezig</div><p class="kempty" style="text-align:center;font-size:clamp(14px,1.6vw,30px)">Zodra er ergens gegooid wordt, verschijnt de wedstrijd hier vanzelf.</p></div>`};
    else if(!tvGot)c={ctx:'',html:`<div class="tvch"><small>Verbinden</small><div class="tvwait">Even geduld, de stand wordt opgehaald</div></div>`};
    else if(KIJK&&kijkTab==='stand')c={ctx:'',html:`<div class="kscroll">${kStand()}</div>`};
    else if(KIJK&&kijkTab==='top')c={ctx:'',html:spTopKijk()};
    else if(KIJK&&kijkTab==='wedstrijden')c={ctx:'',html:`<div class="kscroll"><h2 class="tvh2">Wedstrijden</h2>${kMatches()}</div>`};
    else if(S.kind==='spel'&&(SP().on||SP().done))c=tvSpel();
    else if(S.kind==='killer'&&(KL().on||KL().done))c=tvKiller();
    else if(S.kind==='countup'&&(CU().on||CU().done))c=tvCountup();
    else{const go=openId&&getO(openId);
      if(go&&typeof go.a==='number'&&typeof go.b==='number')c=tvMatch();
      else c=tvOverview()}
  }catch(e){c={ctx:'',html:'<div class="tvch"><small>Even geduld</small></div>'}}
  el.innerHTML=`<div class="tvw"><div class="tvt">${monLocal?'':`<a class="tvhome" href="/" aria-label="Naar de startpagina">←<span> Startpagina</span></a>`}<svg viewBox="-240 -170 360 300" aria-hidden="true"><use href="#ball"/><use href="#dart" transform="translate(-62 -48) rotate(32)"/></svg><b>De Dart <span>Struners</span></b><em>${esc(c.ctx)}</em>${monLive()&&liveList.length>1?`<button class="lswb" data-a="lswopen">Wissel wedstrijd (${liveList.length})</button>`:''}${!KIJK&&!SID&&!monLocal?`<button class="lswb${monLive()&&liveList.length>1?' sm':''}" data-a="monmode">${monMode==='live'?'Toon competitie':'Toon live wedstrijden'}</button>`:''}${monLocal?'<i class="tvmsp"></i>':`<i>${con}</i>`}</div>${KIJK&&!KMAIN()?lswHtml():''}${KMAIN()&&mainD?`${watch===null||kijkTab!=='live'?`<nav class="menu" aria-label="Menu">${menuHtml(kijkTab==='top'?'spelers':kijkTab,true)}</nav>${spTopIets()&&(kijkTab==='spelers'||kijkTab==='top')?`<div class="ktabs">${[['spelers','Statistieken'],['top','Checkout-ranglijst']].map(([k,l])=>`<button data-ktab="${k}" class="${kijkTab===k?'on':''}">${l}</button>`).join('')}</div>`:''}`:''}${kijkTab==='live'&&watch!==null?`<button class="kback" data-watch="none">← Alle live wedstrijden</button>`:''}`:''}${KIJK&&!KMAIN()&&tvGot?`<div class="ktabs">${[['live','Live'],['stand','Stand'],['wedstrijden','Wedstrijden'],['top','Checkout-top']].filter(([k])=>(k!=='stand'||(S.kind==='comp'&&S.comp.started))&&(k!=='wedstrijden'||(S.kind!=='spel'&&S.kind!=='killer'&&S.kind!=='countup'))&&(k!=='top'||spTopIets())).map(([k,l])=>`<button data-ktab="${k}" class="${kijkTab===k?'on':''}">${l}</button>`).join('')}</div>`:''}${c.html}</div>${!KIJK&&tvGot?tvChatHtml():''}${tvFx?fxHtml():''}${lswOpen?`<div class="lswp" data-a="lswclose"><div class="lswin"><h2>Welke wedstrijd?</h2>${liveList.map(x=>`<button data-live="${x.sid}" class="${x.sid===TSID?'on':''}">${liveLbl(x)}</button>`).join('')}<button class="btn" data-a="lswclose">Sluiten</button></div></div>`:''}${monLocal?`<div class="monbar">${camOn&&camLive()?`<button class="monsm" data-a="camreset" title="Autodarts resetten" aria-label="Autodarts resetten">↺<span> Reset</span></button>`:''}<button class="monbk" data-a="monback">✎ Aanpassen</button></div>`:''}<button class="tvx" data-a="${monLocal?'monback':'tvstop'}" aria-label="Monitor-weergave sluiten">×</button>`;
  chatPanel();
}


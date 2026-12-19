/* ---------- competitie ---------- */
let ctab='stand',cConf=false,pasteOpen=false;
function cMatches(){
  const n=S.comp.players.length;if(n<2)return[];
  const ids=[...Array(n).keys()];if(n%2)ids.push(-1);
  const m=ids.length,R=m-1,out=[];let arr=ids.slice();
  for(let r=0;r<R;r++){
    for(let i=0;i<m/2;i++){let a=arr[i],b=arr[m-1-i];if(a<0||b<0)continue;if((r+i)%2)[a,b]=[b,a];out.push({h:a,u:b,rd:r+1})}
    arr=[arr[0],arr[m-1],...arr.slice(1,m-1)]}
  const first=out.length;for(let k=0;k<first;k++){const x=out[k];out.push({h:x.u,u:x.h,rd:x.rd+R})}
  return out;
}
function cStand(){
  const P=S.comp.players,T=P.map((n,i)=>({i,n,g:0,w:0,l:0,lf:0,la:0,pt:0}));
  cMatches().forEach((m,k)=>{const o=getO('C'+k);if(o.win===null)return;const h=T[m.h],u=T[m.u];
    h.g++;u.g++;h.lf+=o.sa;h.la+=o.sb;u.lf+=o.sb;u.la+=o.sa;const W=o.win===m.h?h:u,Lo=o.win===m.h?u:h;W.w++;W.pt+=2;Lo.l++});
  return T.sort((a,b)=>b.pt-a.pt||(b.lf-b.la)-(a.lf-a.la)||b.lf-a.lf||a.n.localeCompare(b.n));
}
// ---------- competitie downloaden als PDF (via afdrukken → Opslaan als PDF) ----------
function compReport(){const A=compStats(),T=cStand(),M=cMatches(),P=S.comp.players,dt=new Date();
  const done=M.filter((m,k)=>getO('C'+k).win!==null).length,klaar=M.length>0&&done===M.length;
  const by=(f,v,asc)=>A.filter(f).sort((a,b)=>asc?v(a)-v(b):v(b)-v(a))[0];
  const hl=[['Hoogste gemiddelde',by(s=>s.darts>=9,stAvg),s=>f1(stAvg(s))],["Meeste 180's",by(s=>s.t180>0,s=>s.t180),s=>s.t180],['Hoogste uitgooi',by(s=>s.hco>0,s=>s.hco),s=>s.hco],['Beste leg',by(s=>s.best>0,s=>s.best,1),s=>s.best+' pijlen']].filter(x=>x[1]);
  const rounds={};M.forEach((m,k)=>{(rounds[m.rd]=rounds[m.rd]||[]).push([m,k])});
  const pct=s=>s.dAtt?Math.round(s.dHit/s.dAtt*100)+'%':'–';
  return`<header class="rph"><div><small>De Dart Struners</small><h1>Competitie</h1><p>Gedownload op ${dt.toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · ${S.game} · ${S.dout?'dubbel uit':'enkel uit'} · best of 5 legs · ${done} van ${M.length} wedstrijden gespeeld</p></div>${T.length?`<div class="rpk"><small>${klaar?'Kampioen':'Koploper'}</small><b>${esc(T[0].n)}</b></div>`:''}</header>
  <h2>Stand</h2><table class="rpt"><thead><tr><th>#</th><th class="l">Speler</th><th>G</th><th>W</th><th>V</th><th>Legs</th><th>Saldo</th><th>Punten</th></tr></thead><tbody>${T.map((r,i)=>`<tr><td>${i+1}</td><td class="l">${esc(r.n)}</td><td>${r.g}</td><td>${r.w}</td><td>${r.l}</td><td>${r.lf}–${r.la}</td><td>${r.lf-r.la>0?'+':''}${r.lf-r.la}</td><td><b>${r.pt}</b></td></tr>`).join('')}</tbody></table>
  ${hl.length?`<h2>Hoogtepunten</h2><div class="rphl">${hl.map(([l,s,f])=>`<div><small>${l}</small><b>${f(s)}</b><span>${esc(s.name)}</span></div>`).join('')}</div>`:''}
  <h2>Statistieken per speler</h2><p class="rpn">Alleen wedstrijden die met darts gescoord zijn tellen mee voor gemiddelde, 180's en uitgooien.</p>
  <div class="rpsw"><table class="rpt sm" style="min-width:640px"><thead><tr><th class="l">Speler</th><th>Gem.</th><th>Eerste 9</th><th>180</th><th>140+</th><th>100+</th><th>Hoogste beurt</th><th>Hoogste uit</th><th>Uit-%</th><th>Beste leg</th><th>Pijlen/leg</th><th>W–V</th></tr></thead><tbody>${A.slice().sort((a,b)=>stAvg(b)-stAvg(a)).map(s=>`<tr><td class="l">${esc(s.name)}</td><td>${s.n?f1(stAvg(s)):'–'}</td><td>${s.f9d?f1(s.f9s/s.f9d*3):'–'}</td><td>${s.t180}</td><td>${s.t140}</td><td>${s.t100}</td><td>${s.hi||'–'}</td><td>${s.hco||'–'}</td><td>${pct(s)}</td><td>${s.best||'–'}</td><td>${s.wLegs?f1(s.wDarts/s.wLegs):'–'}</td><td>${s.mW}–${s.mL}</td></tr>`).join('')}</tbody></table></div>
  <h2>Uitslagen</h2><div class="rpr">${Object.keys(rounds).map(rd=>`<div class="rprd"><h3>Ronde ${rd}</h3><table class="rpt sm">${rounds[rd].map(([m,k])=>{const o=getO('C'+k),d=o.win!==null;return`<tr><td class="l${d&&o.win===m.h?' w':''}">${esc(P[m.h])}</td><td class="rpsc">${d||o.sa||o.sb?o.sa+' – '+o.sb:'–'}</td><td class="r${d&&o.win===m.u?' w':''}">${esc(P[m.u])}</td></tr>`}).join('')}</table></div>`).join('')}</div>
  <footer class="rpf">De Dart Struners · dartstruners.alwaysdata.net</footer>`}
let rpTitle='';
function openReport(){let el=document.getElementById('rpt');
  if(!el){el=document.createElement('div');el.id='rpt';document.body.appendChild(el);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-rp]');if(!b)return;
      if(b.dataset.rp==='print'){rpTitle=document.title;document.title='Competitie De Dart Struners '+new Date().toISOString().slice(0,10);try{window.print()}catch(_){}setTimeout(()=>{document.title=rpTitle},1500)}
      else{el.hidden=true;document.body.classList.remove('rpopen')}})}
  el.innerHTML=`<div class="rpbar"><button class="btn pri" data-rp="print">Opslaan als PDF</button><button class="btn" data-rp="close">Sluiten</button><span>Kies in het printvenster bij printer: <b>Opslaan als PDF</b>. Op iPhone: deel-knop → Opslaan in Bestanden.</span></div><article class="rpdoc">${compReport()}</article>`;
  el.hidden=false;document.body.classList.add('rpopen');el.scrollTop=0}
function cCard(id,m){
  const o=getO(id),done=o.win!==null,P=S.comp.players;
  const side=(p,sc,k)=>`<div class="pr ${done?(o.win===p?'win':'lose'):''}"><span class="nm">${esc(P[p])}<span class="hu">${k==='sa'?'thuis':'uit'}</span></span><button data-cm="${id}" data-k="${k}" data-d="-1" aria-label="Leg eraf">−</button><b>${sc}</b><button data-cm="${id}" data-k="${k}" data-d="1" aria-label="Leg erbij">+</button></div>`;
  return`<div class="m"><div class="mh"><span>Ronde ${m.rd}</span><span>Best of 5</span></div>${side(o.a,o.sa,'sa')}${side(o.b,o.sb,'sb')}${done?'':`<button class="sc" data-score="${id}">Darts scoren · ${S.game}</button>`}</div>`;
}

/* ---------- menu en startpagina ---------- */
// Het vaste menu, op elke pagina hetzelfde. Heeft een scherm een eigen menu in #nav (Carrière, een lopend toernooi),
// dan staat dat er in plaats van dit menu (geregeld in stijl.css); de links bovenaan dat scherm brengen je dan terug.
const MENU=[['start','Start','/'],['spelen','Spelen','/spelen'],['carriere','Carrière','/carriere'],['live','Live','/kijk'],['spelers','Statistieken','/kijk?tab=statistieken'],['comp','Competitie','/kijk?tab=competitie']];
// Op Live kijken wisselen Live, Statistieken en Competitie zonder de pagina opnieuw te laden (data-ktab)
function menuHtml(nu,kijk){return MENU.map(([k,t,h])=>{const aan=k===nu,c=` class="${aan?'on':''}"${aan?' aria-current="page"':''}`;
  return kijk&&['live','spelers','comp'].includes(k)?`<button data-ktab="${k}"${c}>${t}</button>`:`<a href="${h}"${c}>${t}</a>`}).join('')}
function menuTeken(){const m=document.getElementById('menu'),i=document.getElementById('ikk'),p=prIk();if(!m||!i)return;
  const h=menuHtml(HOME?'start':CARR?'carriere':SPELEN||SPELP||SID?'spelen':'');if(m.innerHTML!==h)m.innerHTML=h;
  i.textContent=p?p.n.slice(0,1).toUpperCase():'Inloggen';i.className=p?'ikk':'ikk uit';i.setAttribute('aria-label',p?'Account van '+p.n:'Inloggen')}
// ---------- startpagina ----------
// Wat er op de server staat: de competitie, wat er nu live is en de laatste losse wedstrijden. Alleen om te tonen.
let homeS=null,homeLive=null,homeGegooid=false;
async function homeLaad(alles){const haal=u=>fetch(u,{cache:'no-store'}).then(r=>r.json()).catch(()=>null),oud=JSON.stringify([homeS,homeLive,WED.v]);
  const[l,s,w]=await Promise.all([haal('/api/live'),alles?haal('/api/state'):null,alles?haal('/api/wedstrijden'):null]);
  if(l&&Array.isArray(l.list))homeLive=l.list;else if(!homeLive)homeLive=[];
  if(s&&s.S&&Array.isArray(s.S.players)&&s.S.comp&&Array.isArray(s.S.comp.players))homeS=Object.assign(DEF(),{kind:s.S.kind,comp:s.S.comp,results:s.S.results||{},turns:{}});
  if(w&&Array.isArray(w.list))WED={v:+w.v||0,list:w.list};
  if(JSON.stringify([homeS,homeLive,WED.v])!==oud)DS.render()}
// De stand van de competitie berekenen zonder de gegevens van dit scherm te veranderen
function homeStand(){if(!homeS||homeS.kind!=='comp'||!homeS.comp.started)return null;const oud=S;S=homeS;try{const M=cMatches();return{T:cStand(),n:M.length,k:M.filter((m,i)=>getO('C'+i).win!==null).length}}catch(e){return null}finally{S=oud}}
// Losse wedstrijden, nieuwste eerst: van jou als je bent ingelogd en gespeeld hebt, anders van iedereen
const kantNaam=(x,t)=>x.players.filter((p,i)=>(typeof p.t==='number'?p.t:i)===t).map(p=>p.n).join(' & ');
function homeWed(p){const V=p?WED.list.map(x=>({x,i:x.players.findIndex(q=>q.pid?q.pid===p.id:nk(q.n)===nk(p.n))})).filter(q=>q.i>=0).map(q=>{const y=q.x.players[q.i];return{x:q.x,s:y.s||{},t:typeof y.t==='number'?y.t:q.i}}).reverse():[];return V}
const vormHtml=L=>L.length?`<span class="czv" role="img" aria-label="Laatste wedstrijden, nieuwste rechts: ${L.map(w=>w?'winst':'verlies').join(', ')}">${L.map(w=>w?'<i class="w">W</i>':'<i>V</i>').join('')}</span>`:'<small>Nog niets gespeeld</small>';
const hTegel=(kl,t,href,inh)=>`<section class="czt ${kl}"><h3 class="czh">${href?`<a class="tl" href="${href}">${t}<i aria-hidden="true">›</i></a>`:t}</h3>${inh}</section>`;
const LEGS=x=>{const L=Array.isArray(x.legs)?x.legs:x.players.slice(0,2).map(p=>p.s&&p.s.lW||0);return L};
function vHome(){const p=prIk(),V=homeWed(p),st=homeStand(),nr=st&&p?st.T.findIndex(r=>nk(fixName(r.n))===nk(p.n)):-1;
  const som=V.reduce((a,q)=>({sum:a.sum+(+q.s.sum||0),darts:a.darts+(+q.s.darts||0)}),{sum:0,darts:0}),gem=f1(stAvg(som));
  const wie=p?`<section class="czk"><span class="cza" aria-hidden="true">${esc(p.n.slice(0,1).toUpperCase())}</span><div class="czw"><h2>${esc(p.n)}</h2><small>Welkom terug</small></div>
   <div class="czc">${nr>=0?`<div><small>Competitie</small><b>${nr+1}e</b></div>`:''}<div><small>Gemiddelde</small><b>${gem}</b></div><div><small>Vorm</small>${vormHtml(V.slice(0,5).reverse().map(q=>q.x.win===q.t))}</div></div></section>`:'';
  const logo=`<svg class="logo" viewBox="0 0 400 300" aria-hidden="true"><ellipse class="schaduw" cx="272" cy="286" rx="96" ry="9" fill="#000" opacity=".4"/><g class="bal"><use href="#ball" transform="translate(272 168) scale(1.12)"/><ellipse class="gat" cx="216" cy="136" rx="10" ry="5.5" fill="#4a0326" opacity=".75" transform="rotate(25 216 136)"/><g class="dart"><use href="#dart" transform="translate(220 138) rotate(25) scale(1.22)"/></g></g></svg>`;
  const held=`<section class="czt czheld${homeGegooid?'':' gooi'}">${logo}<h2>Spelen</h2><p>Potje met vrienden, toernooi, checkout-spel, Killer of Count-up</p><a class="btn pri big" href="/spelen">Start een spel</a></section>`;
  homeGegooid=true;
  const car=`<section class="czt czs"><img class="czf" src="/fotos/michael-van-gerwen.jpg" alt="Michael van Gerwen" width="560" height="525"><div><h3 class="czg"><a class="tl" href="/carriere">Carrière<i aria-hidden="true">›</i></a></h3><p>Van Q-School naar het WK, tegen de profs</p></div></section>`;
  const live=hTegel('','Nu live','/kijk',!homeLive?'<p>Laden…</p>':homeLive.length?`<ul class="czu">${homeLive.slice(0,3).map(x=>`<li><span><b>${esc(x.a)}${x.b?' – '+esc(x.b):''}</b><small>${esc(x.t||'Wedstrijd')}</small></span><strong>${esc(x.sc||'')}</strong></li>`).join('')}</ul>${homeLive.length>3?`<small>En nog ${homeLive.length-3} andere</small>`:''}`:'<p>Er is nu geen wedstrijd bezig.</p>');
  const comp=st?hTegel('','Competitie','/kijk?tab=competitie',`<table class="czl"><tbody>${st.T.slice(0,5).map((r,i)=>[r,i]).concat(nr>4?[[st.T[nr],nr]]:[]).map(([r,i])=>`<tr class="${i===nr?'cij':''}"><td>${i+1}</td><td class="tn">${esc(r.n)}</td><td class="pt">${r.pt} pt</td></tr>`).join('')}</tbody></table><small>${st.k} van ${st.n} wedstrijden gespeeld</small>`):'';
  const rij=V.length?V.slice(0,3).map(q=>{const L=LEGS(q.x),won=q.x.win===q.t,a=L.map((_,t)=>t).filter(t=>t!==q.t);return`<li>${vormHtml([won])}<span><b>${a.map(t=>esc(kantNaam(q.x,t))).join(' en ')}</b><small>${XML[q.x.soort]||''} · ${dDate(q.x.at)}</small></span><strong>${L[q.t]} – ${a.map(t=>L[t]).join(' – ')}</strong></li>`})
   :WED.list.slice(-3).reverse().map(x=>{const L=LEGS(x);return`<li><span><b>${L.map((_,t)=>esc(kantNaam(x,t))).join(' – ')}</b><small>${XML[x.soort]||''} · ${dDate(x.at)}</small></span><strong>${L.join(' – ')}</strong></li>`});
  const laatst=hTegel(comp?'czbr':'czvol',V.length||!rij.length?'Laatste wedstrijden':'Laatste wedstrijden van iedereen','/kijk?tab=statistieken',rij.length?`<ul class="czu">${rij.join('')}</ul>`:'<p>Nog geen wedstrijden gespeeld.</p>');
  const mon=hTegel('','Monitor','/monitor','<p>Zet de wedstrijd groot op het scherm in de dartruimte.</p>');
  const acc=`<div id="account" class="czvol">${vProfiel(1)}</div>`;
  return`<div class="cz czhome">${wie}${held}${car}${p?'':acc}${live}<section class="czt hon">${window.OL?OL.spelenHtml():''}</section>${comp||mon}${laatst}${comp?mon:''}${p?acc:''}</div>${vInstall()}
  <p class="hfoot"><a href="/beheer">${ico('sl')}<span>Beheer (met code)</span></a></p>
  <p class="stat czbron">Foto: <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent('2026-03-26_Premier_League_Darts_–_Night_8_–_Berlin_2026_by_Sandro_Halank–136')}.jpg" target="_blank" rel="noopener">Michael van Gerwen</a> door Sandro Halank, Wikimedia Commons, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, bijgesneden en verkleind. De speler en de fotograaf hebben niets met deze app te maken.</p>`}
// ---------- Spelen: meteen een spel kiezen ----------
// Een spel spelen gebeurt altijd in een sessie. De keuze gaat mee naar de nieuwe sessie (alleen in dit tabblad onthouden).
const SPELK='dartstruners-soort',SPELLEN=[['single','501','Wedstrijd','Solo, 1 tegen 1, met z\'n drieën of 2 tegen 2'],['toernooi','8','Toernooi','Vanaf 3 spelers, met verliezersronde'],['spel','41','Checkout-spel','41–60 of 61–141'],['killer','K','Killer','2 tot 8 spelers'],['countup','8×3','Count-up','Hoogste totaal wint']];
let nieuwSoort='';
const spelTegels=()=>`<div class="czsp5">${SPELLEN.map(([k,g,n,d])=>`<button class="czt" data-a="newsess" data-soort="${k}"><span class="czgr0" aria-hidden="true">${g}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>`;
const soortBewaar=id=>{try{if(nieuwSoort)sessionStorage.setItem(SPELK,id+':'+nieuwSoort);else sessionStorage.removeItem(SPELK)}catch(e){}};
// In de nieuwe sessie: het gekozen spel klaarzetten, één keer en alleen als er nog niets gespeeld is
function soortZet(){let x='';try{x=sessionStorage.getItem(SPELK)||'';if(x)sessionStorage.removeItem(SPELK)}catch(e){}
  const[id,k]=x.split(':');if(!SID||id!==SID||!ADM()||S.carr||S.started||ver>1||!SPELLEN.some(s=>s[0]===k)||S.kind===k)return;S.kind=k;save()}

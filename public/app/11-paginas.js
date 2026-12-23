function vComp(){
  const C=S.comp,P=C.players;
  if(!C.started&&!ADM())return`<h2>Competitie</h2><p class="empty">Er is nog geen competitie gestart. Alleen de beheerder kan een competitie opzetten.</p>`;
  if(!C.started)return`<h2>Competitie</h2><p class="stat">Iedereen speelt twee keer tegen iedereen: één keer thuis, één keer uit. Elke wedstrijd is best of 5 legs. Winst levert 2 punten op.</p>
  <form id="fc" class="row" style="max-width:560px"><input type="text" id="cnm" list="spl-dl" maxlength="24" placeholder="Naam speler" autocomplete="off" aria-label="Naam speler"><button class="btn pri">Toevoegen</button></form>
  ${P.length?`<ul class="list">${P.map((p,i)=>`<li><span class="sd">${i+1}</span><span class="n">${esc(p)}</span><button class="x" data-cdel="${i}" aria-label="Verwijder ${esc(p)}">×</button></li>`).join('')}</ul>`:'<p class="empty">Nog geen spelers. Voeg er minstens 3 toe.</p>'}
  ${P.length>=2?`<p class="stat">${P.length*(P.length-1)} wedstrijden in totaal</p>`:''}
  <div class="set">${gameSel()}<label>Speelschema<select id="lot"><option value="1"${S.lot?' selected':''}>Willekeurig loten</option><option value="0"${S.lot?'':' selected'}>Volgorde van de lijst</option></select></label></div>
  <button class="btn pri big" data-a="cstart"${P.length<3?' disabled':''}>Start competitie</button>`;
  const M=cMatches(),done=M.filter((m,k)=>getO('C'+k).win!==null).length;
  const tg=`<div class="mode kind" style="max-width:360px"><button data-ctab="stand" class="${ctab==='stand'?'on':''}">Stand</button><button data-ctab="wedstrijden" class="${ctab==='wedstrijden'?'on':''}">Wedstrijden</button></div>`;
  let h='';
  if(ctab==='stand'){const T=cStand();
    if(M.length&&done===M.length)h+=`<div class="champ"><svg viewBox="-240 -170 360 300" aria-hidden="true"><use href="#ball"/><use href="#dart" transform="translate(-62 -48) rotate(32)"/></svg><div><small>Kampioen</small><div class="cn">${esc(T[0].n)}</div></div></div>`;
    h+=`<h2>Stand</h2><p class="stat">${done} van ${M.length} wedstrijden gespeeld · winst = 2 punten</p>
    <table class="tbl"><thead><tr><th>#</th><th class="tn">Speler</th><th title="Gespeeld">G</th><th title="Gewonnen">W</th><th title="Verloren">V</th><th>Legs</th><th>+/−</th><th>Pnt</th></tr></thead><tbody>${T.map((r,i)=>{const d=r.lf-r.la;return`<tr><td><span class="rk${i===0&&r.pt>0?' one':''}">${i+1}</span></td><td class="tn">${esc(r.n)}</td><td>${r.g}</td><td>${r.w}</td><td>${r.l}</td><td>${r.lf}–${r.la}</td><td>${d>0?'+'+d:d}</td><td class="pt">${r.pt}</td></tr>`}).join('')}</tbody></table>
    <p class="stat" style="margin-top:8px">G = gespeeld · W = gewonnen · V = verloren</p>`;
  }else{
    const rounds={};M.forEach((m,k)=>{(rounds[m.rd]=rounds[m.rd]||[]).push(k)});
    const next=Object.keys(rounds).find(r=>rounds[r].some(k=>getO('C'+k).win===null));
    h+=`<h2>Wedstrijden</h2><p class="stat">${done} van ${M.length} gespeeld · eerst de heenronde, daarna de terugwedstrijden</p>`+
      Object.keys(rounds).map(r=>`<h3 class="rd">Ronde ${r}${r===next?' · nu aan de beurt':''}</h3><div class="grid${r===next?' nu':''}" style="margin-bottom:8px">${rounds[r].map(k=>cCard('C'+k,M[k])).join('')}</div>`).join('');
  }
  h+=`<div class="set" style="margin-top:20px">${gameSel()}</div>`+(!ADM()?'':cConf?`<div class="conf"><p style="margin:0 0 6px"><b>Let op: de huidige competitie verdwijnt.</b></p><p style="margin:0 0 10px">De stand, alle uitslagen en de competitie-statistieken worden gewist en zijn daarna niet meer terug te halen. De spelers blijven staan. Download de gegevens eerst als je ze wilt bewaren.</p><div class="row"><button class="btn pri" data-a="crpt">Eerst downloaden (PDF)</button><button class="btn danger" data-a="creset">Verwijderen en opnieuw beginnen</button><button class="btn" data-a="cno">Annuleren</button></div></div>`:`<div class="row"><button class="btn" data-a="crpt">Competitie downloaden (PDF)</button><button class="btn" data-a="cask">Nieuwe competitie</button></div>`);
  return tg+h;
}
let publicUrl=null;
function linksHtml(){
  const o=(SID?location.origin:publicUrl||location.origin)+BP;
  return`<div class="monb">${SID?`<h3>Jullie sessie</h3>
   <div>Bewaar deze gegevens. Met de link en de code kan iemand anders deze sessie ook beheren. Een sessie die 3 dagen niet gebruikt wordt, verdwijnt. Maak je op dit apparaat een nieuwe sessie, dan wordt deze verwijderd.</div>
   <div class="lk"><code>${esc(o)}</code><button class="btn" data-copy="${esc(o)}">Kopieer</button></div>
   <div class="lk"><code>Sessiecode: ${esc(pin)}</code><button class="btn" data-copy="${esc(pin)}">Kopieer</button></div>
   <div class="row" style="align-items:center"><button class="btn" data-a="invite">Uitnodigen</button><span class="stat" style="margin:0">${esc(invMsg)||'Deelt een link waarmee je vriend meteen in deze sessie zit, zonder code te typen.'}</span></div>
   <div class="row" style="align-items:center"><button class="btn" data-a="zicht">${S.zichtbaar===false?'Niet zichtbaar in Live kijken':'Zichtbaar in Live kijken'}</button><span class="stat" style="margin:0">${S.zichtbaar===false?'Alleen wie jullie kijklink heeft, kan meekijken.':'Iedereen ziet jullie wedstrijd bij Live kijken. Tik om te verbergen.'}</span></div>`:''}<h3${SID?' style="margin-top:12px"':''}>Delen en monitor</h3>
   ${SID?'':`<div>Startpagina voor iedereen, met Live kijken, Spelen en Monitor:</div>
   <div class="lk"><code>${esc(o)}/</code><button class="btn" data-copy="${esc(o)}/">Kopieer</button></div>`}
   <div>Monitor in de dartruimte: open deze link op de computer aan de monitor.</div>
   <div class="lk"><code>${esc(o)}/monitor</code><button class="btn" data-copy="${esc(o)}/monitor">Kopieer</button></div>
   <div>Meekijken voor medespelers, zonder code of account. Ze kunnen niets veranderen.</div>
   <div class="lk"><code>${esc(o)}/kijk</code><button class="btn" data-copy="${esc(o)}/kijk">Kopieer</button></div>
   ${ADM()?'':'<div>Je bent ingelogd als <b>teller</b>: je kunt wedstrijden tellen, maar niets aan spelers, toernooien of competities veranderen.</div>'}
   ${ADM()&&!SID?`<h3 style="margin-top:12px">Chat voor kijkers</h3>
   <div>Kijkers kunnen op de meekijkpagina met elkaar chatten. Berichten zie je ook op de monitor. Elke ochtend om 6 uur begint de chat weer leeg.</div>
   <div id="chatadm">${chatAdmHtml()}</div>`:''}
   ${ADM()&&!SID?`<h3 style="margin-top:12px">Website bijwerken</h3>
   <div>Haalt de nieuwste versie van GitHub op en herstart de website. Duurt ongeveer 10 seconden.${versie?` Nu: versie ${esc(versie)}.`:''}</div>
   <div class="row"><button class="btn pri" data-a="bijwerken"${updBusy?' disabled':''}>${updBusy?'Bezig…':'Website bijwerken'}</button></div>
   ${updMsg?`<div class="${updErr?'err':'stat'}" style="margin:0">${esc(updMsg)}</div>`:''}`:''}
   <h3 style="margin-top:12px">Gegevens</h3>
   <div>Maak af en toe een reservekopie.${SID?'':' Met importeren zet je ook de gegevens over vanuit de claude.ai-versie.'}</div>
   <div class="row"><button class="btn" data-a="export">Exporteren</button>${ADM()&&!SID?`<label class="btn" style="cursor:pointer">Importeren uit bestand<input type="file" accept="application/json,.json,.txt" data-import hidden></label><button class="btn" data-a="pasteopen">Importeren door plakken</button>`:''}<button class="btn" data-a="logout">Uitloggen</button></div>
   ${pasteOpen&&ADM()?`<textarea id="pastebox" rows="5" placeholder="Plak hier de tekst die je in de claude.ai-versie hebt gekopieerd" style="font:13px ui-monospace,monospace;padding:10px;border:2px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink)"></textarea><div class="row"><button class="btn pri" data-a="pastego">Importeren</button><button class="btn" data-a="pasteopen">Annuleren</button></div>`:''}
  </div>`;
}
const tegel=h=>h?`<section class="czt">${h}</section>`:'';
// Sessie: het spel links, lobby, uitnodigen en de sessiegegevens rechts (op de telefoon: lobby, uitnodigen, spel, gegevens)
const sesVlak=(spel,lob,inv)=>`<div class="cz ses"><div class="czbr czst"><section class="czt">${spel}</section></div><div class="czkol">${lob?`<div class="so1">${tegel(lob)}</div>`:''}${inv?`<div class="so2">${tegel(inv)}</div>`:''}<div class="so4">${tegel(linksHtml())}</div></div></div>`;
function vSpelers(){
  // Beheer van de hoofdsite = alleen de competitie (+ checkout-leaderboard); al het andere via Spelen
  if(!SID){if(S.kind!=='comp'){S.kind='comp';save()}
    return`<p class="stat topnav"><a href="/">← Startpagina</a><a href="/kijk">Live kijken</a></p><div class="cz"><div class="czbr czst"><section class="czt">`+vComp()+`</section>${tegel(spTopBlok(3)+spTopBlok(6))}<section class="czt">`+vSplBeheer()+`</section><p class="stat">Zelf een potje 1 tegen 1, solo, toernooi of het checkout-spel? Dat gaat via <a href="/spelen">Spelen</a>.</p></div><div class="czkol"><section class="czt">`+linksHtml()+'</section></div></div>'}
  if(S.carr)return vCarrSessie();
  if(SID&&S.kind==='comp')S.kind='single';
  const join=remOpen&&!openId&&getO(remOpen)?`<div class="conf" style="max-width:760px;margin:0 0 14px"><p style="margin:0 0 10px">Er loopt een wedstrijd op een ander apparaat: <b>${(()=>{try{const L=live(remOpen);return esc(String(sideName2(remOpen,L,0)))+' – '+esc(String(sideName2(remOpen,L,1)))}catch(e){return'wedstrijd'}})()}</b></p><div class="row"><button class="btn pri" data-a="join">Meedoen</button></div></div>`:'';
  const nav=`<p class="stat topnav"><a href="/">← Startpagina</a><a href="/spelen">Spelen</a><a href="/kijk">Live kijken</a></p>`;
  // Lobby (Online): wie is er, en wie niet de host is wacht tot de host een spel start en doet dan vanzelf mee
  const lob=window.OL?OL.lobbyHtml():'';
  if(window.OL&&OL.nietHost()&&!(S.kind==='spel'&&SP().on)&&!(S.kind==='killer'&&KL().on)&&!(S.kind==='countup'&&CU().on)){
    if(join&&OL.autoMee(remOpen))setTimeout(()=>{const b=document.querySelector('[data-a="join"]');if(b)b.click()},0);
    return nav+join+sesVlak(OL.wachtHtml(),lob,'')}
  const inv=`<div class="row invbar"><button class="btn pri" data-a="invite">Uitnodigen</button><span class="stat" style="margin:0">${esc(invMsg)||'Samen spelen of meetellen? Stuur je vriend een link.'}</span></div>`;
  const kt=`<div class="mode kind">${[['toernooi','Toernooi'],...(SID?[]:[['comp','Competitie']]),['single','Wedstrijd'],['spel','Checkout-spel'],...(SID?[['killer','Killer'],['countup','Count-up']]:[])].map(([k,l])=>`<button data-kind="${k}" class="${S.kind===k?'on':''}">${l}</button>`).join('')}</div>`;
  const V=S.kind==='spel'?vSpel:S.kind==='killer'?vKiller:S.kind==='countup'?vCountup:S.kind==='single'?vSingle:vToernooi;
  return nav+join+sesVlak(kt+V(),lob,inv);
}
function vToernooi(){
  if(S.started&&B){
    const all=Object.keys(B.M).filter(id=>!R[id].bye),ready=all.filter(id=>R[id].ready),done=all.filter(id=>R[id].win!==null&&!R[id].bye).length;
    return champBox()+`<h2>Nu te spelen</h2><p class="stat">${done} van ${all.length} wedstrijden gespeeld</p>`+
      (ready.length?`<div class="grid">${ready.map(card).join('')}</div>`:'<p class="empty">Geen wedstrijden klaar om te spelen.</p>')+
      `<div class="set">${gameSel()}</div><h2>Spelers</h2><ul class="list">${S.seeds.map((p,i)=>`<li><span class="sd">${i+1}</span><span class="n">${esc(p)}</span></li>`).join('')}</ul>`+
      (!ADM()?'':confirmReset?`<div class="conf"><p style="margin:0 0 10px">Alle uitslagen worden gewist. De spelerslijst blijft staan.</p><div class="row"><button class="btn pri" data-a="reset">Ja, opnieuw beginnen</button><button class="btn" data-a="nores">Annuleren</button></div></div>`
      :`<button class="btn" data-a="askreset">Nieuw toernooi</button>`);
  }
  if(!ADM())return`<h2>Toernooi</h2><p class="empty">Er is nog geen toernooi gestart. Alleen de beheerder kan een toernooi opzetten.</p>`;
  return`<h2>Spelers toevoegen</h2>
  <form id="f" class="row" style="max-width:560px"><input type="text" id="nm" maxlength="24" list="spl-dl" placeholder="Naam speler" autocomplete="off" aria-label="Naam speler"><button class="btn pri">Toevoegen</button></form>${prChips('nm')}
  ${S.players.length?`<ul class="list">${S.players.map((p,i)=>`<li><span class="sd">${i+1}</span><span class="n">${esc(p)}</span><button class="x" data-del="${i}" aria-label="Verwijder ${esc(p)}">×</button></li>`).join('')}</ul>`:'<p class="empty">Nog geen spelers. Voeg er minstens 3 toe.</p>'}
  <div class="set"><label>Wedstrijden<select id="bo">${[1,3,5,7].map(v=>`<option value="${v}"${v==S.bo?' selected':''}>Best of ${v}</option>`).join('')}</select></label>
  <label>Finale<select id="boF">${[1,3,5,7].map(v=>`<option value="${v}"${v==S.boF?' selected':''}>Best of ${v}</option>`).join('')}</select></label>
  ${gameSel()}</div>
  <div class="set" style="margin-top:-8px"><label>Loting<select id="lot"><option value="1"${S.lot?' selected':''}>Willekeurig bij start</option><option value="0"${S.lot?'':' selected'}>Volgorde van de lijst</option></select></label></div><div class="row"><button class="btn pri big" data-a="start"${S.players.length<3?' disabled':''}>Start toernooi</button></div>`;
}
let invMsg='';
async function invite(){const url=location.origin+'/s/'+SID+'#code='+encodeURIComponent(pin);
  try{if(navigator.share){await navigator.share({title:'De Dart Struners',text:'Doe mee met mijn darts-sessie:',url});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);invMsg='Link gekopieerd. Plak hem in WhatsApp of een berichtje.'}catch(e){invMsg='Stuur deze link: '+url}
  render()}
let newErr='',versie='',updBusy=false,updMsg='',updErr=false;
async function bijwerken(){updBusy=true;updMsg='Nieuwste versie ophalen…';updErr=false;render();
  try{const r=await fetch('/api/bijwerken',{method:'POST',headers:{'X-Pin':pin}});const d=await r.json().catch(()=>({}));
    if(!r.ok){updBusy=false;updErr=true;updMsg=(d.error||'Bijwerken mislukt')+(d.uit?': '+d.uit.slice(-200):'');render();return}
    if(!d.nieuw){updBusy=false;updMsg='Je website is al helemaal bijgewerkt.';render();return}
    updMsg='Nieuwe versie geladen. De website herstart…';render();
    await new Promise(r=>setTimeout(r,2500));
    for(let i=0;i<40;i++){try{const h=await fetch('/healthz',{cache:'no-store'});if(h.ok){location.reload();return}}catch(_){}await new Promise(r=>setTimeout(r,1500))}
    updBusy=false;updErr=true;updMsg='De website komt niet vanzelf terug. Herstart hem in alwaysdata bij Web → Sites.';render()}
  catch(e){updBusy=false;updErr=true;updMsg='Geen verbinding met de website';render()}}
function vLogin(){
  if(SID)return`<div class="login czt"><h2>Sessie ${esc(SID)}</h2>
   <p>Vul de sessiecode in om deze sessie te beheren en scores in te voeren.</p>
   <form id="flogin" class="row"><input type="password" id="pin" inputmode="numeric" autocomplete="off" placeholder="Sessiecode" aria-label="Sessiecode"><button class="btn pri">Openen</button></form>
   <div class="err">${esc(loginErr)}</div>
   <p>Alleen kijken? Dat kan zonder code.</p>
   <div class="row"><a class="btn" href="${BP}/kijk">Meekijken</a><a class="btn" href="${BP}/monitor">Monitor-weergave</a></div>
   </div>`;
  return`<div class="login czt"><h2>Inloggen</h2>
   <p>Vul de beheerderscode in om scores in te voeren en wedstrijden te beheren.</p>
   <form id="flogin" class="row"><input type="password" id="pin" autocomplete="current-password" placeholder="Beheerderscode" aria-label="Beheerderscode"><button class="btn pri">Inloggen</button></form>
   <div class="err">${esc(loginErr)}</div></div>`;
}

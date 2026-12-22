/* ---------- weergave ---------- */
let B=null,R=null;
function refresh(){if(S.started&&S.seeds.length>=2){B=build(S.seeds.length);R=solve(B)}else{B=R=null}}
const nm=i=>esc(S.seeds[i]);
const srcLabel=s=>s.t==='w'?'Winnaar '+(B.M[s.m].lab||s.m):'Verliezer '+(B.M[s.m].lab||s.m);
function card(id){
  const m=B.M[id],o=R[id],bo=id==='F'?S.boF:S.bo,done=o.win!==null;
  const side=(p,s,sc,k)=>{
    if(typeof p!=='number')return`<div class="pr wait"><span class="nm">${esc(srcLabel(s))}</span></div>`;
    const cls=done?(o.win===p?'win':'lose'):'';
    const ctl=typeof o.a==='number'&&typeof o.b==='number';
    return`<div class="pr ${cls}"><span class="nm">${nm(p)}</span>${ctl?`<button data-m="${id}" data-k="${k}" data-d="-1" aria-label="Leg eraf">−</button>`:''}<b>${sc}</b>${ctl?`<button data-m="${id}" data-k="${k}" data-d="1" aria-label="Leg erbij">+</button>`:''}</div>`};
  return`<div class="m${o.ready?' ready':''}${id==='F'?' final':''}"><div class="mh"><span>${id==='F'?'Finale':id}</span><span>Best of ${bo}</span></div>${side(o.a,m.A,o.sa,'sa')}${side(o.b,m.B,o.sb,'sb')}${o.ready?`<button class="sc" data-score="${id}">Darts scoren · ${S.game}</button>`:''}</div>`;
}
function roundName(br,r,tot){
  if(br==='W'){const d=tot-r;return d===0?'Winnaarsfinale':d===1?'Halve finale':d===2?'Kwartfinale':'Ronde '+r}
  return r===tot?'Verliezersfinale':'Verliezers ronde '+r;
}
function bracket(rounds,br){
  const cols=rounds.map((ids,ri)=>{const vis=ids.filter(id=>!R[id].bye);
    if(!vis.length)return'';
    return`<div class="col"><h3>${roundName(br,ri+1,rounds.length)}</h3><div class="ms">${vis.map(card).join('')}</div></div>`}).join('');
  return cols?`<div class="scroll"><div class="br">${cols}</div></div>`:'<p class="empty">Geen wedstrijden in deze bracket.</p>';
}
function champBox(){
  const f=R.F;if(f.win===null)return'';
  const lf=B.L.length?R[B.L[B.L.length-1][0]]:null;
  const third=lf&&typeof lf.los==='number'?`<li>${nm(lf.los)}</li>`:'';
  return`<div class="champ"><svg viewBox="-240 -170 360 300" aria-hidden="true"><use href="#ball"/><use href="#dart" transform="translate(-62 -48) rotate(32)"/></svg><div><small>Kampioen</small><div class="cn">${nm(f.win)}</div><ol><li>${nm(f.win)}</li><li>${nm(f.los)}</li>${third}</ol></div></div>`;
}
function vSingle(){
  const r=S.results.X,t=S.turns.X,busy=(r&&(r.sa||r.sb||(Array.isArray(r.s)&&r.s.some(Boolean))))||(t&&t.list.length),o=getO('X'),m=XM(),so=m==='solo';
  const N={solo:1,'1v1':2,'3':3,'2v2':4}[m],inp=Array.isArray(S.single.inp)?S.single.inp:[];
  const val=i=>esc(inp[i]!==undefined?inp[i]:(m==='2v2'?(S.single.team&&S.single.team[i>>1]?S.single.team[i>>1][i&1]:''):S.single.names[i]||''));
  const ph=m==='solo'?['Je naam']:m==='2v2'?['Koppel 1 · speler 1','Koppel 1 · speler 2','Koppel 2 · speler 1','Koppel 2 · speler 2']:['Speler 1','Speler 2','Speler 3'];
  const ids=Array.from({length:N},(_,i)=>'p'+(i+1));
  const field=i=>`<input type="text" id="p${i+1}" maxlength="24" list="spl-dl" autocomplete="off" placeholder="${ph[i]}" value="${val(i)}" aria-label="${ph[i]}">`;
  const fields=m==='2v2'?`<div class="kopf"><b>Koppel 1</b>${field(0)}${field(1)}</div><div class="kopf"><b>Koppel 2</b>${field(2)}${field(3)}</div>`:ids.map((_,i)=>field(i)).join('');
  const desc={solo:'Alleen oefenen: speel een aantal legs en zie je gemiddelde.','1v1':'Eén tegen één, zonder bracket.','3':'Ieder voor zich, om de beurt. Wie als eerste uit is wint de leg.','2v2':'Twee koppels, één score per koppel. Volgorde: koppel 1 speler 1, koppel 2 speler 1, koppel 1 speler 2, koppel 2 speler 2.'}[m];
  const res=so?esc(S.single.names[0]||'Jij')+' '+o.sa+' van '+o.need+' legs':m==='3'?S.single.names.slice(0,3).map((n,i)=>esc(n)+' '+o.s[i]).join(' · '):esc(S.single.names[0])+' '+o.sa+' – '+o.sb+' '+esc(S.single.names[1]);
  return`<h2>Wedstrijd</h2><p class="stat">Met hoeveel spelen jullie?</p>
  <div class="mode m4" style="max-width:560px;margin-bottom:6px">${[['solo','Solo'],['1v1','1 tegen 1'],['3',"Met z'n drieën"],['2v2','2 tegen 2']].map(([k,l])=>`<button data-smode="${k}" class="${m===k?'on':''}">${l}</button>`).join('')}</div>
  <p class="stat" style="margin:0 0 10px">${desc}</p>
  <form id="fs" style="max-width:560px;display:grid;gap:8px">${fields}${prChips(ids.join(','))}
  <div class="set"><label>${so?'Aantal legs':'Wedstrijd'}<select id="sbo">${(so?[1,3,5,10]:[1,3,5,7,9,11]).map(v=>`<option value="${v}"${v==S.single.bo?' selected':''}>${so?v+(v>1?' legs':' leg'):'Best of '+v}</option>`).join('')}</select></label>${gameSel()}</div>
  <div class="err" id="fserr"></div><div class="row"><button class="btn pri big">${so?'Start solo':'Start wedstrijd'}</button>${busy?`<button type="button" class="btn" data-a="resume">${o.win!==null?'Uitslag bekijken':'Verder spelen'} · ${res}</button>`:''}</div></form>`;
}
const gameSel=()=>`<label>Spel<select id="game">${[101,201,301,501,701].map(v=>`<option value="${v}"${v==S.game?' selected':''}>${v}</option>`).join('')}</select></label>
  <label>Uitgooien<select id="dout"><option value="1"${S.dout?' selected':''}>Dubbel uit</option><option value="0"${S.dout?'':' selected'}>Enkel uit</option></select></label>`;

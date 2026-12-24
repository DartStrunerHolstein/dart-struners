// ---------- statistieken (berekend uit de bewaarde beurten) ----------
const BOGEY=new Set([169,168,166,165,163,162,159]);
const dblFin=(r,dout)=>dout?(r===50||(r>=2&&r<=40&&r%2===0)):(r>=1&&r<=20)||r===25||r===50;
const stBlank=()=>({dd:{},n:0,darts:0,sum:0,f9s:0,f9d:0,t180:0,t140:0,t100:0,t60:0,hi:0,hco:0,dAtt:0,dHit:0,lW:0,lL:0,best:0,wDarts:0,wLegs:0,mW:0,mL:0,form:[],h2h:{},dbl:{},bust:0});
// Verwerkt de beurten van één wedstrijd voor één kant (0/1) en telt op in st
// w: bij 2 tegen 2 alleen de beurten van die speler van het koppel (de score van het koppel loopt wel door)
function stTurns(st,t,side,game,dout,w){if(!t||!Array.isArray(t.list))return;
  const legs={};for(const x of t.list){if(x&&typeof x.leg==='number')(legs[x.leg]=legs[x.leg]||[]).push(x)}
  for(const lg of Object.keys(legs)){let rem=game,k=0,ld=0;
    for(const x of legs[lg]){if(x.side!==side)continue;
      const before=rem,ds=Array.isArray(x.d)&&x.d.length?x.d:null,dd=x.out&&ds?ds.length:3,sc=x.bust?0:(+x.score||0);
      if(typeof w==='number'&&x.w!==w){ld+=dd;if(!x.bust)rem-=sc;continue}
      st.n++;st.darts+=dd;st.sum+=sc;ld+=dd;if(k<3){st.f9s+=sc;st.f9d+=dd}k++;
      if(x.bust)st.bust++;
      if(sc===180)st.t180++;else if(sc>=140)st.t140++;else if(sc>=100)st.t100++;else if(sc>=60)st.t60++;
      if(sc>st.hi)st.hi=sc;
      if(ds){let r=before;for(let i=0;i<ds.length;i++){const tg=dout&&dblFin(r,dout)?(r===50?'Bull':'D'+r/2):null,e=tg?(st.dd[tg]=st.dd[tg]||[0,0]):null;if(dblFin(r,dout))st.dAtt++;if(e)e[0]++;const v=+ds[i].v||0;if(r-v===0&&(!dout||ds[i].dbl)){st.dHit++;if(e)e[1]++;break}r-=v;if(r<=(dout?1:0))break}}
      else if(dblFin(before,dout)){st.dAtt+=x.out?1:3;if(x.out)st.dHit++}
      if(x.out){if(before>st.hco)st.hco=before;st.wLegs++;st.wDarts+=ld;if(!st.best||ld<st.best)st.best=ld;
        if(ds){const l=String(ds[ds.length-1].lab||'');if(l)st.dbl[l]=(st.dbl[l]||0)+1}}
      if(!x.bust)rem-=sc}}}
let cT={v:-1,turns:{}},cTbusy=false;
// De kijkpagina krijgt live alleen de lopende wedstrijd; de rest halen we apart op
function cTurn(id){const t=S.turns&&S.turns[id];return t&&Array.isArray(t.list)&&t.list.length?t:cT.turns[id]}
function cTFetch(v){if(cTbusy||cT.v===v)return;cTbusy=true;fetch('/api/comp/beurten',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d&&d.turns)cT.turns=d.turns}).catch(()=>{}).finally(()=>{cT.v=v;cTbusy=false;if(tv)renderTV()})}
const stAvg=st=>st.darts?(st.sum/st.darts*3):0;
const f1=v=>v?v.toFixed(1).replace('.',','):'–';
// Competitie: per speler alles bij elkaar
function compStats(){const P=S.comp.players,out=P.map(n=>Object.assign(stBlank(),{name:n}));
  cMatches().forEach((m,k)=>{const id='C'+k,o=getO(id),t=cTurn(id);if(!o)return;
    if(t&&t.a===o.a&&t.b===o.b){stTurns(out[o.a],t,0,S.game,S.dout);stTurns(out[o.b],t,1,S.game,S.dout)}
    if(o.sa||o.sb){out[o.a].lW+=o.sa;out[o.a].lL+=o.sb;out[o.b].lW+=o.sb;out[o.b].lL+=o.sa}
    if(o.win!==null){const w=out[o.win],l=out[o.win===o.a?o.b:o.a];w.mW++;l.mL++;w.form.push('W');l.form.push('V');
      const hw=w.h2h[l.name]=w.h2h[l.name]||{w:0,l:0},hl=l.h2h[w.name]=l.h2h[w.name]||{w:0,l:0};hw.w++;hl.l++}});
  return out}
// Eén wedstrijd (voor de samenvatting na afloop)
function matchStats(id){const L=live(id),out=L.ps.map(()=>stBlank());L.ps.forEach((_,i)=>stTurns(out[i],L.t,i,S.game,S.dout));return out}
// Gemiddelde per 3 pijlen van één speler tot nu toe (hele wedstrijd), voor het speelscherm en de monitor
const gemNu=(L,i)=>{const q=stBlank();stTurns(q,L.t,i,S.game,S.dout);return f1(stAvg(q))};
function matchSum(id){if(SOLO(id))return'';const M=matchStats(id),L=live(id),ps=L.ps;if(!M.some(m=>m.n))return'';
  const rows=[['Gemiddelde',s=>f1(stAvg(s))],['180',s=>s.t180],['140+',s=>s.t140],['100+',s=>s.t100],['Hoogste beurt',s=>s.hi||'–'],['Hoogste uitgooi',s=>s.hco||'–'],['Uitgooi-%',s=>s.dAtt?Math.round(s.dHit/s.dAtt*100)+'%':'–'],['Beste leg',s=>s.best?s.best+' pijlen':'–']];
  if(L.n===3)return`<table class="msum m3"><thead><tr><th></th>${ps.map(p=>`<th>${pn(p)}</th>`).join('')}</tr></thead><tbody>${rows.map(([l,f])=>`<tr><th>${l}</th>${M.map(m=>`<td>${f(m)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return`<table class="msum"><thead><tr><th>${pn(ps[0])}</th><th></th><th>${pn(ps[1])}</th></tr></thead><tbody>${rows.map(([l,f])=>`<tr><td>${f(M[0])}</td><th>${l}</th><td>${f(M[1])}</td></tr>`).join('')}</tbody></table>`}
let kSp=null; // gekozen speler in de tab Spelers

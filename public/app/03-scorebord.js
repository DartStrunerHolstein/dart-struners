/* ---------- dartscorebord ---------- */
let openId=null,buf='',msg='',darts=[],mod=1,edit=null;
const DBL=[20,16,18,12,10,8,19,17,14,15,13,11,9,7,6,5,4,3,2,1];
const ALL=(()=>{const a=[];for(let i=20;i>=1;i--)a.push(['T'+i,3*i]);a.push(['Bull',50],['25',25]);for(let i=20;i>=1;i--)a.push([''+i,i]);return a})();
// Opzetpijlen: geen T1–T6 of dubbels als dezelfde score ook met een enkele (makkelijkere) pijl kan
const SETUP=(()=>{const a=[];for(let i=20;i>=7;i--)a.push(['T'+i,3*i]);a.push(['Bull',50],['25',25]);for(let i=20;i>=1;i--)a.push(['S'+i,i]);return a})();
const SETP=SETUP.filter(([l,v])=>!(l[0]==='T'&&v<45)); // eerst de gebruikelijke: T20–T15, bull, 25 en enkele
const LAST=o=>S.dout?[...(o||DBL).map(d=>['D'+d,2*d]),['Bull',50]]:SETUP;
// ---------- dubbels die een speler het beste liggen ----------
let DDS={list:{}},ddAt=0;
function ddFetch(force){if(!force&&Date.now()-ddAt<300000)return;ddAt=Date.now();fetch('/api/dubbels',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d&&d.list&&typeof d.list==='object'){DDS=d;if(tv)renderTV();else renderOv()}}).catch(()=>{})}
function ddFor(name){if(!name)return null;const pr=splFind(name),e=DDS.list[pr?'p:'+pr.id:'n:'+nk(name)];return e&&e.dd?e.dd:null}
const ddTot=dd=>{let a=0,h=0;for(const v of Object.values(dd||{})){a+=v[0];h+=v[1]}return{a,h}};
// Volgorde van dubbels voor deze speler: eerst zijn sterke dubbels (min. 6 pijlen, beter dan zijn gemiddelde), dan de standaard
function ddKnown(name){const dd=ddFor(name);if(!dd)return[];const {a,h}=ddTot(dd);if(a<20)return[];const base=h/a;
  return DBL.filter(n=>dd['D'+n]&&dd['D'+n][0]>=6).map(n=>({n,r:(dd['D'+n][1]+1)/(dd['D'+n][0]+3)})).filter(x=>x.r>=base).sort((x,y)=>y.r-x.r).map(x=>x.n)}
function ddOrder(name){const known=ddKnown(name);return known.length?[...known,...DBL.filter(n=>!known.includes(n))]:null}
// Uitgooi-tip, op maat als er genoeg bekend is (★ = anders dan het standaardvoorstel)
function ckFor(rem,n,name){const c=checkout(rem,n);if(!c||!S.dout)return c;const o=ddOrder(name);if(!o)return c;const p=checkout(rem,n,o);return p&&p!==c?p+' ★':c}
function checkout(rem,n=3,ord){
  if(rem>(n===3?170:n===2?110:50)||rem<1)return'';
  const L=LAST(ord);
  for(const[n,v]of L)if(v===rem)return n;
  if(n>1)for(const P of [SETP,SETUP])for(const[d,dv]of L)for(const[x,xv]of P)if(xv+dv===rem)return x+' '+d;
  if(n<3)return'';
  for(const P of [SETP,SETUP])for(const[x,xv]of P)for(const[d,dv]of L)for(const[y,yv]of P)if(xv+yv+dv===rem)return x+' '+y+' '+d;
  return'';
}
function isC(id){return typeof id==='string'&&id[0]==='C'}
function getO(id){
  if(isC(id)){const m=cMatches()[+id.slice(1)];if(!m)return null;const r=S.results[id],ok=r&&r.a===m.h&&r.b===m.u,sa=ok?r.sa:0,sb=ok?r.sb:0;
    return{a:m.h,b:m.u,sa,sb,need:3,win:sa>=3?m.h:sb>=3?m.u:null,los:sa>=3?m.u:sb>=3?m.h:null}}
  if(id==='X'&&S.single.solo){const r=S.results.X||{sa:0,sb:0},need=S.single.bo;
    return{a:0,b:1,sa:r.sa,sb:0,need,win:r.sa>=need?0:null}}
  if(id==='X'&&XM()==='3'){const r=S.results.X||{},s=Array.isArray(r.s)&&r.s.length===3?r.s:[0,0,0],need=Math.ceil(S.single.bo/2),w=s.findIndex(v=>v>=need);
    return{a:0,b:1,sa:s[0],sb:s[1],s,n:3,need,win:w>=0?w:null}}
  if(id==='X'&&SETS(id)){const need=Math.ceil(S.single.bo/2),z=setStand(((S.turns||{}).X||{}).list),[sa,sb]=z.s;
    return{a:0,b:1,sa,sb,need,z,win:sa>=need?0:sb>=need?1:null}}
  if(id==='X'){const r=S.results.X||{sa:0,sb:0},need=Math.ceil(S.single.bo/2),h=Math.max(r.sa,r.sb),
    klaar=h>=need&&(!S.single.tm||Math.abs(r.sa-r.sb)>=2||h>=need+3); // tm: winnen met twee legs verschil, na 3 legs extra beslist één leg
    return{a:0,b:1,sa:r.sa,sb:r.sb,need,win:!klaar?null:r.sa>r.sb?0:1}}
  return R&&R[id];
}
// Sets (alleen in de carrière): S.single.sets = best of zoveel legs per set, S.single.bo telt dan sets. De stand volgt uit wie welke
// leg uitgooide, dus beurten terugdraaien klopt vanzelf. s = sets, l = legs in deze set, uit = legs vóór deze set
const SETS=id=>id==='X'&&!!S.single.sets;
// bs (WK): in de laatste set van de wedstrijd moet je twee legs voor staan, tot 5-5; dan beslist één leg
function setStand(list){const n=Math.ceil(S.single.sets/2),m=Math.ceil(S.single.bo/2)-1,z={s:[0,0],l:[0,0],uit:0};
  const klaar=k=>{const h=z.l[k],v=h-z.l[1-k];return h>=n&&(!S.single.bs||z.s[0]!==m||z.s[1]!==m||v>=2||h>=n+3)};
  for(const x of list||[])if(x.out&&++z.l[x.side]&&klaar(x.side)){z.s[x.side]++;z.uit+=z.l[0]+z.l[1];z.l=[0,0]}return z}
const boTekst=bo=>openId==='X'&&S.single.sets?`Best of ${bo} sets (best of ${S.single.sets} legs)`:`Best of ${bo} legs`+(openId==='X'&&S.single.tm?', twee verschil':'');
const legNr=L=>L.o.z?`set ${L.o.z.s[0]+L.o.z.s[1]+1}, leg ${L.o.z.l[0]+L.o.z.l[1]+1}`:'leg '+(L.leg+1);
const legVak=(L,i)=>L.o.z?`Sets <b>${L.o.z.s[i]}</b>${L.o.win===null?` Legs <b>${L.o.z.l[i]}</b>`:''}`:`Legs <b>${legsOf(L.r,i)}</b>`;
const SOLO=id=>id==='X'&&!!S.single.solo;
// Soort wedstrijd: solo, 1 tegen 1, met z'n drieën (ieder voor zich) of 2 tegen 2 (koppels, één score)
const XM=()=>S.single.solo?'solo':(S.single.mode==='3'||S.single.mode==='2v2'?S.single.mode:'1v1');
const XML={solo:'Solo','1v1':'1 tegen 1','3':"Met z'n drieën",'2v2':'2 tegen 2'};
const NS=id=>id==='X'?({solo:1,'3':3}[XM()]||2):2;
const legsOf=(r,i)=>r&&Array.isArray(r.s)?(+r.s[i]||0):(i?r.sb:r.sa)||0;
const legsTxt=L=>L.o.z?L.o.z.s.join(' – '):L.ps.map((_,i)=>legsOf(L.r,i)).join(' – ');
const KOP=id=>id==='X'&&XM()==='2v2'&&Array.isArray(S.single.team);
const thrW=(L,side)=>(L.lt.filter(x=>x.side===side).length+L.leg)%2; // wie van het koppel gooit
const thrName=(L,side)=>KOP(openId)?(S.single.team[side]||[])[thrW(L,side)]||sideName(L,side):sideName(L,side);
const turnName=x=>KOP(openId)&&typeof x.w==='number'?(S.single.team[x.side]||[])[x.w]||null:null;
const pn=p=>openId==='X'?esc(S.single.names[p]):isC(openId)?esc(S.comp.players[p]):nm(p);
function live(id){
  const o=getO(id),n=NS(id);let r=S.results[id];if(!r||r.a!==o.a||r.b!==o.b)r={a:o.a,b:o.b,sa:0,sb:0};
  if(n===3&&!(Array.isArray(r.s)&&r.s.length===3))r=Object.assign({},r,{s:[0,0,0]});
  let t=S.turns[id];if(!t||t.a!==o.a||t.b!==o.b)t=S.turns[id]={a:o.a,b:o.b,list:[]};
  const SI=n===3?[0,1,2]:[0,1],leg=n===3?r.s[0]+r.s[1]+r.s[2]:r.sa+r.sb,lt=t.list.filter(x=>x.leg===leg);
  const rem=SI.map(s=>S.game-lt.filter(x=>x.side===s&&!x.bust).reduce((q,x)=>q+x.score,0));
  const solo=SOLO(id),first=Number.isInteger(t.first)&&t.first>0&&t.first<n?t.first:0,bull=!solo&&t.first===undefined&&!t.list.length&&leg===0&&o.win===null;
  const cur=solo?0:(first+(o.z?o.z.s[0]+o.z.s[1]+o.z.l[0]+o.z.l[1]:leg)+lt.length)%n,ps=n===3?[0,1,2]:[o.a,o.b];
  const st=SI.map(s=>{const m=t.list.filter(x=>x.side===s),sc=m.filter(x=>!x.bust).reduce((q,x)=>q+x.score,0);
    return{avg:m.length?(sc/m.length).toFixed(1):'–',last:m.length?(m[m.length-1].bust?'bust':m[m.length-1].score):'–',darts:lt.filter(x=>x.side===s).reduce((q,x)=>q+(x.out&&Array.isArray(x.d)&&x.d.length?x.d.length:3),0)}});
  return{o,r,t,leg,lt,rem,cur,st,bull,ps,n};
}

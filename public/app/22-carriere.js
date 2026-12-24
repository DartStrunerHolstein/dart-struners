/* ---------- carrière: wedstrijd tegen de computer ---------- */
// Een carrièrewedstrijd is een gewone 1 tegen 1 (S.single) in een eigen sessie, met S.carr erbij:
//   {soort:'wedstrijd'|'meting', mid, pid, dev, gem, titel, tegen, bo}. Alleen de server zet S.carr klaar (carriere.js),
// daarom telt een gewone (oefen)wedstrijd nooit mee. Kant 0 = jij (camera of zelf invoeren), kant 1 = de computer.
// De schermen van de carrière zelf staan in public/js/carriere.js.
const CARRW=()=>openId==='X'&&S.carr&&S.carr.soort==='wedstrijd'; // carrièrewedstrijd open?
let carrWerp=false,carrT=0,carrSleutel='',carrGezien=false,carrStuur={sig:'',st:'',fout:''};
// Spreiding (1 = buitenrand dubbel) die hoort bij een gemiddelde over hele legs 501 dubbel uit; nagemeten in tests/carriere.js
const CARRSP=[[10.4,.35],[13.6,.3],[16.3,.26],[19.4,.22],[23.9,.19],[27.7,.165],[31.7,.145],[36.7,.125],[43,.108],[50.3,.093],[58,.08],[66.7,.069],[74.5,.06],[82.6,.052],[90.1,.045],[98,.039],[106.4,.033],[116,.027]];
function carrSpreiding(gem){const T=CARRSP;if(gem<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(gem<=T[i][0]){const[a,x]=T[i-1],[b,y]=T[i];return x+(y-x)*(gem-a)/(b-a)}return T[T.length-1][1]}
// Waar mikt hij op? rest = wat er nu nog staat, n = pijlen over in deze beurt
function carrDoel(rest,n){
  const lab=l=>l==='Bull'?[25,2]:l==='25'?[25,1]:l[0]==='T'?[+l.slice(1),3]:l[0]==='D'?[+l.slice(1),2]:[+l.replace('S',''),1];
  if(rest<=40&&rest%2===0)return[rest/2,2];
  if(rest<=40){for(const d of [32,16,8,4,2])if(rest-d>0&&rest-d<=20)return[rest-d,1]}
  if(rest<=60)return rest-40>0&&rest-40<=20?[rest-40,1]:[20,1];
  const c=checkout(rest,n);if(c)return lab(c.split(' ')[0]);
  if(rest-60>=2)return[20,3];
  return rest-57>=2?[19,3]:[20,1]}
function carrGooi(rest,n,gem,rnd=Math.random){
  const[g,m]=carrDoel(rest,n),sp=carrSpreiding(gem),r=g===25?0:m===3?(RB.tin+RB.tout)/2:m===2?(RB.din+RB.dout)/2:.79,a=g===25?0:BORD.indexOf(g)*Math.PI/10;
  const q=Math.sqrt(-2*Math.log(1-rnd()))*sp,t=2*Math.PI*rnd();
  let x=Math.sin(a)*r+q*Math.cos(t),y=Math.cos(a)*r+q*Math.sin(t);const h=Math.hypot(x,y);if(h>1.3){x*=1.3/h;y*=1.3/h}
  const u=boardHit(x*100,-y*100);return{n:u.n,m:u.m,x,y}}
const carrMijn=()=>!!S.carr&&S.carr.dev===DEV;
// Mag er nu met de hand of camera een pijl bij? Niet als de computer aan de beurt is of een ander toestel de wedstrijd speelt
function carrBlok(){if(!CARRW()||carrWerp)return false;const L=live(openId);if(L.o.win!==null)return false;
  if(!carrMijn())msg='Deze wedstrijd loopt op een ander apparaat';
  else if(!L.bull&&L.cur===1)msg=`${S.single.names[1]} gooit…`;else return false;
  edit=null;buf='';mod=1;renderOv();return true}
// Terug: beurten van de computer gaan mee terug, zodat je bij je eigen laatste beurt uitkomt. true = er valt niets terug te draaien
function carrUndo(){if(!CARRW())return false;if(!carrMijn()){carrBlok();return true}
  let L=live(openId);if(L.o.win===null&&L.cur===0&&darts.length)return false;
  if(!L.t.list.some(x=>x.side===0))return true;
  darts=[];while(L.t.list.length&&L.t.list[L.t.list.length-1].side===1){const x=L.t.list.pop();if(x.out){L.r.sb=Math.max(0,L.r.sb-1);S.results[openId]=L.r}}
  return false}
// Tempo van de computer (Patrick): ongeveer 3 seconden na jouw beurt en ruim 1 seconde per pijl, elke keer net anders
const carrWacht=eerste=>eerste?2500+Math.random()*700:850+Math.random()*400;
function carrTik(){
  if(!CARRW()||!admin||tv||!carrMijn()||sheet)return;const L=live(openId),now=Date.now();if(L.o.win!==null)return;
  // Staat er een groot beeld (180, bust, game shot)? Dan wacht de computer tot het weg is
  if(monLocal&&tvFx){carrT=Math.max(carrT,now+700);return}
  const beurt=L.bull?!!(L.t.bd&&L.t.bd[0]&&!L.t.bd[1]):L.cur===1;
  const k=beurt?(L.bull?'bull':L.leg+':'+L.lt.length+':'+darts.length):'';
  if(k!==carrSleutel){carrSleutel=k;carrT=now+carrWacht(L.bull||!darts.length)}
  if(!beurt||now<carrT)return;
  // Begin van een leg: eerst laat hij de omroeper uitpraten (hooguit 8 seconden), anders viel het eind van die zin weg
  if(!L.bull&&!L.lt.length&&!darts.length&&S.sound&&acur&&now-carrT<8000)return;
  if(L.bull){const sp=carrSpreiding(S.carr.gem),p=carrBull(sp);pijlGooi(p.x,p.y);L.t.bd=Object.assign({},L.t.bd,{1:p});S.turns.X=L.t;sender=true;save();render();return}
  const rest=L.rem[1]-darts.reduce((q,x)=>q+x.v,0),w=carrGooi(rest,3-darts.length,S.carr.gem);
  pijlGooi(w.x,w.y); // je hoort hem het bord in gaan
  carrWerp=true;try{edit=null;buf='';mod=w.n===0?1:w.m;camXY={x:w.x,y:w.y};dart(w.n)}finally{carrWerp=false;camXY=null}}
function carrBull(sp){const q=Math.sqrt(-2*Math.log(1-Math.random()))*sp,t=2*Math.PI*Math.random(),x=q*Math.cos(t),y=q*Math.sin(t),u=boardHit(x*100,-y*100);
  return{r:Math.hypot(x,y),lab:bdLab(u.n,u.m),x,y}}
setInterval(carrTik,200);
// Uitslag naar de carrière sturen zodra de wedstrijd klaar is (de server telt elke wedstrijd maar één keer)
function carrKlaar(){if(!S.carr||!SID||!admin||tv||openId!=='X'||!carrMijn())return;const L=live('X');if(L.o.win===null){if(carrStuur.sig)carrStuur={sig:'',st:'',fout:''};return}
  const M=matchStats('X'),zij=i=>{const o={};for(const k of ['darts','sum','f9s','f9d','t180','t140','t100','hi','hco','dAtt','dHit','best','wDarts','wLegs'])o[k]=M[i][k];return o};
  const body=JSON.stringify(S.carr.soort==='meting'?{mid:S.carr.mid,game:S.game,dout:S.dout,legs:[L.r.sa,0],s:[zij(0)]}:{mid:S.carr.mid,game:S.game,dout:S.dout,bo:S.single.bo,...(S.single.sets?{sets:S.single.sets}:{}),...(S.single.tm?{tm:1}:{}),...(S.single.bs?{bs:1}:{}),legs:[L.o.sa,L.o.sb],s:[zij(0),zij(1)]});
  if(carrStuur.sig===body)return;carrStuur={sig:body,st:'bezig',fout:''};carrPost(body)}
async function carrPost(body){let ok=false,fout='',weer=true;
  try{const r=await fetch(API+'/carriere',{method:'POST',headers:{'Content-Type':'application/json','X-Pin':pin},body}),d=await r.json().catch(()=>({}));ok=r.ok;weer=r.status>=500||r.status===429;if(!ok)fout=d.error||'Verwerken lukte niet'}
  catch(e){fout='Geen verbinding, ik probeer het opnieuw'}
  if(carrStuur.sig!==body)return;
  carrStuur.st=ok?'ok':'fout';carrStuur.fout=fout;if(!ok&&weer)setTimeout(()=>{if(carrStuur.sig===body)carrPost(body)},4000);
  if(monLocal)renderTV();else renderOv()}
function carrKnop(){const s=carrStuur,m=S.carr.soort==='meting';
  return`<div class="carst" role="status">${s.st==='ok'?(m?'✓ Je niveau is gemeten':'✓ Verwerkt in je carrière'):s.st==='fout'?'<span class="warn">'+esc(s.fout)+'</span>':'Uitslag verwerken…'}</div><a class="btn pri" href="/carriere${m&&S.carr.her?'#training':''}">${m?'Verder met je darter':'Naar je carrière'}</a>`}
// De sessiepagina als de wedstrijd dicht is
function vCarrSessie(){const o=getO('X'),k=S.carr,kl=o.win!==null;
  return`<h2>${k.soort==='meting'?'Niveau meten':'Carrièrewedstrijd'}</h2><p class="stat">${esc(k.titel||'')}</p>
  ${k.soort==='meting'?`<p>${o.sa} van 4 legs gespeeld.</p>`:`<p class="cawie"><b>${esc(S.single.names[0])}</b> ${o.sa} – ${o.sb} <b>${esc(S.single.names[1])}</b>${o.z?' in sets':''}</p>`}
  <div class="row"><button class="btn pri big" data-a="resume">${kl?'Uitslag bekijken':'Verder spelen'}</button></div><p><a href="/carriere">← Naar je carrière</a></p>`}
// Bij het openen meteen de wedstrijd tonen; en de carrièresessie niet tussen de vriendensessies zetten
function carrStart(){if(carrGezien||!S.carr||!admin||tv)return;carrGezien=true;dropSess(SID);openId='X';darts=[];mod=1;buf='';msg='';sender=true}

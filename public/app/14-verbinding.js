/* ---------- verbinding met de server ---------- */
function setNet(ok){netOk=ok;const n=document.getElementById('net');if(n)n.hidden=ok!==false||tv;if(tv)renderTV()}
function ev(o){if(tv)return;o.id=Date.now()*100+(evN++%100);myEvs.add(o.id);
  if(monLocal&&typeof FXK!=='undefined'&&FXK.includes(o.k)){const fx={k:o.k,who:String(o.who||'').slice(0,40),v:+o.v||0};clearTimeout(tvFxT);tvFxT=setTimeout(()=>{tvFx=fx;renderTV();tvFxT=setTimeout(()=>{tvFx=null;if(monLocal)renderTV()},2600)},700)}evs.push(o);if(evs.length>8)evs=evs.slice(-8);push()}
let pushPending=false;const myEvs=new Set();let remSeen=null,remOpen=null,remDarts=[];
function push(){if(tv||!admin||!sender)return;pushPending=true;clearTimeout(pushT);pushT=setTimeout(flush,120)}
async function flush(){
  if(tv||!admin)return;
  if(wBusy){wNext=true;return}
  let sum=null;try{sum=liveSum()}catch(e){}
  const j=JSON.stringify({S,live:{openId:openId||null,darts,msg,evs,sum},by:myId});
  if(j===wLast){pushPending=false;return}
  wBusy=true;let ok=false;
  try{const r=await fetch(API+'/state',{method:'POST',headers:{'Content-Type':'application/json','X-Pin':pin},body:j});
    if(r.ok){wLast=j;const d=await r.json();ver=d.v;ok=true}
    else if(r.status===401){logout('De beheerderscode klopt niet meer. Log opnieuw in.')}
  }catch(e){}
  wBusy=false;setNet(ok);
  if(wNext){wNext=false;flush()}
  else if(ok)pushPending=false;
  else if(!ok&&admin)setTimeout(flush,3000);
}
async function loadState(){
  try{const r=await fetch(API+'/state',{cache:'no-store'});const d=await r.json();setNet(true);
    if(d&&d.S&&Array.isArray(d.S.players)){S=Object.assign(DEF(),d.S);ver=d.v||0;sender=false;clearTimeout(pushT);
      if(d.live&&d.by!==myId){remOpen=typeof d.live.openId==='string'&&d.live.openId?d.live.openId:null;remDarts=Array.isArray(d.live.darts)?d.live.darts:[]}try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
    return true}catch(e){setNet(false);return false}
}
async function login(p){
  loginErr='';
  try{const r=await fetch(API+'/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:p})});
    if(r.ok){if(SID)addSess(SID);const d0=await r.json().catch(()=>({}));role=d0.role==='teller'?'teller':'admin';pin=p;try{localStorage.setItem(PINKEY,p)}catch(e){}admin=true;await loadState();soortZet();ready=true;render();window.scrollTo(0,0);return true}
    const d=await r.json().catch(()=>({}));loginErr=d.error||'Inloggen mislukt';
  }catch(e){loginErr='Geen verbinding met de server'}
  admin=false;ready=true;render();return false;
}
function logout(m){admin=false;pin='';openId=null;try{localStorage.removeItem(PINKEY)}catch(e){}loginErr=m||'';render()}
const FXK=['180','ton','bust','leg','match','bull','co','kil','kuit','cuw'];
function applyRemote(c){
  if(!c||!c.S||typeof c.S!=='object'||!Array.isArray(c.S.players))return;
  S=Object.assign(DEF(),c.S);
  if(!S.comp||!Array.isArray(S.comp.players))S.comp={players:[],started:false};
  if(!S.results||typeof S.results!=='object')S.results={};
  if(!S.turns||typeof S.turns!=='object')S.turns={};
  const L=c.live||{};
  openId=typeof L.openId==='string'?L.openId:null;
  darts=Array.isArray(L.darts)?L.darts.filter(x=>x&&typeof x.lab==='string').map(dClean):[];
  msg=typeof L.msg==='string'?L.msg:'';
  const E=Array.isArray(L.evs)?L.evs.filter(x=>x&&typeof x.id==='number'):[];
  if(!tvGot){tvGot=true;tvEv=E.reduce((m,x)=>Math.max(m,x.id),tvEv)}
  else E.filter(x=>x.id>tvEv).sort((a,b)=>a.id-b.id).forEach(x=>{tvEv=Math.max(tvEv,x.id);
    if(x.k==='say'&&typeof x.t==='string')say(x.t.slice(0,200),x.cut,Array.isArray(x.s)?x.s.slice(0,8).filter(q=>Array.isArray(q)).map(q=>q.slice(0,8).map(k=>String(k).slice(0,44))):null);
    else if(x.k==='pijl'){if(tvSound)pijlSpeel(String(x.g),.36)}
    else if(FXK.includes(x.k)){const fx={k:x.k,who:String(x.who||'').slice(0,40),v:+x.v||0};clearTimeout(tvFxT);
      // even wachten, zodat de laatste pijl eerst in het bord landt
      tvFxT=setTimeout(()=>{tvFx=fx;renderTV();tvFxT=setTimeout(()=>{tvFx=null;renderTV()},2600)},700)}});
  try{refresh()}catch(e){}
}
// Live bijwerken met 'long polling': de server antwoordt zodra er iets verandert
let streamGen=0,streamCtl=null;
async function stream(){
  let v=-1;const gen=++streamGen;
  for(;;){
    if(gen!==streamGen)return;
    try{
      streamCtl=new AbortController();
      const r=await fetch(API+'/wait?v='+v+'&cv='+chat.v+'&tv='+top.v+'&c='+myId,{cache:'no-store',signal:streamCtl.signal});
      if(gen!==streamGen)return;
      if(!r.ok)throw new Error(r.status);
      const d=await r.json();
      clearTimeout(tvTO);tvSlow=false;setNet(true);
      const changed=d.v!==v;v=d.v;const cch=chatTake(d.chat),tch=topTake(d.top);
      if(KMAIN()){mainD=d;if(d&&d.S&&Array.isArray(d.S.players))mainS=Object.assign(DEF(),d.S);
        if(!watch){if(changed||!tvGot){applyRemote(d)}}renderTV();if(changed)liveFetch();continue}
      if(tv){if(changed||!tvGot){applyRemote(d);if(monLive()&&!monHasGame())liveFetch();renderTV()}else if(cch||tch)renderTV();continue}
      if(cch)chatAdm();if(tch)topRefresh();
      if(SPELP)continue;
      // Een ander apparaat heeft iets veranderd: haal de volledige stand op.
      // Staat er een wedstrijd open (samen spelen op afstand), neem dan ook de pijlen van de lopende beurt over.
      if(changed&&admin&&d.by&&d.by!==myId&&d.v>ver&&!wBusy&&!pushPending){
        const L=d.live||{};await loadState();
        remOpen=typeof L.openId==='string'&&L.openId?L.openId:null;remDarts=Array.isArray(L.darts)?L.darts:[];
        if(openId&&L.openId===openId){darts=Array.isArray(L.darts)?L.darts.filter(x=>x&&typeof x.lab==='string').map(dClean):[];msg=typeof L.msg==='string'?L.msg:'';edit=null;mod=1}
        else if(!openId&&L.openId&&S.kind==='single'&&L.openId==='X'&&SID){/* wedstrijd op het andere apparaat gestart: hier niet automatisch openen */}
        const E=Array.isArray(L.evs)?L.evs.filter(x=>x&&typeof x.id==='number'&&!myEvs.has(x.id)).sort((a,b)=>a.id-b.id):[];
        if(remSeen===null)remSeen=E.reduce((m,x)=>Math.max(m,x.id),0);
        else E.filter(x=>x.id>remSeen).forEach(x=>{remSeen=Math.max(remSeen,x.id);if(openId&&x.k==='say'&&typeof x.t==='string')say(x.t.slice(0,200),x.cut,Array.isArray(x.s)?x.s:null,true);else if(openId&&x.k==='pijl'&&S.sound)pijlSpeel(String(x.g),0)});
        render()}
    }catch(e){if(gen!==streamGen)return;setNet(false);await new Promise(r=>setTimeout(r,2000))}
  }
}


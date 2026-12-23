const SM=/^\/s\/([a-z0-9]{6})(?=\/|$)/i.exec(location.pathname),SID=SM?SM[1].toLowerCase():'',BP=SID?'/s/'+SID:'';
let API=SID?'/api/s/'+SID:'/api',TSID=SID; // TSID/API kunnen op monitor en kijkpagina wisselen naar een andere live wedstrijd
const KEY='dartstruners-v1'+(SID?'-'+SID:''),PINKEY='dartstruners-pin'+(SID?'-'+SID:'');
const DEF=()=>({players:[],started:false,seeds:[],bo:3,boF:5,results:{},name:'',turns:{},game:501,dout:1,inmode:'pijl',kind:SID?'single':'toernooi',single:{names:['',''],bo:3,solo:0},spel:{px:3,n:1,names:['',''],on:false,done:false,target:0,cur:0,darts:[],hits:[0,0],tries:[0,0],hist:[],order:[],idx:0,bt:0,r1:[[],[]],af:[false,false]},sound:1,voice:'caller',lot:1,comp:{players:[],started:false}});
let S=DEF();
let tab='spelers',confirmReset=false;
let tv=false,tvOn=false,tvSound=false,tvGot=false,tvSlow=false,tvEv=0,tvFx=null,tvFxT=0,tvTO=0,sender=false,pushT=0,wBusy=false,wNext=false,wLast='',evs=[],evN=0;
let kijkTab='live';
/* chat voor kijkers */
let chat={v:-1,on:true,msgs:[]},chatSeen=0,chatErr='',chatTT=0;
const CHATN='dartstruners-naam';
const hhmm=t=>{try{return new Date(t).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})}catch(e){return''}};
function chatTake(c){if(!c||!Array.isArray(c.msgs))return false;if(c.v===chat.v)return false;
  chat={v:+c.v||0,on:c.on!==false,msgs:c.msgs.filter(m=>m&&typeof m.t==='string').slice(-100).map(m=>({id:+m.id||0,n:String(m.n||'').slice(0,20),t:m.t.slice(0,200),at:+m.at||0}))};return true}
const chatNew=()=>chat.msgs.filter(m=>m.id>chatSeen).length;
function chatList(){
  if(!chat.msgs.length)return`<p class="cempty">${chat.on?'Nog geen berichten. Zeg iets leuks!':'De chat staat uit.'}</p>`;
  return`<ul class="clist">${chat.msgs.map(m=>`<li><b>${esc(m.n)}</b><span>${esc(m.t)}</span><time>${hhmm(m.at)}</time></li>`).join('')}</ul>`}
function chatForm(){let f=document.getElementById('chatf');
  if(!f){f=document.createElement('form');f.id='chatf';f.className='chatf';f.hidden=true;f.autocomplete='off';
    f.innerHTML=`<div class="chd"><b>Chat</b><button type="button" id="cmin" aria-expanded="true">Verbergen</button></div><div class="kcl" id="kchat"></div><p class="cerr" id="cerr"></p><div class="crow"><input id="cnaam" maxlength="20" placeholder="Je naam" aria-label="Je naam"><input id="ctekst" maxlength="200" placeholder="Typ een bericht" aria-label="Bericht" enterkeyhint="send"><button class="btn pri" type="submit">Stuur</button></div>`;
    document.body.appendChild(f);
    try{document.getElementById('cnaam').value=localStorage.getItem(CHATN)||''}catch(e){}
    try{if(localStorage.getItem('dartstruners-chatmin')==='1')f.classList.add('min')}catch(e){}
    document.getElementById('cmin').addEventListener('click',()=>{const m=f.classList.toggle('min');try{localStorage.setItem('dartstruners-chatmin',m?'1':'0')}catch(_){}chatPanel(true)});
    window.addEventListener('resize',()=>chatPanel());
    f.addEventListener('submit',async e=>{e.preventDefault();const n=document.getElementById('cnaam'),t=document.getElementById('ctekst'),er=document.getElementById('cerr');
      const name=n.value.trim(),text=t.value.trim();er.textContent='';
      if(!name){er.textContent='Vul eerst je naam in';n.focus();return}if(!text)return;
      try{localStorage.setItem(CHATN,name)}catch(_){}
      try{const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,text})});
        if(r.ok){t.value='';t.focus()}else{const d=await r.json().catch(()=>({}));er.textContent=d.error||'Versturen lukte niet'}}
      catch(_){er.textContent='Geen verbinding, probeer het opnieuw'}})}
  return f}
function chatPanel(scroll){if(!KIJK||SID)return;const f=chatForm(),show=(tvGot||!!mainD)&&chat.on&&!TSID;f.hidden=!show;document.body.classList.toggle('chaton',show);
  const b=document.getElementById('cmin');b.textContent=f.classList.contains('min')?'Tonen':'Verbergen';b.setAttribute('aria-expanded',f.classList.contains('min')?'false':'true');
  const k=document.getElementById('kchat'),atB=scroll||k.scrollHeight-k.scrollTop-k.clientHeight<60,h=chatList();
  if(k.dataset.h!==h){k.innerHTML=h;k.dataset.h=h}if(atB)k.scrollTop=k.scrollHeight;
  document.documentElement.style.setProperty('--chath',(show?f.offsetHeight:0)+'px')}
async function topAdmin(body){try{await fetch('/api/spel/beheer',{method:'POST',headers:{'Content-Type':'application/json','X-Pin':pin},body:JSON.stringify(body)});const r=await fetch('/api/spel/top',{cache:'no-store'});topTake(await r.json())}catch(e){}render()}
async function chatAdmin(body){try{const r=await fetch('/api/chat/beheer',{method:'POST',headers:{'Content-Type':'application/json','X-Pin':pin},body:JSON.stringify(body)});if(!r.ok)chatErr='Dat lukte niet';else chatErr=''}catch(e){chatErr='Geen verbinding'}chatAdm()}
function chatAdmHtml(){
  return`<div class="row"><button class="btn" data-a="chaton">${chat.on?'Chat uitzetten':'Chat aanzetten'}</button>${chat.msgs.length?'<button class="btn" data-a="chatclear">Chat leegmaken</button>':''}</div>
   ${chatErr?`<div class="cerr">${esc(chatErr)}</div>`:''}
   ${chat.msgs.length?`<ul class="clist cadm">${chat.msgs.slice(-30).map(m=>`<li><b>${esc(m.n)}</b><span>${esc(m.t)}</span><time>${hhmm(m.at)}</time><button data-chdel="${m.id}" aria-label="Verwijder bericht">×</button></li>`).join('')}</ul>`:`<div>${chat.on?'Nog geen berichten vandaag.':'De chat staat uit.'}</div>`}`}
function chatAdm(){const el=document.getElementById('chatadm');if(el)el.innerHTML=chatAdmHtml()}
function tvChatHtml(){clearTimeout(chatTT);if(!chat.on)return'';const now=Date.now(),L=chat.msgs.filter(m=>now-m.at<90000).slice(-3);
  if(!L.length)return'';chatTT=setTimeout(renderTV,Math.max(1000,Math.min(...L.map(m=>m.at+90000-now))+50));
  return`<div class="tvchat">${L.map(m=>`<div><b>${esc(m.n)}</b> ${esc(m.t)}</div>`).join('')}</div>`}
let admin=false,ready=false,pin='',ver=0,netOk=null,loginErr='',role='admin';
const ADM=()=>role==='admin';
const myId=Math.random().toString(36).slice(2,10);
const PATH=(location.pathname.slice(BP.length).replace(/\/+$/,'')||'/').toLowerCase();
const KIJK=PATH==='/kijk',SPELP=!SID&&PATH==='/spel',HOME=!SID&&PATH==='/',SPELEN=!SID&&PATH==='/spelen',CARR=!SID&&PATH==='/carriere';
try{const u=new URLSearchParams(location.search),q=u.get('speler'),dz=u.get('dis');if(KIJK&&!SID&&u.get('tab')==='competitie')kijkTab='comp';if(KIJK&&!SID&&(q||dz||u.get('tab')==='statistieken')){kijkTab='spelers';setTimeout(()=>{if(dz&&/^(comp|1v1|co|tr)$/.test(dz))kDis=dz;else if(q)kDis='co';if(q)kSp=q.slice(0,24)},0)}}catch(e){}
if(PATH==='/monitor'||KIJK)tv=true;
if(KIJK){tvOn=true;tvSound=false;document.body.classList.add('kijk')}
// Uitnodigingslink: /s/abc123#code=1234 zet de sessiecode klaar en haalt hem uit de adresbalk
try{const hm=/[#&]code=(\d{4})/.exec(location.hash);if(SID&&hm){localStorage.setItem(PINKEY,hm[1]);history.replaceState(null,'',location.pathname)}}catch(e){}
try{pin=localStorage.getItem(PINKEY)||''}catch(e){}
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.players))S=Object.assign(DEF(),s)}catch(e){}
try{const h=location.hash.slice(1);if(h)tab=h}catch(e){}
const save=()=>{if(tv||!admin)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}sender=true;push();try{matchArchive()}catch(e){}};
const keepC=o=>Object.fromEntries(Object.entries(o||{}).filter(([k])=>k[0]==='C'));
const clearC=()=>{for(const o of [S.results,S.turns])for(const k of Object.keys(o))if(k[0]==='C')delete o[k]};
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));


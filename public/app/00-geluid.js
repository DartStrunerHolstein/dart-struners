/* ---------- geluidsspeler ---------- */
// Alle stemmen en pijlen lopen via één doorlopende geluidsmotor (Web Audio). Een los audio-element viel op telefoons tussen
// twee zinnen in slaap: het wakker worden slokte het begin van de score op. Bovendien speelde het al terwijl het geluid nog
// binnenkwam, dus bij traag internet hakte de score af. Nu: eerst helemaal binnen, dan pas spelen, en de uitgang blijft wakker.
let gCtx=null,gStem=null,gBord=null,gWek=null,gLaatst=0;
const gBuf=new Map(); // adres → belofte van een uitgepakt geluid
// Moet vanuit een tik worden aangeroepen; daarna mag de telefoon ook zonder tik geluid maken (camera, computer)
function gTik(){
  try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    if(!gCtx){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){} // iPhone: ook met het zijknopje op stil, zoals eerst
      gCtx=new C();const rem=gCtx.createDynamicsCompressor(); // vangt pieken op als stem en pijl samenvallen
      rem.threshold.value=-4;rem.knee.value=2;rem.ratio.value=16;rem.attack.value=.002;rem.release.value=.12;rem.connect(gCtx.destination);
      gStem=gCtx.createGain();gStem.connect(rem);gBord=gCtx.createGain();gBord.gain.value=.8;gBord.connect(rem)}
    gLaatst=Date.now();if(gCtx.state!=='running'){const p=gCtx.resume();if(p&&p.catch)p.catch(()=>{})}}catch(e){}}
for(const k of ['click','touchend','keydown'])document.addEventListener(k,gTik,true);
const gKlaar=()=>!!gCtx&&gCtx.state==='running';
// Onhoorbaar zachte ruis zolang er een spel open is: dan slapen telefoon, bluetoothspeaker en monitor niet in
function gWakker(aan){
  if(!gCtx)return;
  if(aan){gLaatst=Date.now();if(gCtx.state!=='running'){try{const p=gCtx.resume();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
    if(!gWek){const b=gCtx.createBuffer(1,gCtx.sampleRate*2,gCtx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()-.5)*5e-4;
      gWek=gCtx.createBufferSource();gWek.buffer=b;gWek.loop=true;gWek.connect(gCtx.destination);gWek.start()}}
  else if(Date.now()-gLaatst>20000){if(gWek){try{gWek.stop()}catch(e){}gWek=null}if(gCtx.state==='running'){try{gCtx.suspend()}catch(e){}}}}
const gUitpak=a=>new Promise((ok,fout)=>{const p=gCtx.decodeAudioData(a,ok,fout);if(p&&p.catch)p.catch(fout)});
function gHaal(u){
  let p=gBuf.get(u);if(p)return p;
  const los=u.startsWith('/stem/');if(los)omrVoorrang(1); // moet van de server komen: dan wacht het grote stemmenbestand even
  p=fetch(u).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).finally(()=>{if(los)omrVoorrang(-1)}).then(gUitpak);
  gBuf.set(u,p);p.catch(()=>{if(gBuf.get(u)===p)gBuf.delete(u)});
  if(gBuf.size>80)gBuf.delete(gBuf.keys().next().value);
  return p}
// Speelt één geluid; geeft een ding met pause() terug om het te stoppen
function gSpeel(b,naar,klaar,na){const s=gCtx.createBufferSource();s.buffer=b;s.connect(naar);if(klaar)s.onended=klaar;s.start(gCtx.currentTime+(na||0));
  return{pause(){s.onended=null;try{s.stop()}catch(e){}}}}

/* ---------- pijl in het bord (computer) ---------- */
// Zes inslagen, vier keer tegen het ijzerdraad en twee keer naast het bord. Nooit twee keer dezelfde achter elkaar.
const PIJL_V=1,PIJL={raak:6,draad:4,naast:2};let pijlX=null,pijlB=null,pijlBezig=false,pijlVorig={},pijlTot=0;
async function pijlLaad(){if(pijlB||pijlBezig||!gCtx)return;pijlBezig=true;
  try{const h=async e=>{const r=await fetch('/stem/pijlen.'+e+'?v='+PIJL_V);if(!r.ok)throw new Error(r.status);return r[e==='json'?'json':'arrayBuffer']()};
    pijlX=pijlX||await h('json');const bin=await h('bin'),o={};for(const[k,[a,l]]of Object.entries(pijlX))o[k]=await gUitpak(bin.slice(a,a+l));pijlB=o}catch(e){}
  setTimeout(()=>{pijlBezig=false},pijlB?0:15000)}
// Hoe klinkt een pijl op deze plek? Binnen ongeveer 2 mm van een draad tikt de punt tegen het ijzer
function pijlSoort(x,y){const r=Math.hypot(x,y),d=.012;if(r>RB.dout+d)return'naast';
  if([RB.bull,RB.obull,RB.tin,RB.tout,RB.din,RB.dout].some(q=>Math.abs(r-q)<d))return'draad';
  const s=Math.PI/10,a=Math.atan2(x,y)/s-.5;return r>RB.obull&&r*Math.abs(Math.sin((a-Math.round(a))*s))<d?'draad':'raak'}
function pijlKies(soort){const n=PIJL[soort]||6;let i;do i=1+Math.floor(Math.random()*n);while(i===pijlVorig[soort]);pijlVorig[soort]=i;return soort+'_'+i}
// na = seconden wachten: op het dartbord in beeld vliegt de pijl eerst nog naar het bord
function pijlSpeel(k,na){const b=pijlB&&Object.hasOwn(pijlB,k)&&pijlB[k];if(!b||!gKlaar())return;
  gSpeel(b,gBord,null,na);pijlTot=Date.now()+((na||0)+.42)*1000} // de omroeper wacht tot de pijl zit
function pijlGooi(x,y){const k=pijlKies(pijlSoort(x,y));ev({k:'pijl',g:k});if(S.sound)pijlSpeel(k,monLocal?.36:0)}

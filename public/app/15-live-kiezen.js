/* ---------- live wedstrijden: kiezen en wisselen (monitor en meekijken) ---------- */
let liveList=[],lswOpen=false;
// Monitor: 'comp' = competitie met stand ernaast, 'live' = alleen wat er nu gespeeld wordt
let monMode='comp';try{monMode=localStorage.getItem('dartstruners-monitor')==='live'?'live':'comp'}catch(e){}
const monLive=()=>!KIJK&&tv&&!SID&&monMode==='live';
const monHasGame=()=>tvGot&&((openId&&getO(openId))||(S.kind==='spel'&&S.spel&&S.spel.on)||(S.kind==='killer'&&S.killer&&S.killer.on)||(S.kind==='countup'&&S.countup&&S.countup.on));
// In de live-stand volgt de monitor vanzelf een wedstrijd die bezig is
function monFollow(){if(!monLive()||!tvOn)return;
  if(!liveList.length)return;
  const here=liveList.some(x=>x.sid===TSID);
  if(!here||(tvGot&&!monHasGame())){const nx=liveList.find(x=>x.sid!==TSID)||liveList[0];if(nx&&(nx.sid!==TSID||!here))tvSwitch(nx.sid)}}
// Meekijkpagina van de hoofdsite: de hoofdstand (competitie, chat) blijft altijd binnenkomen;
// kijk je een sessie-wedstrijd, dan loopt daarnaast een tweede verbinding voor die wedstrijd.
let watch=null,mainD=null,mainS=null,watchGen=0,watchCtl=null;

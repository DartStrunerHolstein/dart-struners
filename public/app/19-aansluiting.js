/* ---------- aansluiting voor losse onderdelen (public/js/*.js) ---------- */
// Losse onderdelen (zoals Online) praten alleen via dit vaste koppelstuk met de app, zodat ze los te onderhouden zijn.
window.DS={SID,esc,addSess,
  pin:()=>pin,profielen:()=>prList(),ik:()=>prIk(),kijk:()=>!!tv,openId:()=>openId,
  bezig:()=>!!(openId||((S.kind==='spel'||SPELP)&&SP().on)||(S.kind==='killer'&&KL().on)||(S.kind==='countup'&&CU().on)),
  // Opnieuw tekenen, maar niet terwijl iemand iets aan het typen is (dan na het verlaten van het veld)
  render:()=>{if(!ready)return;const a=document.activeElement;
    if(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)){a.addEventListener('blur',()=>setTimeout(()=>{try{render()}catch(e){}},0),{once:true});return}
    try{render()}catch(e){}},
  dev:()=>DEV,f1,profielHtml:()=>vProfiel(1),
  naarSessie:(id,code)=>{try{localStorage.setItem('dartstruners-pin-'+id,code)}catch(e){}addSess(id);location.href='/s/'+id}};

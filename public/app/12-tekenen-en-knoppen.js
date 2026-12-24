function render(){
  if(tv){refresh();renderTV();return}
  if(!ready){return}
  menuTeken();
  if(HOME||SPELEN||CARR){document.body.classList.remove('started');document.getElementById('nav').innerHTML=CARR&&window.CR?CR.nav():'';
    document.getElementById('app').innerHTML=HOME?vHome():CARR?(window.CR?CR.html():'<p class="empty">Laden…</p>'):vSpelenPage();prBind();
    const fj=document.getElementById('fjoin');if(fj)fj.addEventListener('submit',e=>{e.preventDefault();const v=document.getElementById('jid').value.trim().toLowerCase(),m=/(?:\/s\/)?([a-z0-9]{6})\/?(?:monitor|kijk)?\/?$/.exec(v);
      if(!m){joinErr='Dat is geen geldige sessielink. Vraag de link of de 6 tekens van de sessie aan je vriend.';render();return}location.href='/s/'+m[1]});
    return}
  if(SPELP){document.body.classList.remove('started');document.getElementById('nav').innerHTML='';
    document.getElementById('app').innerHTML=`<p class="stat" style="margin-top:8px">${TRAIN?'<a href="/carriere#training">← Training</a>':'<a href="/spelen">← Spelen</a>'}</p>`+(SP().on||TRAIN?'':vProfiel())+vSpel();prBind();
    ['sp1','sp2'].forEach((k,i)=>{const el=document.getElementById(k);if(el)el.addEventListener('input',()=>{SP().names[i]=el.value;spSave()})});
    const dz=document.getElementById('dout');if(dz)dz.addEventListener('change',()=>{S.dout=+dz.value;spSave();render()});
    renderOv();return}
  if(!admin){document.body.classList.remove('started');document.getElementById('nav').innerHTML='';document.getElementById('app').innerHTML=vLogin();
    const fl=document.getElementById("flogin");if(fl)fl.addEventListener('submit',e=>{e.preventDefault();login(document.getElementById('pin').value)});
    renderOv();return}
  refresh();
  carrStart();
  if(!SID&&S.kind!=='comp'){S.kind='comp';save()}
  const tStarted=S.started&&S.kind==='toernooi';document.body.classList.toggle('started',!!(tStarted||(S.kind==='comp'&&S.comp.started)));if(S.kind!=='toernooi')tab='spelers';
  if(!S.started&&tab!=='spelers')tab='spelers';
  const tabs=[['spelers',S.started?'Overzicht':'Spelers'],['winnaars','Winnaars'],['verliezers','Verliezers'],['finale','Finale'],['stats','Statistieken']];
  document.getElementById('nav').innerHTML=!tStarted?'':tabs.map(([k,l])=>`<button data-tab="${k}" class="${tab===k?'on':''}"${!S.started&&k!=='spelers'?' disabled':''}>${l}</button>`).join('');
  let h='';
  if(tab==='spelers'||!B)h=vSpelers();
  else if(tab==='winnaars')h='<h2>Winnaarsbracket</h2>'+bracket(B.W,'W');
  else if(tab==='stats')h=vTourStats();
  else if(tab==='verliezers')h='<h2>Verliezersbracket</h2><p class="stat">Wie hier verliest, ligt eruit.</p>'+bracket(B.L,'L');
  else h=champBox()+`<h2>Finale</h2><p class="stat">Winnaar van de winnaarsbracket tegen winnaar van de verliezersbracket.</p><div style="max-width:320px">${card('F')}</div>`;
  document.getElementById('app').innerHTML=h;tourArchive();
  const f=document.getElementById('f');
  if(f)f.addEventListener('submit',e=>{e.preventDefault();const i=document.getElementById('nm'),v=i.value.trim();if(v)gate([v],([n])=>{if(S.players.some(x=>nk(x)===nk(n))){i.value='';return}S.players.push(n);save();render();document.getElementById('nm').focus()})});
  const fc=document.getElementById('fc');
  if(fc)fc.addEventListener('submit',e=>{e.preventDefault();const i=document.getElementById('cnm'),v=i.value.trim();if(v){S.comp.players.push(v);save();render();document.getElementById('cnm').focus()}});
  renderOv();
  const fs=document.getElementById('fs');
  if(fs)fs.addEventListener('submit',e=>{e.preventDefault();
    const m=XM(),N={solo:1,'1v1':2,'3':3,'2v2':4}[m],def=m==='solo'?['Jij']:m==='2v2'?['Speler 1','Speler 2','Speler 3','Speler 4']:['Thuis','Uit','Speler 3'];
    const raw=Array.from({length:N},(_,i)=>{const el=document.getElementById('p'+(i+1));return(el&&el.value.trim())||def[i]});
    const fe=document.getElementById('fserr');if(new Set(raw.map(nk)).size<raw.length){if(fe)fe.textContent='Elke speler moet een andere naam hebben';return}
    gate(raw,()=>{const nn=raw.map(fixName);
    if(m==='2v2'){S.single.team=[[nn[0],nn[1]],[nn[2],nn[3]]];S.single.names=[nn[0]+' & '+nn[1],nn[2]+' & '+nn[3]]}
    else{S.single.names=m==='3'?nn.slice(0,3):nn.length===1?[nn[0],S.single.names[1]||'']:nn.slice(0,2);if(m!=='3')delete S.single.team}
    S.single.inp=raw;S.single.mid=newMid();
    delete S.results.X;delete S.turns.X;save();openId='X';darts=[];mod=1;buf='';msg='';render()})});
  ['sp1','sp2'].forEach((k,i)=>{const el=document.getElementById(k);if(el)el.addEventListener('input',()=>{SP().names[i]=el.value;save()})});
  ['p1','p2','p3','p4'].forEach((k,i)=>{const el=document.getElementById(k);if(el&&document.getElementById('fs'))el.addEventListener('input',()=>{if(!Array.isArray(S.single.inp))S.single.inp=[];S.single.inp[i]=el.value;save()})});
  const sb=document.getElementById('sbo');if(sb)sb.addEventListener('change',()=>{S.single.bo=+sb.value;save()});
  ['bo','boF','game','dout','lot'].forEach(k=>{const el=document.getElementById(k);if(el)el.addEventListener('change',()=>{S[k]=+el.value;save();render()})});
}
// Volgende wedstrijd in de competitie of het toernooi (voor de monitor-weergave)
function nextMatch(){
  if(isC(openId)){const M=cMatches(),c=+openId.slice(1);for(let j=1;j<=M.length;j++){const k=(c+j)%M.length;const o=getO('C'+k);if(o&&o.win===null)return'C'+k}return null}
  if(B&&R&&B.M[openId]){for(const id of Object.keys(B.M)){const o=R[id];if(id!==openId&&o&&o.ready&&o.win===null)return id}}
  return null}
// Op het dartbord tikken (spelen zonder camera's): vak bepalen uit de plek van de tik
function boardHit(x,y){const r=Math.hypot(x,y)/100;let a=Math.atan2(x,-y);if(a<0)a+=2*Math.PI;const n=BORD[Math.round(a/(Math.PI/10))%20];
  if(r<=RB.bull)return{n:25,m:2};if(r<=RB.obull)return{n:25,m:1};if(r<=RB.tin)return{n,m:1};if(r<=RB.tout)return{n,m:3};if(r<=RB.din)return{n,m:1};if(r<=RB.dout)return{n,m:2};return{n:0,m:1}}
document.addEventListener('click',e=>{if(monLocal&&tvFx&&e.target.closest&&e.target.closest('.tvfx')){tvFx=null;clearTimeout(tvFxT);renderTV();return}
  const sv=e.target.closest&&e.target.closest('svg.tvboard.tap');if(!sv||!monLocal)return;
  try{const pt=sv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(sv.getScreenCTM().inverse()),h=boardHit(q.x,q.y);
    if(openId){mod=h.m;camXY={x:q.x/100,y:-q.y/100};dart(h.n)}
    else if(S.kind==='killer'&&KL().on){klXY={x:q.x/100,y:-q.y/100};klDart(h.n,h.n===0?0:h.m)}
    else if(S.kind==='countup'&&CU().on){cuXY={x:q.x/100,y:-q.y/100};cuDart(h.n,h.n===0?0:h.m)}
    else if(SP().on){spMod=h.m;spXY={x:q.x/100,y:-q.y/100};spDart(h.n)}}catch(_){}});
let spXY=null;
document.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.topdel!==undefined){topAdmin({del:t.dataset.topdel,spel:t.dataset.px});return}
  if(t.dataset.prfill!==undefined){const ids=(t.dataset.prt||'').split(',').map(k=>document.getElementById(k)).filter(Boolean),v=t.dataset.prfill;
    if(ids.some(el=>nk(el.value)===nk(v)))return;const el=ids.find(x=>!x.value.trim())||ids[0];if(el){el.value=v;el.dispatchEvent(new Event('input'))}return}
  if(t.dataset.trask){trDel=t.dataset.trask;render();return}
  if(t.dataset.trno){trDel='';render();return}
  if(t.dataset.wdel){const k=t.dataset.wdel;trDel='';fetch('/api/wedstrijden/beheer',{method:'POST',headers:{'Content-Type':'application/json','X-Pin':pin},body:JSON.stringify({del:k})}).catch(()=>{}).finally(()=>wedFetch(true));return}
  if(t.dataset.trdel){const k=t.dataset.trdel;trDel='';fetch('/api/toernooien/beheer',{method:'POST',headers:{'Content-Type':'application/json','X-Pin':pin},body:JSON.stringify({del:k})}).catch(()=>{}).finally(()=>trnFetch(true));return}
  if(t.dataset.prout!==undefined){prUit(t.dataset.prout);splDl();render();return}
  if(t.dataset.spl){const m=t.dataset.spl;
    if(t.dataset.id){splEd={id:t.dataset.id,mode:m};splErr='';render();setTimeout(()=>{const i=document.querySelector('.spe input,.spe select');if(i)i.focus()},30);return}
    if(m==='dicht'){splEd=null;splErr='';render();return}
    if(!splEd)return;const id=splEd.id;
    if(m==='naam-ok')splAdmin({id,actie:'hernoem',naam:(document.getElementById('spe-n')||{}).value||''});
    else if(m==='pin-ok')splAdmin({id,actie:'pin',pin:((document.getElementById('spe-p')||{}).value||'').trim()});
    else if(m==='samen-ok')splAdmin({id,actie:'samen',naar:(document.getElementById('spe-s')||{}).value||''});
    else if(m==='weg-ok')splAdmin({id,actie:'weg'});
    return}
  if(t.dataset.ik!==undefined&&openId){try{if(t.dataset.ik==='')localStorage.removeItem(IKK());else localStorage.setItem(IKK(),t.dataset.ik)}catch(_){}renderOv();return}
  if(t.dataset.sn!==undefined){spDart(+t.dataset.sn);return}
  if(t.dataset.smod){const m=+t.dataset.smod;spMod=spMod===m?1:m;renderOv();return}
  if(t.dataset.smode){const v=t.dataset.smode;if(XM()!==v){S.single.mode=v==='solo'?'1v1':v;S.single.solo=v==='solo'?1:0;delete S.results.X;delete S.turns.X;
    if(v==='solo'&&![1,3,5,10].includes(+S.single.bo))S.single.bo=3;if(v!=='solo'&&![1,3,5,7,9,11].includes(+S.single.bo))S.single.bo=3}save();render();return}
  if(t.dataset.solo!==undefined){const v=+t.dataset.solo;if(!!S.single.solo!==!!v){S.single.solo=v;delete S.results.X;delete S.turns.X;if(v&&![1,3,5,10].includes(+S.single.bo))S.single.bo=3;if(!v&&![1,3,5,7,9,11].includes(+S.single.bo))S.single.bo=3}save();render();return}
  if(t.dataset.spn){const p=SP();p.n=+t.dataset.spn;save();render();return}
  if(t.dataset.spx){const p=SP();p.px=+t.dataset.spx===6?6:3;spConf=false;spSave();render();return}
  if(t.dataset.chdel){chatAdmin({del:+t.dataset.chdel});return}
  if(t.dataset.watch!==undefined&&KMAIN()){const w=t.dataset.watch;setWatch(w==='none'?null:w==='main'?'':w);return}
  if(t.dataset.live!==undefined&&tv){tvSwitch(t.dataset.live);return}
  if(t.dataset.ktour!==undefined){kTour=t.dataset.ktour||null;if(!kTour)kSp=kSp;renderTV();try{const k=document.querySelector('.kscroll');if(k)k.scrollTop=0}catch(_){}return}
  if(t.dataset.kdis!==undefined){kDis=t.dataset.kdis||'';kSp=t.dataset.kspk||null;kTour=null;renderTV();try{const k=document.querySelector('.kscroll');if(k)k.scrollTop=0}catch(_){}return}
  if(t.dataset.ksp!==undefined){kSp=t.dataset.ksp||null;kTour=null;kSpTab='';if(kSp)sstFetch(true);renderTV();try{document.getElementById('tv').scrollTop=0;const k=document.querySelector('.kscroll');if(k)k.scrollTop=0}catch(_){}return}
  if(t.dataset.ktab){kijkTab=t.dataset.ktab;kSp=null;kTour=null;kDis='';if(kijkTab==='live'&&KMAIN())liveFetch();renderTV();try{document.getElementById('tv').scrollTop=0;const k=document.querySelector('.kscroll');if(k)k.scrollTop=0}catch(_){}return}
  if(t.dataset.copy){const v=t.dataset.copy;try{navigator.clipboard.writeText(v).then(()=>{t.textContent='Gekopieerd';setTimeout(()=>t.textContent='Kopieer',1500)})}catch(_){}return}
  if(t.dataset.tab){tab=t.dataset.tab;try{history.replaceState(null,'','#'+tab)}catch(_){}render();window.scrollTo(0,0);return}
  if(t.dataset.score){sender=true;openId=t.dataset.score;buf='';msg='';darts=[];mod=1;renderOv();return}
  if(t.dataset.bull&&openId){const L=live(openId);if(!L.bull)return;const s=Math.max(0,Math.min(L.n-1,parseInt(t.dataset.bull,10)||0));L.t.first=s;delete L.t.bd;bdMap={};S.turns[openId]=L.t;
    const who=sideName(L,s);msg=t.dataset.skip?'':`${who} wint het bullen en begint`;save();renderOv();
    if(!t.dataset.skip)ev({k:'bull',who});say(T.start(1,who),true,[['ln_1','v:'+who,'start'],['leg_1'],['gameon']]);return}
  if(t.dataset.mode&&openId){S.inmode=t.dataset.mode;darts=[];mod=1;edit=null;buf='';msg='';save();renderOv();return}
  if(t.dataset.mod&&openId){const m=+t.dataset.mod;mod=mod===m?1:m;renderOv();return}
  if(t.dataset.n!==undefined&&openId){dart(+t.dataset.n);return}
  if(t.dataset.voice){S.voice=t.dataset.voice;save();renderOv();say(caller()?'Game on!':'Daar gaan we!',true,[['gameon']]);return}
  if(t.dataset.test){play(t.dataset.test,'');return}
  if(t.dataset.rmclip){clipDel(t.dataset.rmclip).then(renderOv);return}
  if(t.dataset.slot!==undefined&&openId){const i=+t.dataset.slot;edit=edit===i?null:i;mod=1;msg='';renderOv();return}
  if(t.dataset.q!==undefined&&openId){submit(+t.dataset.q);return}
  if(t.dataset.k&&openId){const k=t.dataset.k;if(k==='del')buf=buf.slice(0,-1);else if(k==='ok'){submit(+(buf||0));return}else if(buf.length<3)buf+=k;msg='';renderOv();return}
  if(t.dataset.ctab){ctab=t.dataset.ctab;render();return}
  if(t.dataset.cdel){S.comp.players.splice(+t.dataset.cdel,1);save();render();return}
  if(t.dataset.cm){const id=t.dataset.cm,o=getO(id),k=t.dataset.k,d=+t.dataset.d;
    let r=S.results[id];if(!r||r.a!==o.a||r.b!==o.b)r={a:o.a,b:o.b,sa:0,sb:0};
    if(d>0&&o.win!==null)return;if(d<0&&r[k]===0)return;
    r[k]+=d;S.results[id]=r;save();render();return}
  if(t.dataset.kind){S.kind=t.dataset.kind;msg='';save();render();return}
  if(t.dataset.del){S.players.splice(+t.dataset.del,1);save();render();return}
  if(t.dataset.m){
    const id=t.dataset.m,o=R[id],k=t.dataset.k,d=+t.dataset.d;
    let r=S.results[id];if(!r||r.a!==o.a||r.b!==o.b)r={a:o.a,b:o.b,sa:0,sb:0};
    if(d>0&&o.win!==null)return;
    if(d<0&&r[k]===0)return;
    r[k]+=d;S.results[id]=r;save();render();return}
  const a=t.dataset.a;
  if(a==='tvgo'||a==='tvgo0'){tvOn=true;tvSound=a==='tvgo';
    try{const r=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();if(r&&r.catch)r.catch(()=>{})}catch(_){}
    try{if(navigator.wakeLock)navigator.wakeLock.request('screen').catch(()=>{})}catch(_){}
    if(tvSound)say(caller()?'Game on!':'Daar gaan we!',true,[['gameon']]);renderTV();return}
  if(a==='monlocal'){monOpen();return}
  if(a==='fotogroot'){fotoGroot=Math.max(0,parseInt(t.dataset.i,10)||0);renderTV();return}
  if(a==='fotoweg'){fotoGroot=null;renderTV();return}
  if(a==='monback'){monClose();return}
  if(a==='monedit'){const i=+t.dataset.i;monClose();if(darts[i]){edit=i;msg='Kies de juiste waarde voor pijl '+(i+1)}renderOv();return}
  if(a==='tvstop'){try{if(document.fullscreenElement)document.exitFullscreen()}catch(_){}location.href=BP||'/';return}
  if(a==='packtest'){const was=S.sound;S.sound=1;const pu=packUrls([['gameon'],['180'],['gameshot']]);S.sound=was;if(pu)playUrls(pu,true);else{packMsg='In dit pakket zit geen gameon, 180 of gameshot';(tv?renderTV:renderOv)()}return}
  if(a==='packdel'){packDel().then(()=>(tv?renderTV:renderOv)());return}
  if(a==='install'){if(instEv){instEv.prompt();instEv.userChoice.finally(()=>{instEv=null;render()})}return}
  if(a==='iostip'){iosTip=true;render();return}
  if(a==='prnew'||a==='prlogin'){prf={mode:a==='prnew'?'nieuw':'login',err:'',busy:false};if(a==='prlogin')splLoad();render();return}
  if(a==='prno'){prf={mode:'',err:'',busy:false};render();return}
  if(a==='newsess'){newErr='';nieuwSoort=t.dataset.soort||'';const old=mijnSess();if(old&&!newConf){newConf=true;render();const c=document.getElementById('nconf');if(c)c.scrollIntoView({block:'nearest'});return}newConf=false;
    (async()=>{try{let code='';try{code=old?localStorage.getItem('dartstruners-pin-'+old)||'':''}catch(_){}
      const r=await fetch('/api/sessie',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({oud:old?[{id:old,code}]:[]})});const d=await r.json().catch(()=>({}));
      if(!r.ok||!d.id){newErr=d.error||'Sessie maken lukte niet';render();return}
      try{if(old){localStorage.removeItem('dartstruners-pin-'+old);localStorage.removeItem('dartstruners-v1-'+old);dropSess(old)}localStorage.setItem('dartstruners-pin-'+d.id,d.code);localStorage.setItem(MIJNK,d.id)}catch(_){}addSess(d.id);soortBewaar(d.id);location.href='/s/'+d.id}catch(_){newErr='Geen verbinding met de server';render()}})();return}
  if(a==='invite'){invite();return}
  if(a==='join'&&remOpen){openId=remOpen;darts=remDarts.filter(x=>x&&typeof x.lab==='string').map(x=>({lab:x.lab,v:+x.v||0,dbl:!!x.dbl}));mod=1;buf='';msg='';edit=null;render();return}
  if(a==='newno'){newConf=false;render();return}
  if(a==='spstart'){spConf=false;const p=SP();['sp1','sp2'].forEach((k,i)=>{const el=document.getElementById(k);if(el)p.names[i]=el.value.trim()});
    const ix=p.n===2?[0,1]:[0];gate(ix.map(i=>p.names[i]).filter(Boolean),()=>{ix.forEach(i=>{if(p.names[i])p.names[i]=fixName(p.names[i])});spHidden=false;spStart()});return}
  if(a==='spnew'){const p=SP();p.on=false;p.done=false;save();render();return}
  if(a==='spopen'){spHidden=false;render();return}
  if(a==='spclose'){spHidden=true;render();return}
  if(a==='spundo'){const p=SP();if(p.darts.length){p.darts.pop();msg='';save()}renderOv();return}
  if(a==='spstop'){spFinish();return}
  if(a==='sptopask'){spConf=+t.dataset.px;render();return}
  if(a==='sptopno'){spConf=false;render();return}
  if(a==='sptopclear'){const px=spConf;spConf=false;if(px)topAdmin({clear:true,spel:String(px)});return}
  if(a==='cam'){if(!kopCode){kopAsk=!kopAsk;kopErr='';renderOv();if(kopAsk)setTimeout(()=>{const i=document.getElementById('kopin');if(i)i.focus()},50);return}
    camOn=!camOn;kopAsk=false;try{localStorage.setItem(CAMK,camOn?'1':'0')}catch(_){}msg=camOn?'Camera telt mee op dit apparaat':'Camera uit, je vult zelf in';if(camOn){camLast=null;camStream()}renderOv();return}
  if(a==='kopno'){kopAsk=false;kopErr='';renderOv();return}
  if(a==='kopnew'){camOn=false;kopAsk=true;kopErr='';try{localStorage.setItem(CAMK,'0')}catch(_){}renderOv();setTimeout(()=>{const i=document.getElementById('kopin');if(i){i.value='';i.focus()}},50);return}
  if(a==='bijwerken'){if(!updBusy)bijwerken();return}
  if(t.dataset.mon){monMode=t.dataset.mon;try{localStorage.setItem('dartstruners-monitor',monMode)}catch(_){}if(monMode==='comp'&&TSID)tvSwitch('');else{monFollow();renderTV()}return}
  if(a==='monmode'){monMode=monMode==='live'?'comp':'live';try{localStorage.setItem('dartstruners-monitor',monMode)}catch(_){}if(monMode==='comp'&&TSID)tvSwitch('');else{liveFetch();monFollow();renderTV()}return}
  if(a==='lswopen'){lswOpen=true;renderTV();return}
  if(a==='lswclose'){if(e.target===t||t.tagName==='BUTTON'){lswOpen=false;renderTV()}return}
  if(a==='zicht'){S.zichtbaar=S.zichtbaar===false;save();render();return}
  if(a==='chaton'){chatAdmin({on:!chat.on});return}
  if(a==='chatclear'){chatAdmin({clear:true});return}
  if(a==='export'){exportFile();return}
  if(a==='pasteopen'){pasteOpen=!pasteOpen;render();return}
  if(a==='pastego'){const v=(document.getElementById('pastebox')||{}).value||'';importText(v);return}
  if(a==='logout'){logout();return}
  if(a==='sound'){S.sound=S.sound?0:1;save();if(S.sound)say(caller()?'Game on!':'Geluid aan',true,[['gameon']]);else{try{speechSynthesis.cancel()}catch(_){}}renderOv();return}
  if(a==='sheet'){sheet=!sheet;renderOv();return}
  if(a==='commit'&&openId){edit=null;evalTurn(live(openId),true);return}
  if(a==='close'){sheet=false;openId=null;darts=[];edit=null;render();return}
  if(a==='resume'){openId='X';darts=[];mod=1;buf='';msg='';render();return}
  if(a==='bullre'&&openId){const L=live(openId);delete L.t.bd;bdMap={};S.turns[openId]=L.t;save();render();return}
  if(a==='camclaim'){msg='De camera telt nu op dit apparaat';fetch('/api/koppel/code/'+encodeURIComponent(kopCode)+'/wait?claim=1&bv=-1&d='+DEV,{cache:'no-store'}).then(r=>r.json()).then(c=>{if(camTake(c))renderOv()}).catch(()=>{});if(!camLoop)camStream();renderOv();return}
  if(a==='camwarnx'){const st=cam.st||{};camWarnX=(st.gz||'')+(st.gm||'')+(st.kb||'');renderTV();return}
  if(a==='camreset'){camResetAt=0;camReset();msg='Autodarts wordt gereset';renderOv();return}
  if(a==='monnext'&&t.dataset.id){openId=t.dataset.id;darts=[];mod=1;buf='';msg='';edit=null;render();return}
  if(a==='monklaar'){const sp=!openId;sheet=false;openId=null;darts=[];edit=null;if(sp&&S.kind==='killer'){const k=KL();k.done=false;msg='';save()}else if(sp&&S.kind==='countup'){CU().done=false;msg='';save()}else if(sp){const p=SP();p.done=false}monClose();render();return}
  if(a==='rematch'&&!S.carr){delete S.results.X;delete S.turns.X;S.single.mid=newMid();darts=[];mod=1;msg='';save();render();return}
  if(a==='undo'){undo();return}
  if(a==='start'){S.tid=Math.random().toString(36).slice(2,10).replace(/[^a-z0-9]/g,'x').padEnd(8,'x');S.seeds=S.players.slice();if(S.lot){const p=S.seeds;for(let i=p.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[p[i],p[j]]=[p[j],p[i]]}}S.results=keepC(S.results);S.turns=keepC(S.turns);S.started=true;save();tab='winnaars';render()}
  if(a==='askreset'){confirmReset=true;render()}
  if(a==='nores'){confirmReset=false;render()}
  if(a==='cstart'){const p=S.comp.players;if(S.lot)for(let i=p.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[p[i],p[j]]=[p[j],p[i]]}clearC();S.comp.started=true;ctab='wedstrijden';save();render();window.scrollTo(0,0)}
  if(a==='cask'){cConf=true;render()}
  if(a==='cno'){cConf=false;render()}
  if(a==='crpt'){openReport();return}
  if(a==='creset'){clearC();S.comp.started=false;cConf=false;save();render()}
  if(a==='reset'){S.started=false;S.results=keepC(S.results);S.turns=keepC(S.turns);S.seeds=[];confirmReset=false;save();tab='spelers';render()}
});


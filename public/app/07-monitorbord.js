/* ---------- dartbord op de monitor: pijlen verschijnen waar ze zitten ---------- */
let camXY=null;
const dClean=x=>{const o={lab:String(x.lab),v:+x.v||0,dbl:!!x.dbl};if(typeof x.x==='number'&&isFinite(x.x)&&Math.abs(x.x)<3)o.x=Math.round(x.x*1e4)/1e4;if(typeof x.y==='number'&&isFinite(x.y)&&Math.abs(x.y)<3)o.y=Math.round(x.y*1e4)/1e4;return o};
const BORD=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const RB={bull:.0374,obull:.0935,tin:.582,tout:.629,din:.953,dout:1};
function hsh(str){let h=2166136261;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return((h>>>0)%10000)/10000}
// Plek op het bord (eenheden: buitenrand dubbel = 1, y omhoog = richting 20)
function dartPos(d,key){
  if(typeof d.x==='number'&&typeof d.y==='number')return{x:d.x,y:d.y};
  const r1=hsh(key+'a'),r2=hsh(key+'b'),l=d.lab;
  if(l==='Bull')return{x:(r1-.5)*.04,y:(r2-.5)*.04};
  if(l==='25'){const a=r1*2*Math.PI,r=.055+r2*.03;return{x:Math.sin(a)*r,y:Math.cos(a)*r}}
  if(l==='Mis'){const a=r1*2*Math.PI,r=1.06+r2*.07;return{x:Math.sin(a)*r,y:Math.cos(a)*r}}
  const m=/^([TD]?)(\d+)$/.exec(l);if(!m)return{x:0,y:0};
  const i=BORD.indexOf(+m[2]),a=(i+(r1-.5)*.6)*Math.PI/10;
  const r=m[1]==='T'?.594+r2*.024:m[1]==='D'?.962+r2*.03:(r2<.6?.16+r2*.62:.66+(r2-.6)*.6);
  return{x:Math.sin(a)*r,y:Math.cos(a)*r}}
let boardSeen=new Set(),boardDone={},boardT=0;
function boardSvg(cur,prev,keyBase,tap){
  const echt=bordEcht(cur);
  const seg=(r0,r1,i,fill)=>{const a0=(i-.5)*Math.PI/10,a1=(i+.5)*Math.PI/10,p=(r,a)=>`${(Math.sin(a)*r*100).toFixed(2)} ${(-Math.cos(a)*r*100).toFixed(2)}`;
    return`<path d="M${p(r0,a0)} L${p(r1,a0)} A${r1*100} ${r1*100} 0 0 1 ${p(r1,a1)} L${p(r0,a1)} A${r0*100} ${r0*100} 0 0 0 ${p(r0,a0)}Z" fill="${fill}"/>`};
  let g='';
  BORD.forEach((n,i)=>{const ev=i%2===0;
    g+=seg(RB.obull,RB.tin,i,ev?'#1c1416':'#efe3cf')+seg(RB.tin,RB.tout,i,ev?'#d8263f':'#1f8a4c')+seg(RB.tout,RB.din,i,ev?'#1c1416':'#efe3cf')+seg(RB.din,RB.dout,i,ev?'#d8263f':'#1f8a4c')});
  const nums=BORD.map((n,i)=>{const a=i*Math.PI/10;return`<text x="${(Math.sin(a)*112).toFixed(1)}" y="${(-Math.cos(a)*112+6).toFixed(1)}">${n}</text>`}).join('');
  const now=new Set(),seenVoor=boardSeen;
  // Een echte dartpijl van opzij gezien: zilveren punt, roze barrel met groeven, shaft en roze flight
  const DART=`<g class="dshadow" transform="translate(3 4)" filter="url(#dblur)"><path d="M0 0 L46 -1.5 L46 1.5 Z" fill="#000" opacity=".55"/><path d="M33 0 L41 -9 L49 -8 L45 0 L49 8 L41 9 Z" fill="#000" opacity=".35"/></g>
    <path d="M0 0 L9.5 -.9 L9.5 .9 Z" fill="url(#dtip)"/>
    <rect x="9" y="-2.4" width="15.5" height="4.8" rx="2.2" fill="url(#dbar)"/>
    <g stroke="rgba(80,0,40,.55)" stroke-width=".55"><line x1="12" y1="-2.2" x2="12" y2="2.2"/><line x1="14.2" y1="-2.3" x2="14.2" y2="2.3"/><line x1="16.4" y1="-2.3" x2="16.4" y2="2.3"/><line x1="18.6" y1="-2.3" x2="18.6" y2="2.3"/><line x1="20.8" y1="-2.2" x2="20.8" y2="2.2"/></g>
    <rect x="24" y="-1.3" width="11" height="2.6" rx="1" fill="url(#dshaft)"/>
    <path d="M33 0 L40.5 -9.5 L48.5 -8.6 L44.5 0 L48.5 8.6 L40.5 9.5 Z" fill="url(#dflight)" stroke="#a3084f" stroke-width=".5"/>
    <path d="M34 0 L48 0" stroke="rgba(255,255,255,.7)" stroke-width=".6"/>
    <path d="M36 -3 L41.5 -8.4" stroke="rgba(255,255,255,.45)" stroke-width=".7"/>`;
  const pin=(d,k,old)=>{const p=dartPos(d,k),x=p.x*100,y=-p.y*100,isNew=!boardSeen.has(k),rot=-38-hsh(k+'r')*24;now.add(k);
    return`<g class="dpin${old?' old':''}${isNew?' new':''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="dhole" r="1.6" fill="#1a0610"/><g class="dfly"><g transform="rotate(${rot.toFixed(1)}) scale(.92)">${DART}</g></g><circle class="dring" r="3" fill="none" stroke="#ff2d8a" stroke-width="1.4" opacity="0"/></g>`};
  // cur = pijlen van de beurt (sleutel per beurt, zodat de laatste pijl ook nog invliegt); prev = vervaagd
  const pins=(cur||[]).map((d,i)=>pin(d,keyBase+i,!!prev)).join('');
  boardSeen=now;
  // Je echte bord: de pijlen zitten al in het beeld. Alleen een ringetje waar Autodarts ze ziet
  if(echt){const z=echt.z*100,ring=prev?'':(cur||[]).filter(d=>typeof d.x==='number').map((d,i)=>`<g class="dpin${seenVoor.has(keyBase+i)?'':' new'}" transform="translate(${(d.x*100).toFixed(1)} ${(-d.y*100).toFixed(1)})"><circle r="4.2" fill="none" stroke="#fff" stroke-width="2.4" opacity=".7"/><circle r="4.2" fill="none" stroke="#ff2d8a" stroke-width="1.3"/><circle class="dring" r="3" fill="none" stroke="#ff2d8a" stroke-width="1.4" opacity="0"/></g>`).join('');
    return`<svg class="tvboard echt${tap?' tap':''}" viewBox="-128 -128 256 256" role="img" aria-label="${tap?'Je eigen dartbord: tik op een vak om de pijl in te voeren':'Je eigen dartbord met de laatst gegooide pijlen'}"><clipPath id="bordrond"><circle r="126"/></clipPath><circle r="126" fill="#121014"/><g clip-path="url(#bordrond)"><image x="${-z}" y="${-z}" width="${2*z}" height="${2*z}" preserveAspectRatio="xMidYMid slice" href="${echt.u}"/></g>${ring}</svg>`}
  const defs=`<defs><linearGradient id="dbar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd1e6"/><stop offset=".35" stop-color="#ff5ca8"/><stop offset=".7" stop-color="#d4146f"/><stop offset="1" stop-color="#7d0a40"/></linearGradient>
    <linearGradient id="dtip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8d8790"/></linearGradient>
    <linearGradient id="dshaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8cc3"/><stop offset="1" stop-color="#a3084f"/></linearGradient>
    <linearGradient id="dflight" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc2de"/><stop offset=".5" stop-color="#ff2d8a"/><stop offset="1" stop-color="#c40f63"/></linearGradient>
    <filter id="dblur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter></defs>`;
  return`<svg class="tvboard${tap?' tap':''}" viewBox="-128 -128 256 256" role="img" aria-label="${tap?'Dartbord: tik op een vak om de pijl in te voeren':'Dartbord met de laatst gegooide pijlen'}">${defs}<circle r="126" fill="#121014"/><circle r="101" fill="#0c0a0c"/>${g}<circle r="${RB.obull*100}" fill="#1f8a4c"/><circle r="${RB.bull*100}" fill="#d8263f"/><g class="bnum">${nums}</g>${pins}</svg>`}

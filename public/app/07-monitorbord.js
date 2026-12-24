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
// Het bord zelf: sisal met korrel, staaldraad en metalen cijfers. Wordt één keer getekend en daarna als plaatje hergebruikt,
// zodat de monitor ook op een gewone laptop soepel blijft als er een pijl invliegt.
function bordTekening(){
  const p=(r,a)=>`${(Math.sin(a)*r*100).toFixed(2)} ${(-Math.cos(a)*r*100).toFixed(2)}`,Z='#1b1815',W='#e2cfa4',R='#b51f2b',G='#1a6b3f';
  const seg=(r0,r1,i,f)=>{const a=(i-.5)*Math.PI/10,b=(i+.5)*Math.PI/10,x=r1*100,y=r0*100;return`<path d="M${p(r0,a)}L${p(r1,a)}A${x} ${x} 0 0 1 ${p(r1,b)}L${p(r0,b)}A${y} ${y} 0 0 0 ${p(r0,a)}Z" fill="${f}"/>`};
  const vak=BORD.map((n,i)=>{const e=i%2===0;return seg(RB.obull,RB.tin,i,e?Z:W)+seg(RB.tin,RB.tout,i,e?R:G)+seg(RB.tout,RB.din,i,e?Z:W)+seg(RB.din,RB.dout,i,e?R:G)}).join('');
  const draad=BORD.map((n,i)=>{const a=(i+.5)*Math.PI/10;return`<path d="M${p(RB.obull,a)}L${p(1.045,a)}"/>`}).join('')+[RB.bull,RB.obull,RB.tin,RB.tout,RB.din,RB.dout].map(r=>`<circle r="${r*100}"/>`).join('');
  const cijfers=BORD.map((n,i)=>{const a=i*Math.PI/10;return`<text x="${(Math.sin(a)*113).toFixed(1)}" y="${(-Math.cos(a)*113+5.4).toFixed(1)}">${n}</text>`}).join('');
  return`<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="1100" viewBox="-128 -128 256 256"><defs>
    <radialGradient id="rand" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#34302f"/><stop offset=".55" stop-color="#191718"/><stop offset="1" stop-color="#080708"/></radialGradient>
    <radialGradient id="licht" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient>
    <linearGradient id="staal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#cfd3d8"/><stop offset="1" stop-color="#8d9299"/></linearGradient>
    <filter id="sisal" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.5" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 1.5 0 0 -1.25"/></filter>
    <filter id="vezel" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".95" numOctaves="2" seed="21"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .8  0 1.6 1.6 0 -1.55"/></filter>
    <clipPath id="rond"><circle r="100"/></clipPath></defs>
    <circle r="126.5" fill="#050405"/><circle r="125" fill="url(#rand)"/><circle r="124.3" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width=".8"/><circle r="102" fill="#0b0a0a"/>
    ${vak}<circle r="${RB.obull*100}" fill="${G}"/><circle r="${RB.bull*100}" fill="${R}"/>
    <g clip-path="url(#rond)"><rect x="-100" y="-100" width="200" height="200" filter="url(#sisal)" opacity=".42"/><rect x="-100" y="-100" width="200" height="200" filter="url(#vezel)" opacity=".2"/></g>
    <g fill="none" stroke="#000" stroke-opacity=".6" stroke-width="1" transform="translate(.45 .6)">${draad}</g><g fill="none" stroke="#c6cbd0" stroke-width=".62">${draad}</g><g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".2" transform="translate(-.12 -.14)">${draad}</g>
    <g font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="15" text-anchor="middle"><g fill="#000" fill-opacity=".75" transform="translate(.7 1)">${cijfers}</g><g fill="url(#staal)">${cijfers}</g></g>
    <circle r="125" fill="url(#licht)"/></svg>`}
let bordUrl='',bordBezig=false;
function bordPlaatje(){
  if(!bordUrl)bordUrl='data:image/svg+xml,'+encodeURIComponent(bordTekening());
  if(!bordBezig){bordBezig=true;const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=1100;c.getContext('2d').drawImage(im,0,0,1100,1100);c.toBlob(b=>{if(b){const u=URL.createObjectURL(b),k=new Image();k.onload=()=>{bordUrl=u};k.src=u}})}catch(e){}};im.src=bordUrl}
  return bordUrl}
let boardSeen=new Set(),boardDone={},boardT=0;
function boardSvg(cur,prev,keyBase,tap){
  const now=new Set();
  // Een roze pijl zoals je hem voor het bord staand ziet: stalen punt in het sisal, barrel met grip, shaft en een flight die naar je toe komt
  const DART=`<path d="M0 -.2 L3 -.65 L10.5 -1 L10.5 1 L3 .65 L0 .2 Z" fill="url(#dtip)"/><path d="M9.6 -1.1 Q10.4 -2.1 12 -2.2 L25 -2.7 Q26.4 -2.6 26.8 -1.6 L26.8 1.6 Q26.4 2.6 25 2.7 L12 2.2 Q10.4 2.1 9.6 1.1 Z" fill="url(#dbar)"/>
    <g stroke="#4d0427" stroke-opacity=".55" stroke-width=".45">${[13.2,14.3,15.4,16.5,17.6,18.7,19.8,20.9,22].map(x=>`<path d="M${x} -2.35V2.35"/>`).join('')}</g><path d="M11.6 -1.25 L25.4 -1.5" stroke="#fff" stroke-opacity=".75" stroke-width=".55" stroke-linecap="round"/>
    <path d="M26.6 -1.25 L36 -1.05 L36 1.05 L26.6 1.25 Z" fill="url(#dshaft)"/>
    <path d="M34 0 C36.5 -4 39 -9.6 42 -11 L51 -11.6 Q52.6 -11.4 52.2 -9.8 L49.6 0 Z" fill="url(#dfl1)"/><path d="M34 0 C36.5 4 39 9.6 42 11 L51 11.6 Q52.6 11.4 52.2 9.8 L49.6 0 Z" fill="url(#dfl2)"/>
    <path d="M34.5 0 C38 -1.6 41 -4.6 44 -5 L54.4 -4.6 Q55.4 -4.2 54.8 -3 L51 0 Z" fill="#ff8fc4" fill-opacity=".9"/><path d="M34 0 L51.2 0" stroke="#fff" stroke-opacity=".7" stroke-width=".55"/>
    <path d="M42 -11 L51 -11.6 Q52.6 -11.4 52.2 -9.8" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".45"/>`;
  const pin=(d,k,old)=>{const p=dartPos(d,k),x=p.x*100,y=-p.y*100,isNew=!boardSeen.has(k),rot=-40-hsh(k+'r')*22;now.add(k);
    // De schaduw valt altijd dezelfde kant op (licht van linksboven) en begint bij de punt
    return`<g class="dpin${old?' old':''}${isNew?' new':''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="dschaduw" filter="url(#dblur)" opacity=".5"><g transform="rotate(${(rot+27).toFixed(1)}) scale(.8 .7)"><path d="M0 0 L10 -.8 L26 -2.4 L36 -1.2 L43 -8.5 L51 -9 L49 0 L51 9 L43 8.5 L36 1.2 L26 2.4 L10 .8 Z" fill="#000"/></g></g><circle class="dhole" r="1.1" fill="#0d0508"/><g class="dfly"><g transform="rotate(${rot.toFixed(1)}) scale(.92)">${DART}</g></g><circle class="dring" r="3" fill="none" stroke="#ff2d8a" stroke-width="1.4" opacity="0"/></g>`};
  // cur = pijlen van de beurt (sleutel per beurt, zodat de laatste pijl ook nog invliegt); prev = vervaagd
  const pins=(cur||[]).map((d,i)=>pin(d,keyBase+i,!!prev)).join('');
  boardSeen=now;
  const G=(id,s)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${s.map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const defs='<defs>'+G('dtip',[[0,'#fff'],[.5,'#b9bec4'],[1,'#5f646b']])+G('dbar',[[0,'#ffc4df'],[.25,'#ff4fa1'],[.6,'#d3146b'],[1,'#5e0630']])+G('dshaft',[[0,'#ff9ccb'],[.5,'#e01f78'],[1,'#7d0a40']])+G('dfl1',[[0,'#ff5fab'],[1,'#d3146b']])+G('dfl2',[[0,'#b80e5a'],[1,'#ff3d93']])+'<filter id="dblur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.1"/></filter></defs>';
  return`<svg class="tvboard${tap?' tap':''}" viewBox="-128 -128 256 256" role="img" aria-label="${tap?'Dartbord: tik op een vak om de pijl in te voeren':'Dartbord met de laatst gegooide pijlen'}">${defs}<image x="-128" y="-128" width="256" height="256" href="${bordPlaatje()}"/>${pins}</svg>`}
